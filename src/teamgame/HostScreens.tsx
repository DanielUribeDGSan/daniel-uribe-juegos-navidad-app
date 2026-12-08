import { ReactNode, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Confetti from 'react-confetti';
import { FaPlay, FaTrophy, FaArrowRight, FaRedo, FaQrcode, FaMobileAlt, FaSyncAlt, FaWifi } from 'react-icons/fa';
import { WEB_URL } from '../supabase';
import { GameConfig, GameSettings, HostState } from './engine';
import { PublicState, TEAM_COLORS, formatTime, memberName, rankTeams } from './protocol';

export const teamUrl = (s: PublicState, teamId: number) =>
  `${WEB_URL}/equipo?g=${s.game}&s=${s.sessionId}&t=${teamId}`;

export interface ScoreRow { name: string; detail: string }
export type ScoreboardFn = (rows: ScoreRow[]) => void;

export const scoreRows = (s: PublicState): ScoreRow[] =>
  rankTeams(s).filter(t => t.joined).map(t => ({
    name: t.name,
    detail: s.game === 'preguntas'
      ? `${t.score} pts · ${t.correct} aciertos`
      : `${formatTime(t.timeSec)} · ${t.correct} aciertos`,
  }));

/** Manda el ranking a la barra derecha de la app. */
export function useReportScoreboard(s: PublicState, onScoreboard?: ScoreboardFn) {
  const key = JSON.stringify(scoreRows(s));
  useEffect(() => { onScoreboard?.(JSON.parse(key)); }, [key, onScoreboard]);
}

export const TeamBadge = ({ s, teamId, className = '' }: { s: PublicState; teamId: number; className?: string }) => {
  const t = s.teams.find(x => x.id === teamId);
  const c = TEAM_COLORS[teamId] ?? TEAM_COLORS[1];
  return (
    <span className={`inline-flex items-center gap-2 font-black uppercase ${c.text} ${className}`}>
      <span className={`w-3 h-3 rounded-full ${c.bg}`} />
      {t?.name ?? `Equipo ${teamId}`}
    </span>
  );
};

const BigCountdown = ({ value, color = 'border-orange-500' }: { value: number; color?: string }) => (
  <div className={`w-40 h-40 rounded-full border-8 ${color} flex items-center justify-center text-7xl font-black text-white animate-pulse shadow-[0_0_50px_rgba(249,115,22,0.6)]`}>
    {value}
  </div>
);

/* ---------- LOBBY ---------- */

interface LobbyProps {
  cfg: GameConfig;
  s: HostState;
  title: string;
  accent: string; // clase de texto
  extraSettings?: ReactNode;
  canStart?: boolean;
  onStart: (settings: Omit<GameSettings, 'category'>) => void;
  onNewSession: () => void;
  itemsLabel: string;
}

export function TeamLobby({ cfg, s, title, accent, extraSettings, canStart = true, onStart, onNewSession, itemsLabel }: LobbyProps) {
  const [numTeams, setNumTeams] = useState(s.numTeams);
  const [totalRounds, setTotalRounds] = useState(s.totalRounds);
  const [itemsPerTurn, setItemsPerTurn] = useState(s.itemsPerTurn || cfg.defaultItems);
  const teams = s.teams.slice(0, numTeams);
  const missing = teams.filter(t => !t.joined);

  const Stepper = ({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) => (
    <div className="flex flex-col items-center bg-black/30 rounded-xl px-4 py-2 border border-white/10">
      <span className="text-[11px] uppercase font-bold text-gray-400 tracking-wider">{label}</span>
      <div className="flex items-center gap-3 mt-1">
        <button onClick={() => set(Math.max(min, value - 1))} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 font-black">−</button>
        <span className="text-2xl font-black w-8 text-center">{value}</span>
        <button onClick={() => set(Math.min(max, value + 1))} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 font-black">+</button>
      </div>
    </div>
  );

  return (
    <div className="w-full h-full flex flex-col items-center p-6 text-center">
      <h2 className={`text-4xl font-black uppercase mb-1 ${accent}`}>{title}</h2>
      <p className="text-gray-300 font-bold mb-4 flex items-center gap-2">
        <FaMobileAlt /> Un celular por equipo: cada equipo escanea <u>su</u> QR y anota a sus integrantes.
      </p>

      <div className="flex flex-wrap gap-3 justify-center mb-5">
        <Stepper label="Equipos" value={numTeams} set={setNumTeams} min={2} max={4} />
        <Stepper label="Rondas" value={totalRounds} set={setTotalRounds} min={1} max={5} />
        <Stepper label={itemsLabel} value={itemsPerTurn} set={setItemsPerTurn} min={1} max={15} />
        {extraSettings}
      </div>

      <div className={`grid gap-4 w-full max-w-6xl mb-5 ${numTeams === 4 ? 'grid-cols-4' : numTeams === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {teams.map(t => {
          const c = TEAM_COLORS[t.id];
          return (
            <div key={t.id} className={`bg-white/5 p-4 rounded-xl border-2 ${t.joined ? c.border : 'border-white/10'} flex flex-col items-center`}>
              <h3 className={`text-xl font-black uppercase mb-2 ${c.text}`}>{t.joined ? t.name : `Equipo ${t.id}`}</h3>
              <div className="bg-white p-2 rounded-lg mb-2">
                <QRCodeSVG value={teamUrl(s, t.id)} size={130} level="M" />
              </div>
              <span className={`text-xs font-black uppercase px-3 py-1 rounded-full mb-2 ${t.connected ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-gray-400'}`}>
                <span className="inline-flex items-center gap-1">{t.connected ? <><FaWifi /> Celular conectado</> : t.joined ? <><FaWifi className="opacity-40" /> Sin señal del celular</> : 'Esperando celular…'}</span>
              </span>
              <div className="flex flex-wrap justify-center gap-1">
                {t.members.map((m, i) => (
                  <span key={i} className="bg-white/10 text-white text-xs font-bold px-2 py-1 rounded-full">{i + 1}. {m}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4">
        <button onClick={onNewSession} title="Genera QR nuevos" className="bg-white/10 hover:bg-white/20 text-gray-200 font-bold px-5 py-3 rounded-xl flex items-center gap-2">
          <FaQrcode /> Nuevos QR
        </button>
        <button
          onClick={() => onStart({ numTeams, totalRounds, itemsPerTurn })}
          disabled={missing.length > 0 || !canStart}
          className="btn-3d-green px-10 py-3 text-2xl tracking-widest font-black rounded-xl flex items-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <FaPlay /> COMENZAR
        </button>
      </div>
      {missing.length > 0 && (
        <p className="text-yellow-300 font-bold mt-3 text-sm">
          Falta que se unan: {missing.map(t => `Equipo ${t.id}`).join(', ')}
        </p>
      )}
    </div>
  );
}

/* ---------- PREPARACIÓN ---------- */

export function PrepScreen({ s, onSkip }: { s: PublicState; onSkip: () => void }) {
  const team = s.teams.find(t => t.id === s.activeTeam);
  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
      <p className="text-2xl font-black text-gray-300 uppercase mb-2">Ronda {s.round} de {s.totalRounds}</p>
      <h2 className="text-5xl font-black text-white uppercase mb-4">¡Turno de <TeamBadge s={s} teamId={s.activeTeam} className="text-5xl" />!</h2>
      <p className="text-2xl text-gray-200 font-bold mb-2">
        Empieza: <span className="text-orange-400 font-black">{memberName(team)}</span> — ¡toma el celular de tu equipo!
      </p>
      {s.validatorTeam > 0 && (
        <p className="text-xl text-gray-300 font-bold mb-6">Valida: <TeamBadge s={s} teamId={s.validatorTeam} /></p>
      )}
      <BigCountdown value={s.countdown} />
      <button onClick={onSkip} className="mt-8 bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2">
        Empezar ya <FaArrowRight />
      </button>
    </div>
  );
}

/* ---------- CAMBIO DE JUGADOR ---------- */

export function SwitchScreen({ s, onSkip }: { s: PublicState; onSkip: () => void }) {
  const team = s.teams.find(t => t.id === s.activeTeam);
  const r = s.result;
  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
      {r && (
        <p className={`text-3xl font-black uppercase mb-4 ${r.correct ? 'text-green-400' : 'text-red-400'}`}>
          {r.correct ? '¡Correcto!' : r.kind === 'pass' ? 'Pasó' : r.kind === 'timeout' ? '¡Se acabó el tiempo!' : 'Incorrecto'}
          {s.game !== 'preguntas' && r.reveal && <span className="text-white"> — {r.reveal}</span>}
          {r.penalty > 0 && <span className="text-red-400"> (+{r.penalty}s)</span>}
        </p>
      )}
      <FaSyncAlt className="text-6xl text-orange-400 mb-4 animate-spin" style={{ animationDuration: '3s' }} />
      <h2 className="text-6xl font-black text-white uppercase mb-4">Cambio de jugador</h2>
      <p className="text-3xl text-gray-200 font-bold mb-8">
        Pásale el celular a <span className="text-orange-400 font-black">{memberName(team)}</span>
      </p>
      <BigCountdown value={s.countdown} />
      <p className="mt-6 text-gray-400 font-bold">
        <TeamBadge s={s} teamId={s.activeTeam} /> · {s.itemInTurn} de {s.itemsPerTurn}
      </p>
      <button onClick={onSkip} className="mt-6 bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2">
        Continuar ya <FaArrowRight />
      </button>
    </div>
  );
}

/* ---------- RANKING ---------- */

export function ScoreTable({ s }: { s: PublicState }) {
  const ranked = rankTeams(s);
  return (
    <div className="bg-[#20222f] w-full rounded-2xl border border-white/10 p-6 shadow-2xl">
      <div className="space-y-3">
        {ranked.map((t, i) => (
          <div key={t.id} className={`flex justify-between items-center bg-black/30 p-4 rounded-xl border ${i === 0 ? 'border-yellow-500' : 'border-white/5'}`}>
            <span className="text-2xl font-black flex items-center gap-3">
              <span className="text-gray-400 w-8">{i + 1}.</span>
              <TeamBadge s={s} teamId={t.id} className="text-2xl" />
            </span>
            <span className="text-right">
              <span className="text-3xl font-black text-white block">
                {s.game === 'preguntas' ? `${t.score} pts` : formatTime(t.timeSec)}
              </span>
              <span className="text-sm text-gray-400 font-bold">{t.correct} aciertos</span>
            </span>
          </div>
        ))}
      </div>
      {s.game !== 'preguntas' && <p className="text-xs text-gray-500 font-bold mt-3">Gana el equipo con MENOS tiempo.</p>}
    </div>
  );
}

export function RoundEndScreen({ s, onNext }: { s: PublicState; onNext: () => void }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 max-w-3xl mx-auto">
      <h2 className="text-5xl font-black uppercase text-yellow-400 mb-6">Fin de la ronda {s.round}</h2>
      <ScoreTable s={s} />
      <button onClick={onNext} className="btn-3d-purple mt-8 px-12 py-4 text-2xl tracking-widest font-black rounded-xl flex items-center gap-4">
        RONDA {s.round + 1} <FaArrowRight />
      </button>
    </div>
  );
}

export function FinishedScreen({ s, onAgain, onNewSession }: { s: PublicState; onAgain: () => void; onNewSession: () => void }) {
  const winner = rankTeams(s)[0];
  useEffect(() => {
    const audio = document.getElementById('ganador-audio') as HTMLAudioElement | null;
    if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
  }, []);
  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 max-w-3xl mx-auto relative">
      <Confetti width={window.innerWidth} height={window.innerHeight} recycle numberOfPieces={300} />
      <FaTrophy className="text-8xl text-yellow-400 drop-shadow-[0_0_30px_rgba(250,204,21,0.8)] mb-4 animate-bounce" />
      <h2 className="text-5xl font-black text-white uppercase mb-2">¡Ganó {winner?.name}!</h2>
      <div className="w-full my-6 z-10"><ScoreTable s={s} /></div>
      <div className="flex gap-4 z-10">
        <button onClick={onNewSession} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-4 rounded-xl flex items-center gap-2">
          <FaQrcode /> Nuevos QR
        </button>
        <button onClick={onAgain} className="btn-3d-green px-10 py-4 text-xl tracking-widest font-black rounded-xl flex items-center gap-2">
          <FaRedo /> JUGAR OTRA VEZ
        </button>
      </div>
    </div>
  );
}

/* ---------- ENCABEZADO DURANTE EL TURNO ---------- */

export function TurnHeader({ s, onExit, right }: { s: PublicState; onExit: () => void; right?: ReactNode }) {
  const team = s.teams.find(t => t.id === s.activeTeam);
  return (
    <div className="flex justify-between items-center mb-4 gap-4">
      <div className="flex flex-col items-start">
        <span className="text-sm text-gray-400 font-bold uppercase">Ronda {s.round}/{s.totalRounds} · {s.itemInTurn + (s.phase === 'turn' ? 1 : 0)} de {s.itemsPerTurn}</span>
        <TeamBadge s={s} teamId={s.activeTeam} className="text-2xl" />
        <span className="text-lg text-white font-bold">Juega: <span className="text-orange-400 font-black">{memberName(team, s.phase === 'feedback' ? -1 : 0)}</span></span>
      </div>
      <div className="flex items-center gap-4">
        {right}
        <button onClick={onExit} className="bg-red-500/20 text-red-400 font-bold px-4 py-2 rounded-xl hover:bg-red-500 hover:text-white transition-all">
          Terminar
        </button>
      </div>
    </div>
  );
}
