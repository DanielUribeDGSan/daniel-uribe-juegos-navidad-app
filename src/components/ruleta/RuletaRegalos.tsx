// Ruleta de regalos: se elige un regalo, gira la esfera y sale un papelito con el ganador.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Confetti from 'react-confetti';
import { FaGift, FaRedo, FaUndo } from 'react-icons/fa';
import OrnamentScene, { type OrnamentHandle } from './OrnamentScene';
import { INVITADOS, REGALOS, type Asignaciones, type Regalo, loadAsignaciones, randomIndex, saveAsignaciones } from './regalos';
import { sfx } from '../../teamgame/sfx';

type Reveal = { winner: string; gift: Regalo };

export default function RuletaRegalos() {
  const [asig, setAsig] = useState<Asignaciones>(loadAsignaciones);
  const [selected, setSelected] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const scene = useRef<OrnamentHandle>(null);

  useEffect(() => saveAsignaciones(asig), [asig]);

  const wonBy = useMemo(() => new Map(asig.map(a => [a.giftId, a.winner])), [asig]);
  const restantes = useMemo(() => INVITADOS.filter(n => !asig.some(a => a.winner === n)), [asig]);
  const gift = REGALOS.find(r => r.id === selected) ?? null;
  const allDone = restantes.length === 0 || asig.length === REGALOS.length;

  // Si el regalo elegido ya se entregó, quitar la selección
  useEffect(() => { if (selected && wonBy.has(selected)) setSelected(null); }, [selected, wonBy]);

  const girar = async () => {
    if (!gift || spinning || !restantes.length) return;
    const winner = restantes[randomIndex(restantes.length)];
    setSpinning(true);
    await scene.current?.spin(5600);
    setSpinning(false);
    setAsig(a => [...a, { giftId: gift.id, winner }]);
    setReveal({ winner, gift });
    sfx.fanfare();
    const audio = document.getElementById('ganador-audio') as HTMLAudioElement | null;
    if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
  };

  /** Elige el regalo y sube la vista para que se vea la esfera completa. */
  const elegir = (id: string | null) => {
    setSelected(id);
    if (id) document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cerrar = () => { setReveal(null); setSelected(null); };

  const deshacer = () => {
    if (spinning || !asig.length) return;
    const last = asig[asig.length - 1];
    const g = REGALOS.find(r => r.id === last.giftId);
    if (!confirm(`¿Deshacer el último sorteo? (${g?.name} → ${last.winner})`)) return;
    setAsig(a => a.slice(0, -1));
  };

  const reiniciar = () => {
    if (spinning) return;
    if (!confirm('¿Borrar todos los ganadores y empezar de nuevo?')) return;
    setAsig([]);
    setSelected(null);
  };

  return (
    <div className="flex-1 flex flex-col gap-6 pb-2">
      <div className="grid grid-cols-[minmax(0,1fr)_280px] gap-6">
        {/* Escena 3D */}
        <div className="relative rounded-xl overflow-hidden min-h-[460px] bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,#1E5A3C,#0A2215_75%)] shadow-inner">
          <OrnamentScene ref={scene} names={restantes} onTick={sfx.tick} />
          <div className="absolute inset-x-0 bottom-4 flex justify-center pointer-events-none">
            <span className="px-4 py-1.5 rounded-full bg-black/35 backdrop-blur text-sm font-semibold text-on-surface/90">
              {spinning ? 'Girando…' : allDone ? '¡Todos los regalos entregados!' : `${restantes.length} ${restantes.length === 1 ? 'invitado' : 'invitados'} en la esfera`}
            </span>
          </div>
        </div>

        {/* Panel de giro */}
        <div className="flex flex-col gap-4 min-w-0">
          <div className="rounded-xl bg-surface-high p-4 flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Regalo de este giro</p>
            {gift ? (
              <>
                <div className="aspect-square rounded-lg bg-white overflow-hidden flex items-center justify-center">
                  <img src={gift.img} alt={gift.name} className="w-full h-full object-contain p-3" />
                </div>
                <p className="font-display font-bold text-lg leading-tight">{gift.name}</p>
              </>
            ) : (
              <div className="aspect-square rounded-lg border-2 border-dashed border-outline/50 flex flex-col items-center justify-center gap-2 text-muted text-center px-4">
                <FaGift className="text-3xl" />
                <span className="text-sm font-semibold">{allDone ? 'Ya no quedan regalos' : 'Elige un regalo abajo'}</span>
              </div>
            )}
          </div>

          <button onClick={girar} disabled={!gift || spinning || allDone} className="btn btn-primary text-xl !py-4">
            <FaRedo className={spinning ? 'animate-spin' : ''} /> {spinning ? 'Girando…' : 'Girar'}
          </button>

          <div className="flex gap-2">
            <button onClick={deshacer} disabled={spinning || !asig.length} className="btn btn-ghost flex-1 !px-3 !py-2 text-sm">
              <FaUndo /> Deshacer
            </button>
            <button onClick={reiniciar} disabled={spinning || !asig.length} className="btn btn-danger flex-1 !px-3 !py-2 text-sm">
              Reiniciar
            </button>
          </div>
        </div>
      </div>

      {/* Regalos */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display font-semibold text-lg">Regalos</h3>
          <span className="text-sm text-muted font-semibold">{asig.length} de {REGALOS.length} entregados</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3">
          {REGALOS.map(r => {
            const winner = wonBy.get(r.id);
            const isSel = selected === r.id;
            return (
              <button
                key={r.id}
                disabled={!!winner || spinning}
                onClick={() => elegir(isSel ? null : r.id)}
                className={`group relative rounded-lg bg-surface-high p-2 flex flex-col gap-2 text-left transition-all ${
                  isSel ? 'ring-[3px] ring-gold -translate-y-1' : winner ? 'opacity-60 cursor-default' : 'hover:-translate-y-1 hover:bg-surface-highest'
                }`}
              >
                <div className="relative aspect-square rounded-md bg-white overflow-hidden">
                  <img src={r.img} alt="" className={`w-full h-full object-contain p-2 ${winner ? 'grayscale-[60%]' : ''}`} />
                  {winner && (
                    <div className="absolute inset-x-0 bottom-0 bg-accent-deep/90 text-white text-xs font-bold px-2 py-1.5 text-center truncate">
                      🎁 {winner}
                    </div>
                  )}
                </div>
                <span className="text-sm font-semibold leading-tight line-clamp-2 min-h-[2.5em]">{r.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Invitados */}
      <div className="flex flex-col gap-3">
        <h3 className="font-display font-semibold text-lg">Invitados</h3>
        <div className="flex flex-wrap gap-2">
          {INVITADOS.map(n => {
            const g = asig.find(a => a.winner === n);
            const regalo = g && REGALOS.find(r => r.id === g.giftId);
            return (
              <span key={n} className={`px-3 py-1.5 rounded-full text-sm font-semibold ${g ? 'bg-surface-high text-muted line-through decoration-gold/60' : 'bg-surface-highest text-on-surface'}`}
                title={regalo ? `Ganó: ${regalo.name}` : 'Sigue en la esfera'}>
                {n}
              </span>
            );
          })}
        </div>
      </div>

      {reveal && <Papelito reveal={reveal} onClose={cerrar} />}
    </div>
  );
}

/** Papelito enrollado que sube, se desenrolla y muestra al ganador. */
function Papelito({ reveal, onClose }: { reveal: Reveal; onClose: () => void }) {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    const t = window.setTimeout(() => setOpened(true), 1900);
    return () => { window.removeEventListener('resize', on); clearTimeout(t); };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-black/60 backdrop-blur-sm">
      {opened && (
        <Confetti width={size.w} height={size.h} recycle={false} numberOfPieces={450} gravity={0.18}
          colors={['#E0383E', '#F6C453', '#6EE7A0', '#FBF6EA', '#1F8452']} />
      )}
      <div className="scroll-stage">
        <div className="scroll">
          <div className="scroll-paper">
            <div className="scroll-content">
              <p className="scroll-kicker">¡Felicidades!</p>
              <p className="scroll-name">{reveal.winner}</p>
              <div className="scroll-gift">
                <img src={reveal.gift.img} alt="" />
                <div>
                  <p className="scroll-gift-label">Se lleva</p>
                  <p className="scroll-gift-name">{reveal.gift.name}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="scroll-rod left" />
          <div className="scroll-rod right" />
          <div className="scroll-ribbon" />
        </div>
      </div>
      <button onClick={onClose} className={`btn btn-ok text-lg !px-8 transition-opacity duration-500 ${opened ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        Siguiente regalo
      </button>
    </div>,
    document.body,
  );
}
