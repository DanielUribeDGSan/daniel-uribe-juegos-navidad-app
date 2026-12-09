// "Foto navideña": cada invitado toma una foto desde su celular, salen todas aquí
// y la IA elige el 1.º, 2.º y 3.º lugar. Una sola ronda, cada quien juega solo.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { QRCodeSVG } from 'qrcode.react';
import Confetti from 'react-confetti';
import { FaMagic, FaPlus, FaTimes, FaTrophy, FaUndo, FaLock, FaLockOpen } from 'react-icons/fa';
import { supabase, WEB_URL } from '../../supabase';
import { sfx } from '../../teamgame/sfx';
import { FOTO_BUCKET, FOTO_EV, fotoChannel } from './fotoProtocol';
import type { FotoPhase, FotoState, FotoSubmission } from './fotoProtocol';
import { llave } from '../../data/modo';
import { hasAI, judgePhotos } from './fotoAI';

type Place = { id: string; place: number; reason: string };
interface HostData {
  sessionId: string;
  phase: FotoPhase;
  photos: FotoSubmission[];
  removed: string[];
  result: { places: Place[]; comment: string } | null;
}

const KEY = llave('foto_host_v1');
const newSession = () => Math.random().toString(36).slice(2, 10);
const fresh = (): HostData => ({ sessionId: newSession(), phase: 'open', photos: [], removed: [], result: null });

function load(): HostData {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v?.sessionId && Array.isArray(v.photos)) return { ...fresh(), ...v };
  } catch { /* nada guardado */ }
  return fresh();
}

const MEDAL = ['', '🥇', '🥈', '🥉'];
const PLACE_NAME = ['', 'Primer lugar', 'Segundo lugar', 'Tercer lugar'];
const PLACE_COLOR = ['', '#F6C453', '#D8DEE6', '#E09A5B'];

