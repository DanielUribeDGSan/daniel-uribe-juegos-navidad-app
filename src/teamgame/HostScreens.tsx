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
  GameKind, Phase, PublicState, RoundStat, TEAM_COLORS, TeamState, formatMoney, formatTime, memberCount, memberName, rankTeams,
  roundStat, scoreLabel, signedMoney, teamProfit, winnersOf, isSimultaneous,
} from './protocol';
import { compareRound, roundWinners } from './prizes';
import { PrizeBox, usePrizeGate } from './PrizeBox';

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
    case 'precio': return `Qué tan cerca quedaron · contestaron en ${t.timeSec} s`;
    case 'encuesta': return `${t.correct} tableros ganados · ${t.score} puntos`;
    default: return `${t.correct} aciertos`;
  }
};

/* ---------- Marcador por ronda ---------- */

const ROUND_WORD: Partial<Record<GameKind, string>> = {};

/** Texto del marcador de una ronda. */
export const roundLabel = (game: GameKind, r: RoundStat) => {
  switch (game) {
    case 'mimica': case 'dibujo': return `${r.correct} ✓ · ${formatTime(r.time)}`;
    case 'preguntas': return `${r.correct} ✓ · ${r.time} s`;
    case 'precio': return `${r.points} pts · ${r.time} s`;
    case 'subasta': return r.correct ? signedMoney(r.points) : 'No compró';
    case 'encuesta': return `${r.correct} 🏆 · ${r.points} pts`;
    default: return `${r.points} pts`;
  }
};

