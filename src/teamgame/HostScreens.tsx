import { ReactNode, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Confetti from 'react-confetti';
import {
  FaPlay, FaTrophy, FaArrowRight, FaRedo, FaQrcode, FaMobileAlt, FaSyncAlt, FaWifi, FaMinus, FaPlus, FaUserCheck,
} from 'react-icons/fa';
import { WEB_URL } from '../supabase';
import { Img3D } from '../components/GameArt';
import { GameConfig, GameSettings, HostState, defaultRoundCategories } from './engine';
import {
  GameKind, Phase, PublicState, RoundStat, TEAM_COLORS, TeamState, formatMoney, formatTime, isScored, memberCount, memberName, rankTeams,
  roundStat, scoreLabel, signedMoney, teamProfit, winnersOf,
} from './protocol';

export const teamUrl = (s: PublicState, teamId: number) =>
  `${WEB_URL}/equipo?g=${s.game}&s=${s.sessionId}&t=${teamId}`;

/* ---------- Estado que se manda al layout (panel derecho) ---------- */

export interface ScoreRow { teamId: number; name: string; value: string; detail: string }

export interface HostStatus {
  phase: Phase;
  round: number;
  totalRounds: number;
  numTeams: number;
  joined: number;
  connected: number;
  itemInTurn: number;
  itemsPerTurn: number;
  activeTeam: number;
  rows: ScoreRow[];
}
export type StatusFn = (s: HostStatus) => void;

export const scoreDetail = (s: PublicState, t: TeamState) => {
  switch (s.game) {
    case 'subasta': return `Ganancia ${signedMoney(teamProfit(t))} · Efectivo ${formatMoney(t.cash)} · Mercancía ${formatMoney(t.score)}`;
    case 'mimica': case 'dibujo': return `${t.correct} adivinadas · ${formatTime(t.timeSec)}`;
    case 'preguntas': return `${t.correct} correctas · contestaron en ${t.timeSec} s`;
    case 'precio': return 'Suma de qué tan cerca quedaron';
    case 'encuesta': return `${t.correct} respuestas destapadas`;
    default: return `${t.correct} aciertos`;
  }
};

/* ---------- Marcador por ronda ---------- */

const ROUND_WORD: Partial<Record<GameKind, string>> = { subasta: 'Almacén' };

/** Texto del marcador de una ronda. */
export const roundLabel = (game: GameKind, r: RoundStat) => {
  switch (game) {
    case 'mimica': case 'dibujo': return formatTime(r.time);
    case 'preguntas': return `${r.correct} ✓ · ${r.time} s`;
    case 'subasta': return signedMoney(r.points);
    default: return `${r.points} pts`;
  }
};

/** ¿Este equipo jugó la ronda? (para no premiar un 0:00 de quien no ha jugado) */
const playedRound = (game: GameKind, r: RoundStat) =>
  game === 'mimica' || game === 'dibujo' ? r.time > 0 || r.correct > 0 : game === 'subasta' ? r.correct > 0 : true;

/** Comparador de una ronda: negativo = `a` fue mejor. */
const compareRound = (game: GameKind) => (a: RoundStat, b: RoundStat) => {
  if (game === 'mimica' || game === 'dibujo') return a.time - b.time || b.correct - a.correct;
  if (game === 'preguntas') return b.correct - a.correct || a.time - b.time;
  return b.points - a.points;
};

/** Equipos que ganaron la ronda `round` (más de uno = empate). */
export const roundWinners = (s: PublicState, round: number): number[] => {
  const teams = s.teams.slice(0, s.numTeams).map(t => ({ id: t.id, r: roundStat(t, round) })).filter(x => playedRound(s.game, x.r));
  if (!teams.length) return [];
  const cmp = compareRound(s.game);
  const best = [...teams].sort((a, b) => cmp(a.r, b.r))[0];
  return teams.filter(x => cmp(x.r, best.r) === 0).map(x => x.id);
};

const roundHint = (game: GameKind) =>
  game === 'mimica' || game === 'dibujo' ? 'Gana la ronda quien tarde menos (los "pasar" suman 30 s).'
    : game === 'preguntas' ? 'Gana la ronda quien tenga más correctas; si empatan, quien contestó más rápido.'
    : game === 'precio' ? 'Más puntos = quedaron más cerca del precio.'
    : game === 'subasta' ? 'Ganancia = lo que valía el almacén menos lo que pagaron.'
    : '';

/** Tabla de una ronda: cómo le fue a cada equipo y quién la ganó. */
export function RoundTable({ s, round }: { s: PublicState; round: number }) {
  const winners = roundWinners(s, round);
  const teams = s.teams.slice(0, s.numTeams);
  const cmp = compareRound(s.game);
  const sorted = [...teams].sort((a, b) => cmp(roundStat(a, round), roundStat(b, round)));
  return (
    <div className="w-full bg-surface-high/60 rounded-lg p-4 flex flex-col gap-2">
      <p className="text-sm font-semibold text-gold">{ROUND_WORD[s.game] ?? 'Ronda'} {round}{s.roundCategories[round - 1] ? ` · ${s.roundCategories[round - 1]}` : ''}</p>
      {sorted.map(t => {
        const r = roundStat(t, round);
        const best = winners.includes(t.id);
        return (
          <div key={t.id} className={`flex items-center gap-3 rounded-md px-3 py-2 ${best ? 'bg-gold/15 ring-1 ring-gold' : ''}`}>
            <TeamBadge s={s} teamId={t.id} className="flex-1 min-w-0 truncate" />
            {(s.game === 'mimica' || s.game === 'dibujo') && <span className="text-xs text-muted font-semibold">{r.correct} adivinadas</span>}
            <span className="font-mono font-bold tabular-nums">{roundLabel(s.game, r)}</span>
            {best && <span className="text-xs font-bold text-gold">{winners.length > 1 ? 'EMPATE' : s.game === 'subasta' ? 'LO COMPRÓ' : s.game === 'mimica' || s.game === 'dibujo' || s.game === 'preguntas' ? 'MÁS RÁPIDO' : 'GANÓ'}</span>}
          </div>
        );
      })}
      {roundHint(s.game) && <p className="text-xs text-muted font-semibold">{roundHint(s.game)}</p>}
    </div>
  );
}

/** Todas las rondas en una cuadrícula (pantalla final). */
export function RoundsGrid({ s }: { s: PublicState }) {
  const teams = s.teams.slice(0, s.numTeams);
  const rounds = Array.from({ length: s.totalRounds }, (_, i) => i + 1);
  return (
    <div className="w-full overflow-x-auto custom-scrollbar">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-muted">
            <th className="text-left font-semibold py-1.5 pr-3">Equipo</th>
            {rounds.map(r => <th key={r} className="font-semibold py-1.5 px-2">{ROUND_WORD[s.game] ? `A${r}` : `R${r}`}</th>)}
            <th className="font-semibold py-1.5 pl-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {teams.map(t => (
            <tr key={t.id} className="border-t border-white/10">
              <td className="py-2 pr-3"><TeamBadge s={s} teamId={t.id} /></td>
              {rounds.map(r => {
                const best = roundWinners(s, r).includes(t.id);
                return <td key={r} className={`py-2 px-2 text-center font-mono tabular-nums ${best ? 'text-gold font-bold' : 'text-muted'}`}>{roundLabel(s.game, roundStat(t, r))}</td>;
              })}
              <td className="py-2 pl-2 text-right font-mono font-bold tabular-nums">{scoreLabel(s.game, t)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted font-semibold mt-1">En dorado: {s.game === 'subasta' ? 'quién compró cada almacén' : 'quién ganó cada ronda'}.</p>
    </div>
  );
}

/** Marcador de la ronda en vivo durante el turno (mímica, dibujo y preguntas). */
export function LiveRound({ s }: { s: PublicState }) {
  const teams = s.teams.slice(0, s.numTeams);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted font-semibold">Ronda {s.round}:</span>
      {teams.map(t => {
        const r = roundStat(t, s.round);
        const active = t.id === s.activeTeam;
        return (
          <span key={t.id} className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm ${active ? 'bg-surface-highest ring-2 ring-gold' : 'bg-surface-high'}`}>
            <span className={`w-2.5 h-2.5 rounded-full ${TEAM_COLORS[t.id].bg}`} />
            <span className="font-semibold truncate max-w-28">{t.name}</span>
            <span className="font-mono font-bold tabular-nums">{s.game === 'preguntas' ? `${r.correct} ✓ · ${r.time}s` : formatTime(r.time)}</span>
          </span>
        );
      })}
    </div>
  );
}

export const toStatus = (s: PublicState): HostStatus => {
  const teams = s.teams.slice(0, s.numTeams);
  return {
    phase: s.phase,
    round: s.round,
    totalRounds: s.totalRounds,
    numTeams: s.numTeams,
    joined: teams.filter(t => t.joined).length,
    connected: teams.filter(t => t.connected).length,
    itemInTurn: s.itemInTurn,
    itemsPerTurn: s.itemsPerTurn,
    activeTeam: s.activeTeam,
    rows: rankTeams(s).filter(t => t.joined).map(t => ({
      teamId: t.id,
      name: t.name,
      value: s.game === 'subasta' ? scoreLabel(s.game, t) : isScored(s.game) ? `${t.score}` : scoreLabel(s.game, t),
      detail: scoreDetail(s, t),
    })),
  };
};

/** Manda el estado del juego al layout (panel derecho de la app). */
export function useReportStatus(s: PublicState, onStatus?: StatusFn) {
  const key = JSON.stringify(toStatus(s));
  useEffect(() => { onStatus?.(JSON.parse(key)); }, [key, onStatus]);
}

/* ---------- Piezas pequeñas ---------- */

export const TeamBadge = ({ s, teamId, className = '' }: { s: PublicState; teamId: number; className?: string }) => {
  const t = s.teams.find(x => x.id === teamId);
  const c = TEAM_COLORS[teamId] ?? TEAM_COLORS[1];
  return (
    <span className={`inline-flex items-center gap-2 font-display font-semibold ${c.text} ${className}`}>
      <span className={`w-3 h-3 rounded-full ${c.bg}`} />
      {t?.name ?? `Equipo ${teamId}`}
    </span>
  );
};

/** Anillo de cuenta regresiva (mismo estilo que los anillos de calificación). */
export function Ring({ value, max, size = 160, label, stroke = '#F6C453' }: { value: number; max: number; size?: number; label?: ReactNode; stroke?: string }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} stroke="rgba(255,255,255,0.14)" strokeWidth="6" fill="none" />
        <circle cx="50" cy="50" r={r} stroke={stroke} strokeWidth="6" strokeLinecap="round" fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset 900ms linear' }} />
      </svg>
      <span className="font-mono font-bold tabular-nums text-on-surface" style={{ fontSize: size * 0.34 }}>{label ?? value}</span>
    </div>
  );
}

export const Stepper = ({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) => (
  <div className="flex items-center gap-3 bg-surface-high rounded-full pl-5 pr-2 py-2">
    <span className="text-sm font-semibold text-muted">{label}</span>
    <button onClick={() => set(Math.max(min, value - 1))} aria-label={`Menos ${label}`} className="w-8 h-8 rounded-full bg-surface-highest hover:text-accent flex items-center justify-center"><FaMinus size={11} /></button>
    <span className="font-mono font-bold text-lg w-6 text-center tabular-nums">{value}</span>
    <button onClick={() => set(Math.min(max, value + 1))} aria-label={`Más ${label}`} className="w-8 h-8 rounded-full bg-surface-highest hover:text-accent flex items-center justify-center"><FaPlus size={11} /></button>
  </div>
);

export const SectionTitle = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="flex items-center justify-between gap-4">
    <h2 className="font-display font-semibold text-lg text-on-surface">{children}</h2>
    {right}
  </div>
);

/* ---------- LOBBY ---------- */

interface LobbyProps {
  cfg: GameConfig;
  s: HostState;
  extraSettings?: ReactNode;
  onStart: (settings: GameSettings) => void;
  onNewSession: () => void;
  itemsLabel: string;
}

export function TeamLobby({ cfg, s, extraSettings, onStart, onNewSession, itemsLabel }: LobbyProps) {
  const [numTeams, setNumTeams] = useState(s.numTeams);
  const [totalRounds, setTotalRounds] = useState(s.totalRounds);
  const [perPlayer, setPerPlayer] = useState(s.perPlayer || cfg.defaultPerPlayer);
  const [cats, setCats] = useState<string[]>(s.roundCategories);
  const teams = s.teams.slice(0, numTeams);
  const roundCats = Array.from({ length: totalRounds }, (_, i) => cats[i] ?? defaultRoundCategories(cfg, totalRounds)[i]);
  const perTeam = teams.map(t => memberCount(t) * perPlayer);
  const sameSize = perTeam.every(n => n === perTeam[0]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Stepper label="Equipos" value={numTeams} set={setNumTeams} min={2} max={4} />
        <Stepper label="Rondas" value={totalRounds} set={setTotalRounds} min={1} max={6} />
        <Stepper label={itemsLabel} value={perPlayer} set={setPerPlayer} min={1} max={10} />
        {extraSettings}
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted font-semibold">
          Cada integrante juega {perPlayer} seguidas y le pasa el celular al siguiente (5 segundos).
          {' '}{sameSize ? `Son ${perTeam[0]} por equipo en cada ronda` : `Por equipo en cada ronda: ${perTeam.join(' / ')}`}
          {' '}· {perTeam.reduce((a, b) => a + b, 0) * totalRounds} en toda la partida.
        </p>
        <div className="flex flex-wrap gap-2">
          {roundCats.map((c, i) => (
            <label key={i} className="flex items-center gap-2 bg-surface-high rounded-full pl-4 pr-2 py-1.5">
              <span className="text-xs font-semibold text-muted">Ronda {i + 1}</span>
              <select value={c} onChange={e => setCats(() => roundCats.map((x, j) => (j === i ? e.target.value : x)))}
                className="bg-surface-highest rounded-full px-3 py-1 text-sm font-semibold outline-none focus:ring-2 focus:ring-accent">
                {cfg.categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </label>
          ))}
        </div>
      </div>

      <TeamJoinPanel s={s} numTeams={numTeams} onNewSession={onNewSession}
        onStart={() => onStart({ numTeams, totalRounds, perPlayer, roundCategories: roundCats })} />
    </div>
  );
}

/** QR de cada equipo + botón de comenzar (compartido por todos los juegos). */
export function TeamJoinPanel({ s, numTeams, onNewSession, onStart }: { s: PublicState; numTeams: number; onNewSession: () => void; onStart: () => void }) {
  const teams = s.teams.slice(0, numTeams);
  const missing = teams.filter(t => !t.joined);
  return (
    <>
      <SectionTitle right={
        <button onClick={onNewSession} className="btn btn-ghost !py-2 !px-4 text-sm"><FaQrcode /> Nuevos QR</button>
      }>
        <span className="flex items-center gap-2"><FaMobileAlt className="text-accent" /> Cada equipo escanea su QR con un solo celular</span>
      </SectionTitle>

      <div className={`grid gap-4 ${numTeams === 4 ? 'grid-cols-2 xl:grid-cols-4' : numTeams === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {teams.map(t => {
          const c = TEAM_COLORS[t.id];
          return (
            <article key={t.id} className={`tile ${c.bg} p-5 flex flex-col gap-4 text-white`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-lg leading-tight">{t.joined ? t.name : `Equipo ${t.id}`}</h3>
                  <p className="text-xs font-semibold opacity-90 flex items-center gap-1.5 mt-1">
                    {t.connected ? <><FaWifi /> Celular conectado</> : t.joined ? <><FaWifi className="opacity-50" /> Sin señal</> : 'Esperando celular…'}
                  </p>
                </div>
                {t.joined && <span className="w-9 h-9 rounded-full bg-white text-bg flex items-center justify-center shrink-0"><FaUserCheck /></span>}
              </div>
              <div className="bg-white p-2.5 rounded-lg self-center">
                <QRCodeSVG value={teamUrl(s, t.id)} size={128} level="M" />
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-7">
                {t.members.map((m, i) => (
                  <span key={i} className="bg-white/20 text-xs font-semibold px-2.5 py-1 rounded-full">{i + 1}. {m}</span>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2 pt-2">
        <button onClick={onStart} disabled={missing.length > 0} className="btn btn-primary text-lg !px-10 !py-4">
          <FaPlay /> Comenzar
        </button>
        {missing.length > 0 && (
          <p className="text-sm text-muted font-semibold">Falta que se unan: {missing.map(t => `Equipo ${t.id}`).join(', ')}</p>
        )}
      </div>
    </>
  );
}

/* ---------- PREPARACIÓN ---------- */

export function PrepScreen({ s, prepTime, onSkip }: { s: PublicState; prepTime: number; onSkip: () => void }) {
  const team = s.teams.find(t => t.id === s.activeTeam);
  const c = TEAM_COLORS[s.activeTeam] ?? TEAM_COLORS[1];
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className={`tile ${c.bg} w-full max-w-3xl p-10 flex items-center gap-10 text-white`}>
        <div className="flex-1 flex flex-col gap-3">
          <span className="text-sm font-semibold opacity-90">Ronda {s.round} de {s.totalRounds}{s.category ? ` · ${s.category}` : ''}</span>
          <h2 className="font-display font-bold text-5xl leading-tight">Turno de {team?.name}</h2>
          <p className="text-xl font-semibold">Empieza <b className="font-display">{memberName(team)}</b> con {s.perPlayer} seguidas: tomen el celular del equipo.</p>
          {s.validatorTeam > 0 && (
            <p className="text-base font-semibold opacity-90">Valida: {s.teams.find(t => t.id === s.validatorTeam)?.name}</p>
          )}
          <button onClick={onSkip} className="btn bg-white text-bg self-start mt-2">Empezar ya <FaArrowRight /></button>
        </div>
        <div className="relative flex flex-col items-center">
          <Img3D name="bell" float className="absolute -top-16 -right-6 w-24 h-24" style={{ ['--r' as string]: '14deg' }} />
          <div className="bg-bg/40 rounded-full p-2"><Ring value={s.countdown} max={prepTime} size={170} stroke="#FFFFFF" /></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- CAMBIO DE JUGADOR ---------- */

export function SwitchScreen({ s, switchTime, onSkip }: { s: PublicState; switchTime: number; onSkip: () => void }) {
  const team = s.teams.find(t => t.id === s.activeTeam);
  const r = s.result;
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-5">
      {r && (
        <span className={`px-4 py-1.5 rounded-full font-display font-semibold ${r.correct ? 'bg-ok/15 text-ok' : 'bg-bad/15 text-bad'}`}>
          {r.correct ? '¡Correcto!' : r.kind === 'pass' ? 'Pasaron' : r.kind === 'timeout' ? 'Se acabó el tiempo' : s.game === 'precio' ? `+${r.points} pts` : 'Incorrecto'}
          {(s.game === 'mimica' || s.game === 'dibujo') && r.reveal && ` · ${r.reveal}`}
          {r.penalty > 0 && ` · +${r.penalty}s`}
        </span>
      )}
      <div className="relative">
        <Img3D name="phone" float className="w-32 h-32" />
        <FaSyncAlt className="absolute -right-4 top-2 text-3xl text-gold animate-spin" style={{ animationDuration: '3s' }} />
      </div>
      <h2 className="font-display font-bold text-5xl">Cambio de jugador</h2>
      <p className="text-2xl text-muted font-semibold">
        Pásale el celular a <span className="font-display text-on-surface">{memberName(team)}</span>
      </p>
      <Ring value={s.countdown} max={switchTime} size={150} />
      <p className="text-muted font-semibold"><TeamBadge s={s} teamId={s.activeTeam} /> · Jugador {Math.round(s.itemInTurn / s.perPlayer) + 1} de {Math.ceil(s.itemsPerTurn / s.perPlayer)}</p>
      <button onClick={onSkip} className="btn btn-ghost">Continuar ya <FaArrowRight /></button>
    </div>
  );
}

/* ---------- RANKING ---------- */

const WIN_RULE: Record<GameKind, string> = {
  mimica: 'Gana el equipo que tarde menos en total (cada "pasar" o tiempo agotado suma 30 s).',
  dibujo: 'Gana el equipo que tarde menos en total (cada "pasar" o tiempo agotado suma 30 s).',
  preguntas: 'Cada correcta vale 1000 puntos + un bono por contestar rápido. Gana quien sume más.',
  precio: 'Cada producto da hasta 1000 puntos según qué tan cerca quedaron. Gana quien sume más.',
  subasta: 'Gana el equipo con más ganancia: lo que valían sus almacenes menos lo que pagaron.',
  encuesta: 'Gana el equipo con más puntos.',
};

export function ScoreTable({ s }: { s: PublicState }) {
  const ranked = rankTeams(s);
  const top = new Set(winnersOf(s).map(t => t.id));
  return (
    <div className="flex flex-col gap-2 w-full">
      {ranked.map((t, i) => {
        const c = TEAM_COLORS[t.id];
        return (
          <div key={t.id} className={`flex items-center gap-4 p-3 rounded-lg ${top.has(t.id) ? 'bg-surface-high ring-2 ring-accent' : 'bg-surface-high/60'}`}>
            <span className={`w-12 h-12 rounded-md ${c.bg} flex items-center justify-center font-display font-bold text-xl text-white shrink-0`}>
              {top.has(t.id) ? <FaTrophy /> : i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-display font-semibold text-lg truncate">{t.name}</p>
              <p className="text-sm text-muted">{scoreDetail(s, t)}</p>
            </div>
            <span className="font-mono font-bold text-2xl tabular-nums">{scoreLabel(s.game, t)}</span>
          </div>
        );
      })}
      <p className="text-xs text-muted font-semibold mt-1">{WIN_RULE[s.game]}</p>
    </div>
  );
}

export function RoundEndScreen({ s, onNext }: { s: PublicState; onNext: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 max-w-2xl w-full mx-auto">
      <Img3D name="star" float className="w-24 h-24" />
      <h2 className="font-display font-bold text-4xl">Fin de la ronda {s.round}</h2>
      <RoundTable s={s} round={s.round} />
      <p className="text-sm text-muted font-semibold self-start">Así va la partida:</p>
      <ScoreTable s={s} />
      <button onClick={onNext} className="btn btn-primary text-lg !px-10 !py-4">Ronda {s.round + 1}{s.roundCategories[s.round] ? `: ${s.roundCategories[s.round]}` : ''} <FaArrowRight /></button>
    </div>
  );
}

export function FinishedScreen({ s, onAgain, onNewSession }: { s: PublicState; onAgain: () => void; onNewSession: () => void }) {
  const winners = winnersOf(s);
  const tie = winners.length > 1;
  useEffect(() => {
    const audio = document.getElementById('ganador-audio') as HTMLAudioElement | null;
    if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
  }, []);
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 max-w-2xl w-full mx-auto">
      <Confetti width={window.innerWidth} height={window.innerHeight} recycle numberOfPieces={250} colors={['#E0383E', '#F6C453', '#FFFFFF', '#1F8452', '#6EE7A0']} />
      <div className="relative">
        <Img3D name="trophy" float className="w-36 h-36" />
        <Img3D name="popper" className="absolute -left-16 bottom-0 w-16 h-16 -rotate-12" />
        <Img3D name="sparkles" className="absolute -right-14 top-0 w-14 h-14" />
      </div>
      <h2 className="font-display font-bold text-5xl text-center">
        {tie ? `¡Empate entre ${winners.map(w => w.name).join(' y ')}!` : `¡Ganó ${winners[0]?.name}!`}
      </h2>
      <ScoreTable s={s} />
      {s.totalRounds > 1 && <RoundsGrid s={s} />}
      <div className="flex gap-3 z-10">
        <button onClick={onNewSession} className="btn btn-ghost"><FaQrcode /> Nuevos QR</button>
        <button onClick={onAgain} className="btn btn-primary"><FaRedo /> Jugar otra vez</button>
      </div>
    </div>
  );
}

/* ---------- ENCABEZADO DURANTE EL TURNO ---------- */

export function TurnHeader({ s, onExit, right }: { s: PublicState; onExit: () => void; right?: ReactNode }) {
  const team = s.teams.find(t => t.id === s.activeTeam);
  const c = TEAM_COLORS[s.activeTeam] ?? TEAM_COLORS[1];
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <span className={`w-12 h-12 rounded-md ${c.bg} shrink-0`} />
        <div className="min-w-0">
          <p className="font-display font-semibold text-lg truncate">{team?.name} <span className="text-muted font-body text-sm font-semibold">· Ronda {s.round}/{s.totalRounds}</span></p>
          <p className="text-sm text-muted">Juega <b className="text-on-surface">{memberName(team)}</b> · {Math.min(s.playerItem + (s.phase === 'feedback' ? 0 : 1), s.perPlayer)} de {s.perPlayer}{s.category ? ` · ${s.category}` : ''}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {right}
        <button onClick={onExit} className="btn btn-danger !py-2 !px-4 text-sm">Terminar</button>
      </div>
    </div>
  );
}

/** Barra de progreso del turno. */
export const TurnProgress = ({ s }: { s: PublicState }) => (
  <div className="w-full h-2 rounded-full bg-surface-highest overflow-hidden">
    <div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${(s.itemInTurn / s.itemsPerTurn) * 100}%` }} />
  </div>
);