export default function FotoDashboard() {
  const [data, setData] = useState<HostData>(load);
  const [judging, setJudging] = useState(false);
  const [aiError, setAiError] = useState('');
  const [zoom, setZoom] = useState<FotoSubmission | null>(null);
  const [showPodium, setShowPodium] = useState(false);
  const chRef = useRef<RealtimeChannel | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* sin almacenamiento */ } }, [data]);

  const publicState = useCallback((d: HostData): FotoState => ({
    phase: d.phase,
    received: d.photos.map(p => p.id),
    places: d.phase === 'results' ? (d.result?.places || []).map(({ id, place }) => ({ id, place })) : [],
    removed: d.removed,
  }), []);

  const broadcast = useCallback(() => {
    chRef.current?.send({ type: 'broadcast', event: FOTO_EV.state, payload: publicState(dataRef.current) });
  }, [publicState]);

  // Canal con los celulares
  useEffect(() => {
    const ch = supabase.channel(fotoChannel(data.sessionId), { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: FOTO_EV.hello }, () => broadcast());
    ch.on('broadcast', { event: FOTO_EV.photo }, ({ payload }) => {
      const sub = payload as FotoSubmission;
      if (!sub?.id || !sub.url || !sub.path?.startsWith(`${dataRef.current.sessionId}/`)) return;
      setData(d => {
        if (d.removed.includes(sub.path)) return d;
        const prev = d.photos.find(p => p.id === sub.id);
        if (prev?.path === sub.path) return d;                 // ya la teníamos
        if (!prev && d.phase !== 'open') return d;             // ya no se aceptan fotos nuevas
        if (prev) supabase.storage.from(FOTO_BUCKET).remove([prev.path]).catch(() => {}); // tomó otra
        const photos = prev ? d.photos.map(p => (p.id === sub.id ? sub : p)) : [...d.photos, sub];
        return { ...d, photos };
      });
      if (!dataRef.current.photos.some(p => p.id === sub.id)) sfx.flip();
    });
    ch.subscribe(status => { if (status === 'SUBSCRIBED') broadcast(); });
    chRef.current = ch;
    return () => { supabase.removeChannel(ch); chRef.current = null; };
  }, [data.sessionId, broadcast]);

  // Avisar a los celulares cada vez que cambia algo
  useEffect(() => { broadcast(); }, [data.phase, data.photos, data.removed, data.result, broadcast]);

  const url = `${WEB_URL}/foto?s=${data.sessionId}`;
  const byId = useMemo(() => new Map(data.photos.map(p => [p.id, p])), [data.photos]);
  const placeOf = (id: string) => (data.phase === 'results' ? data.result?.places.find(p => p.id === id)?.place : undefined);

  const quitar = (p: FotoSubmission) => {
    if (!confirm(`¿Quitar la foto de ${p.name}? Le pedirá tomar otra.`)) return;
    supabase.storage.from(FOTO_BUCKET).remove([p.path]).catch(() => {});
    setData(d => ({ ...d, photos: d.photos.filter(x => x.id !== p.id), removed: [...d.removed, p.path] }));
    if (zoom?.id === p.id) setZoom(null);
  };

  const juzgar = async () => {
    if (data.photos.length < 1 || judging) return;
    setAiError('');
    setJudging(true);
    setData(d => ({ ...d, phase: 'closed' }));
    // Se mezclan para que el orden de llegada no influya
    const order = [...dataRef.current.photos].sort(() => Math.random() - 0.5);
    try {
      const v = await judgePhotos(order.map(p => p.url));
      const places = v.ranking.map((r, i) => ({ id: order[r.photo - 1].id, place: i + 1, reason: r.reason }));
      setData(d => ({ ...d, phase: 'results', result: { places, comment: v.comment } }));
      setShowPodium(true);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'No se pudo consultar a la IA');
    } finally {
      setJudging(false);
    }
  };

  const reabrir = () => setData(d => ({ ...d, phase: 'open', result: null }));
  const cerrar = () => setData(d => ({ ...d, phase: 'closed' }));

  const nuevaPartida = async () => {
    if (!confirm('¿Empezar una partida nueva? Se borran todas las fotos de esta partida (también de la nube).')) return;
    const sid = dataRef.current.sessionId;
    try {
      const { data: files } = await supabase.storage.from(FOTO_BUCKET).list(sid, { limit: 1000 });
      const paths = (files || []).map(f => `${sid}/${f.name}`);
      if (paths.length) await supabase.storage.from(FOTO_BUCKET).remove(paths);
    } catch { /* si falla, igual se empieza de nuevo */ }
    setAiError('');
    setShowPodium(false);
    setData(fresh());
  };

  const phaseLabel = data.phase === 'open' ? 'Recibiendo fotos' : data.phase === 'closed' ? 'Recepción cerrada' : 'Ganadores elegidos';

  return (
    <div className="flex-1 flex flex-col gap-6 pb-2">
      <div className="grid grid-cols-[260px_minmax(0,1fr)] gap-6">
        {/* QR */}
        <div className="rounded-xl bg-surface-high p-5 flex flex-col items-center gap-3 text-center">
          <div className="bg-white p-3 rounded-lg">
            <QRCodeSVG value={url} size={190} level="M" />
          </div>
          <p className="font-display font-semibold">Escanea y toma tu foto</p>
          <p className="text-xs text-muted break-all">{url}</p>
        </div>

        {/* Estado y acciones */}
        <div className="rounded-xl bg-surface-high p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className={`w-2.5 h-2.5 rounded-full ${data.phase === 'open' ? 'bg-ok animate-pulse' : data.phase === 'results' ? 'bg-gold' : 'bg-muted'}`} />
            <span className="font-semibold text-muted">{phaseLabel}</span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-display font-bold text-6xl tabular-nums">{data.photos.length}</span>
            <span className="text-xl font-semibold text-muted">{data.photos.length === 1 ? 'foto recibida' : 'fotos recibidas'}</span>
          </div>
          <p className="text-sm text-muted leading-relaxed">
            Cada invitado escanea el QR, escribe su nombre y toma una foto con la cámara de su celular (no se puede subir de la galería).
            La IA juzga qué tan bonita es la foto, sin importar la calidad de la cámara.
          </p>
          {!hasAI() && <p className="text-sm font-semibold text-bad">Falta la llave OPEN_IA en el archivo .env: la IA no podrá juzgar.</p>}
          {aiError && <p className="text-sm font-semibold text-bad">La IA falló: {aiError}</p>}

          <div className="flex flex-wrap gap-3 mt-auto">
            {data.phase !== 'results' ? (
              <button onClick={juzgar} disabled={judging || data.photos.length < 1 || !hasAI()} className="btn btn-primary text-lg !px-7">
                <FaMagic className={judging ? 'animate-pulse' : ''} /> {judging ? 'La IA está viendo las fotos…' : 'Que juzgue la IA'}
              </button>
            ) : (
              <button onClick={() => setShowPodium(true)} className="btn btn-primary text-lg !px-7"><FaTrophy /> Ver ganadores</button>
            )}
            {data.phase === 'open' && <button onClick={cerrar} disabled={judging} className="btn btn-ghost"><FaLock /> Cerrar recepción</button>}
            {data.phase === 'closed' && !judging && <button onClick={reabrir} className="btn btn-ghost"><FaLockOpen /> Abrir recepción</button>}
            {data.phase === 'results' && <button onClick={reabrir} className="btn btn-ghost"><FaUndo /> Juzgar de nuevo</button>}
            <button onClick={nuevaPartida} disabled={judging} className="btn btn-danger"><FaPlus /> Nueva partida</button>
          </div>
        </div>
      </div>

      {/* Galería */}
      <div className="flex flex-col gap-3">
        <h3 className="font-display font-semibold text-lg">Fotos</h3>
        {data.photos.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-outline/40 py-16 text-center text-muted font-semibold">
            Aquí van a aparecer las fotos en cuanto las manden.
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-4">
            {data.photos.map(p => {
              const place = placeOf(p.id);
              return (
                <div key={p.path} className="foto-pop group relative rounded-lg bg-surface-high p-2 flex flex-col gap-2"
                  style={place ? { boxShadow: `0 0 0 3px ${PLACE_COLOR[place]}` } : undefined}>
                  <button onClick={() => setZoom(p)} className="relative aspect-[3/4] rounded-md overflow-hidden bg-black/30">
                    <img src={p.url} alt={`Foto de ${p.name}`} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    {place && <span className="absolute top-2 left-2 text-3xl drop-shadow">{MEDAL[place]}</span>}
                  </button>
                  <span className="font-semibold truncate px-1">{p.name}</span>
                  {data.phase === 'open' && (
                    <button onClick={() => quitar(p)} title="Quitar foto"
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <FaTimes />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {zoom && createPortal(
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-8" onClick={() => setZoom(null)}>
          <img src={zoom.url} alt={`Foto de ${zoom.name}`} className="max-w-full max-h-[80vh] rounded-xl shadow-2xl object-contain" />
          <p className="font-display font-bold text-3xl">{zoom.name}</p>
        </div>,
        document.body,
      )}

      {showPodium && data.result && (
        <Podium places={data.result.places} comment={data.result.comment} byId={byId} onClose={() => setShowPodium(false)} />
      )}
    </div>
  );
}

/** Revelación de ganadores: 3.º → 2.º → 1.º, y al final el podio completo. */
function Podium({ places, comment, byId, onClose }: {
  places: Place[]; comment: string; byId: Map<string, FotoSubmission>; onClose: () => void;
}) {
  const order = [...places].sort((a, b) => b.place - a.place); // de último a primero
  const [step, setStep] = useState(0); // 0 = portada, 1..n = revelados, n+1 = podio
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const current = step >= 1 && step <= order.length ? order[step - 1] : null;
  const done = step > order.length;

  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  useEffect(() => {
    if (!current) return;
    if (current.place === 1) {
      const audio = document.getElementById('ganador-audio') as HTMLAudioElement | null;
      if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
    } else sfx.fanfare();
  }, [current]);

  const nextLabel = step < order.length ? `Revelar ${PLACE_NAME[order[step].place].toLowerCase()}` : 'Ver podio';
  const confetti = (current?.place === 1) || done;

  return createPortal(
    <div className="fixed inset-0 z-50 bg-[radial-gradient(ellipse_at_50%_30%,#1E5A3C,#06160D_75%)] flex flex-col items-center justify-center gap-8 p-8">
      {confetti && <Confetti width={size.w} height={size.h} recycle={false} numberOfPieces={500} gravity={0.16}
        colors={['#E0383E', '#F6C453', '#6EE7A0', '#FBF6EA', '#1F8452']} />}
      <button onClick={onClose} title="Cerrar" className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20">
        <FaTimes />
      </button>

      {step === 0 && (
        <div className="text-center foto-pop">
          <p className="text-gold font-semibold tracking-widest uppercase">Foto navideña</p>
          <h2 className="font-display font-bold text-6xl mt-2">¡La IA ya eligió!</h2>
          <p className="text-muted text-xl font-semibold mt-3">Vamos a ver quién se lleva el podio…</p>
        </div>
      )}

      {current && (() => {
        const p = byId.get(current.id);
        return (
          <div key={current.id} className="foto-reveal flex flex-col items-center gap-5 text-center max-w-3xl">
            <p className="font-display font-bold text-3xl" style={{ color: PLACE_COLOR[current.place] }}>
              {MEDAL[current.place]} {PLACE_NAME[current.place]}
            </p>
            {p && <img src={p.url} alt="" className="max-h-[55vh] max-w-full rounded-2xl object-contain"
              style={{ boxShadow: `0 0 0 6px ${PLACE_COLOR[current.place]}, 0 30px 60px rgba(0,0,0,.5)` }} />}
            <p className="font-display font-extrabold text-5xl">{p?.name ?? '—'}</p>
            {current.reason && <p className="text-lg text-on-surface/85 font-semibold italic">“{current.reason}”</p>}
          </div>
        );
      })()}

      {done && (
        <div className="flex flex-col items-center gap-8 foto-pop">
          <h2 className="font-display font-bold text-5xl">Podio</h2>
          <div className="flex items-end justify-center gap-6">
            {[2, 1, 3].map(n => {
              const pl = places.find(x => x.place === n);
              const p = pl && byId.get(pl.id);
              if (!p) return null;
              return (
                <div key={n} className="flex flex-col items-center gap-3" style={{ width: n === 1 ? 300 : 240 }}>
                  <img src={p.url} alt="" className="w-full aspect-[3/4] object-cover rounded-2xl"
                    style={{ boxShadow: `0 0 0 5px ${PLACE_COLOR[n]}, 0 20px 40px rgba(0,0,0,.45)` }} />
                  <p className="font-display font-bold text-2xl text-center">{MEDAL[n]} {p.name}</p>
                  <div className="w-full rounded-t-xl flex items-center justify-center font-display font-extrabold text-5xl text-bg"
                    style={{ background: PLACE_COLOR[n], height: n === 1 ? 110 : n === 2 ? 80 : 56 }}>{n}</div>
                </div>
              );
            })}
          </div>
          {comment && <p className="text-lg text-muted font-semibold italic max-w-2xl text-center">“{comment}”</p>}
        </div>
      )}

      {!done
        ? <button onClick={() => setStep(s => s + 1)} className="btn btn-primary text-xl !px-10 !py-4">{nextLabel}</button>
        : <button onClick={onClose} className="btn btn-ok text-lg !px-8">Volver a las fotos</button>}
    </div>,
    document.body,
  );
}