const roundHint = (game: GameKind) =>
  game === 'mimica' || game === 'dibujo' ? 'Gana la ronda quien adivine más; si empatan, quien tardó menos (cada "pasar" suma 20 s).'
    : game === 'preguntas' ? 'Gana la ronda quien tenga más correctas; si empatan, quien contestó más rápido.'
    : game === 'precio' ? 'Gana quien quedó más cerca del precio; si empatan, quien contestó más rápido.'
    : game === 'subasta' ? 'Gana la ronda quien compró el almacén que le dejó más dinero. Quien no compró nada en la ronda no puede ganar.'
    : game === 'encuesta' ? 'Gana la ronda quien ganó más tableros; si empatan, quien hizo más puntos.'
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
            <span className="font-mono font-bold tabular-nums">{roundLabel(s.game, r)}</span>
            {best && <span className="text-xs font-bold text-gold">{winners.length > 1 ? 'EMPATE' : 'GANÓ'}</span>}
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
      <p className="text-xs text-muted font-semibold mt-1">En dorado: quién ganó cada ronda.</p>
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
        const active = t.id === s.activeTeam || (isSimultaneous(s.game) && s.phase === 'turn' && !!s.answered?.includes(t.id));
        return (
          <span key={t.id} className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm ${active ? 'bg-surface-highest ring-2 ring-gold' : 'bg-surface-high'}`}>
            <span className={`w-2.5 h-2.5 rounded-full ${TEAM_COLORS[t.id].bg}`} />
            <span className="font-semibold truncate max-w-28">{t.name}</span>
            <span className="font-mono font-bold tabular-nums">{s.game === 'preguntas' ? `${r.correct} ✓ · ${r.time}s` : s.game === 'precio' ? `${r.points} pts` : formatTime(r.time)}</span>
            {isSimultaneous(s.game) && s.phase === 'turn' && s.answered?.includes(t.id) && <span className="text-xs font-bold text-ok">¡Listo!</span>}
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
      value: s.game === 'precio' ? `${t.score}` : scoreLabel(s.game, t),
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
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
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
        {cfg.simultaneous ? (
          <p className="text-sm text-muted font-semibold">
            Todos los equipos juegan la misma {cfg.game === 'precio' ? 'ronda de productos' : 'pregunta'} al mismo tiempo, cada uno desde su celular.
            {' '}Cada integrante contesta {perPlayer} seguidas y le pasa el celular al siguiente.
            {' '}Son {Math.max(...teams.map(t => memberCount(t))) * perPlayer} por ronda · {Math.max(...teams.map(t => memberCount(t))) * perPlayer * totalRounds} en toda la partida.
          </p>
        ) : (
          <p className="text-sm text-muted font-semibold">
            Cada integrante juega {perPlayer} seguidas y le pasa el celular al siguiente (5 segundos).
            {' '}{sameSize ? `Son ${perTeam[0]} por equipo en cada ronda` : `Por equipo en cada ronda: ${perTeam.join(' / ')}`}
            {' '}· {perTeam.reduce((a, b) => a + b, 0) * totalRounds} en toda la partida.
          </p>
        )}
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

/** Todos a la vez: quién contesta en cada equipo y quién ya está listo. */
function AllTeamsPlayers({ s }: { s: PublicState }) {
  return (
    <div className={`grid gap-3 w-full ${s.numTeams >= 3 ? 'grid-cols-2' : 'grid-cols-2'}`}>
      {s.teams.slice(0, s.numTeams).map(t => {
        const ready = !!s.answered?.includes(t.id);
        return (
          <div key={t.id} className={`tile ${TEAM_COLORS[t.id].bg} p-4 text-white text-left flex items-center gap-3`}>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold opacity-90 truncate">{t.name}</p>
              <p className="font-display font-bold text-2xl truncate">{memberName(t)}</p>
            </div>
            {ready && <span className="bg-white text-bg rounded-full px-3 py-1 text-sm font-bold">¡Listos!</span>}
          </div>
        );
      })}
    </div>
  );
}

export function PrepScreen({ s, prepTime, onSkip }: { s: PublicState; prepTime: number; onSkip: () => void }) {
  if (s.activeTeam === 0 && isSimultaneous(s.game)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 max-w-3xl w-full mx-auto text-center">
        <span className="text-sm font-semibold text-gold">Ronda {s.round} de {s.totalRounds}{s.category ? ` · ${s.category}` : ''}</span>
        <h2 className="font-display font-bold text-5xl leading-tight">¡Todos los equipos a la vez!</h2>
        <p className="text-xl text-muted font-semibold">Contesta primero (cada quien {s.perPlayer} seguidas):</p>
        <AllTeamsPlayers s={s} />
        <Ring value={s.countdown} max={prepTime} size={130} />
        <button onClick={onSkip} className="btn btn-primary">Empezar ya <FaArrowRight /></button>
      </div>
    );
  }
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
  if (s.activeTeam === 0 && isSimultaneous(s.game)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-5 max-w-3xl w-full mx-auto text-center">
        <div className="relative">
          <Img3D name="phone" float className="w-28 h-28" />
          <FaSyncAlt className="absolute -right-4 top-2 text-3xl text-gold animate-spin" style={{ animationDuration: '3s' }} />
        </div>
        <h2 className="font-display font-bold text-5xl">Cambio de jugador</h2>
        <p className="text-xl text-muted font-semibold">Cada equipo le pasa el celular a:</p>
        <AllTeamsPlayers s={s} />
        <Ring value={s.countdown} max={switchTime} size={130} />
        <button onClick={onSkip} className="btn btn-ghost">Continuar ya <FaArrowRight /></button>
      </div>
    );
  }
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
  mimica: 'Gana el equipo que adivine más; si empatan, el que tardó menos (cada "pasar" o tiempo agotado suma 20 s).',
  dibujo: 'Gana el equipo que adivine más; si empatan, el que tardó menos (cada "pasar" o tiempo agotado suma 20 s).',
  preguntas: 'Gana el equipo con más respuestas correctas; si empatan, el que contestó más rápido.',
  precio: 'Cada producto da hasta 1000 puntos según qué tan cerca quedaron. Gana quien sume más; si empatan, el más rápido.',
  subasta: 'Gana el equipo con más dinero: lo que le sobró más lo que valen los almacenes que compró.',
  encuesta: 'Gana el equipo que ganó más tableros; si empatan, el que hizo más puntos.',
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
  const pending = usePrizeGate(s);
  return (
    <div className="flex-1 flex flex-col items-center gap-6 max-w-2xl w-full mx-auto py-4">
      <Img3D name="star" float className="w-24 h-24" />
      <h2 className="font-display font-bold text-4xl">Fin de la ronda {s.round}</h2>
      <RoundTable s={s} round={s.round} />
      <PrizeBox s={s} />
      <p className="text-sm text-muted font-semibold self-start">Así va la partida:</p>
      <ScoreTable s={s} />
      <button onClick={onNext} disabled={pending} className="btn btn-primary text-lg !px-10 !py-4 disabled:opacity-40 shrink-0">Ronda {s.round + 1}{s.roundCategories[s.round] ? `: ${s.roundCategories[s.round]}` : ''} <FaArrowRight /></button>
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
    <div className="flex-1 flex flex-col items-center gap-6 max-w-2xl w-full mx-auto py-4">
      <Confetti width={window.innerWidth} height={window.innerHeight} recycle numberOfPieces={250} colors={['#E0383E', '#F6C453', '#FFFFFF', '#1F8452', '#6EE7A0']} />
      <div className="relative">
        <Img3D name="trophy" float className="w-36 h-36" />
        <Img3D name="popper" className="absolute -left-16 bottom-0 w-16 h-16 -rotate-12" />
        <Img3D name="sparkles" className="absolute -right-14 top-0 w-14 h-14" />
      </div>
      <h2 className="font-display font-bold text-5xl text-center">
        {tie ? `¡Empate entre ${winners.map(w => w.name).join(' y ')}!` : `¡Ganó ${winners[0]?.name}!`}
      </h2>
      <PrizeBox s={s} />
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
  if (s.activeTeam === 0 && isSimultaneous(s.game)) {
    const n = Math.min(s.itemInTurn + (s.phase === 'feedback' ? 0 : 1), s.itemsPerTurn);
    return (
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display font-semibold text-lg truncate">Todos los equipos <span className="text-muted font-body text-sm font-semibold">· Ronda {s.round}/{s.totalRounds}</span></p>
          <p className="text-sm text-muted">{s.game === 'precio' ? 'Producto' : 'Pregunta'} {n} de {s.itemsPerTurn}{s.category ? ` · ${s.category}` : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          {right}
          <button onClick={onExit} className="btn btn-danger !py-2 !px-4 text-sm">Terminar</button>
        </div>
      </div>
    );
  }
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
