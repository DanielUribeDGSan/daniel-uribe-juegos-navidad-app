/**
 * Premios en efectivo: paquetes de monedas de $10 numerados que están en la mesa.
 *
 * Es una bolsa para TODOS los juegos (se guarda en la computadora). Cada ronda
 * de cualquier juego tiene un equipo ganador; ese equipo sortea desde su celular
 * (o desde la pantalla) un número al azar de los paquetes que quedan y va por él.
 */
import { useSyncExternalStore } from 'react';
import { llave } from '../data/modo';
import { GameKind, PrizeView, PublicState, RoundStat, roundStat, teamWorth } from './protocol';

export const COIN = 10;

/** [monedas por paquete, cuántos paquetes]: 22 paquetes, 100 monedas = $1000. */
export const PRIZE_PLAN: [number, number][] = [[1, 4], [2, 5], [3, 4], [5, 4], [8, 2], [10, 2], [18, 1]];

export interface Pkg {
  n: number;       // número escrito en la cinta
  coins: number;   // monedas de $10 adentro
  taken?: string;  // quién se lo llevó (juego · ronda · equipo)
}

type Draws = Partial<Record<GameKind, Record<number, Record<number, number>>>>;

export interface PrizeStore {
  v: 1;
  pkgs: Pkg[];
  draws: Draws; // juego → ronda → equipo → número (0 = se saltó el premio)
}

const KEY = llave('tg_prizes');

const GAME_NAME: Record<GameKind, string> = {
  preguntas: 'Preguntas', mimica: 'Mímica', dibujo: 'Dibujo', precio: 'Atínale al precio', subasta: 'Subasta', encuesta: 'La Encuesta',
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Reparte los montos al azar entre los números 1..22. */
export const makePackages = (plan = PRIZE_PLAN): Pkg[] =>
  shuffle(plan.flatMap(([coins, count]) => Array.from({ length: count }, () => coins))).map((coins, i) => ({ n: i + 1, coins }));

const fresh = (): PrizeStore => ({ v: 1, pkgs: makePackages(), draws: {} });

function load(): PrizeStore {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as PrizeStore;
      if (s && s.v === 1 && Array.isArray(s.pkgs) && s.pkgs.length) return { ...s, draws: s.draws || {} };
    }
  } catch { /* sin almacenamiento */ }
  const s = fresh();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
  return s;
}

let store: PrizeStore = load();
const listeners = new Set<() => void>();

function save(next: PrizeStore) {
  store = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  listeners.forEach(l => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key === KEY) { store = load(); listeners.forEach(l => l()); }
  });
}

export const subscribePrizes = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getPrizes = () => store;
export const usePrizes = () => useSyncExternalStore(subscribePrizes, getPrizes);

/** Vuelve a armar la bolsa: nuevos montos al azar y todos los paquetes en la mesa. */
export const resetPrizes = () => save(fresh());

/** Regresa todos los paquetes a la mesa sin cambiar qué trae cada número. */
export const returnAllPrizes = () => save({ ...store, pkgs: store.pkgs.map(({ taken: _t, ...p }) => p), draws: {} });

/** Olvida los sorteos de la partida de un juego (los paquetes ya entregados siguen entregados). */
export const clearDraws = (game: GameKind) => {
  if (!store.draws[game]) return;
  const draws = { ...store.draws };
  delete draws[game];
  save({ ...store, draws });
};

export const freePkgs = (st = store) => st.pkgs.filter(p => !p.taken);
export const totalMoney = (pkgs: Pkg[]) => pkgs.reduce((a, p) => a + p.coins * COIN, 0);

/* ---------- Ganador de cada ronda ---------- */

const timed = (g: GameKind) => g === 'mimica' || g === 'dibujo';

/** ¿El equipo hizo algo en la ronda como para ganarla? */
const qualifies = (g: GameKind, r: RoundStat) =>
  timed(g) ? r.correct > 0 : g === 'preguntas' ? r.correct > 0 : r.points > 0;

/**
 * Comparador de una ronda: negativo = `a` fue mejor.
 *  - preguntas / mímica / dibujo: más correctas; empate → menos tiempo
 *  - precio: más puntos (más cerca del precio); empate → menos tiempo en contestar
 *  - encuesta: más puntos
 */
export const compareRound = (game: GameKind) => (a: RoundStat, b: RoundStat) => {
  if (timed(game) || game === 'preguntas') return b.correct - a.correct || a.time - b.time;
  if (game === 'precio') return b.points - a.points || a.time - b.time;
  return b.points - a.points;
};

/**
 * Equipos que ganaron la ronda (más de uno = empate; ninguno si nadie hizo nada).
 * Subasta: el premio del almacén solo lo gana el equipo que lo compró, y solo si al terminar
 * quedó en primer lugar en dinero (efectivo + lo que vale lo que compró). Si nadie lo compró
 * o quien lo compró no quedó primero, ese almacén no da premio.
 */
export const roundWinners = (s: PublicState, round: number): number[] => {
  if (s.game === 'subasta') {
    const teams = s.teams.slice(0, s.numTeams);
    const buyer = teams.find(t => roundStat(t, round).correct > 0);
    if (!buyer) return [];
    const best = Math.max(...teams.map(teamWorth));
    return teamWorth(buyer) >= best ? [buyer.id] : [];
  }
  const teams = s.teams.slice(0, s.numTeams).map(t => ({ id: t.id, r: roundStat(t, round) })).filter(x => qualifies(s.game, x.r));
  if (!teams.length) return [];
  const cmp = compareRound(s.game);
  const best = [...teams].sort((a, b) => cmp(a.r, b.r))[0];
  return teams.filter(x => cmp(x.r, best.r) === 0).map(x => x.id);
};

/* ---------- Sorteo ---------- */

/** Ronda cuyo premio se está entregando ahora (o null). */
export const prizeRound = (s: PublicState): number | null => {
  if (s.game === 'subasta') return s.phase === 'feedback' ? s.round : null;
  return s.phase === 'round_end' || s.phase === 'finished' ? s.round : null;
};

export const prizeView = (s: PublicState, st = store): PrizeView | null => {
  const round = prizeRound(s);
  if (!round) return null;
  return {
    round,
    winners: roundWinners(s, round),
    draws: { ...(st.draws[s.game]?.[round] || {}) },
    left: freePkgs(st).length,
  };
};

/** ¿Falta que algún ganador sortee su premio? */
export const prizePending = (s: PublicState, st = store) => {
  const v = prizeView(s, st);
  return !!v && v.left > 0 && v.winners.some(id => !(id in v.draws));
};

const setDraw = (st: PrizeStore, game: GameKind, round: number, teamId: number, n: number): Draws => ({
  ...st.draws,
  [game]: { ...(st.draws[game] || {}), [round]: { ...(st.draws[game]?.[round] || {}), [teamId]: n } },
});

/** Sortea un paquete para un equipo ganador. Devuelve el número (o null si no le toca). */
export function drawPrize(s: PublicState, teamId: number, rand = Math.random): number | null {
  const v = prizeView(s);
  if (!v || !v.winners.includes(teamId) || teamId in v.draws) return null;
  const free = freePkgs();
  if (!free.length) return null;
  const pkg = free[Math.floor(rand() * free.length)];
  const team = s.teams.find(t => t.id === teamId);
  const taken = `${GAME_NAME[s.game]} · ${s.game === 'subasta' ? 'almacén' : 'ronda'} ${v.round} · ${team?.name ?? `Equipo ${teamId}`}`;
  save({
    ...store,
    pkgs: store.pkgs.map(p => (p.n === pkg.n ? { ...p, taken } : p)),
    draws: setDraw(store, s.game, v.round, teamId, pkg.n),
  });
  return pkg.n;
}

/** Sigue sin entregar premio a los ganadores que no han sorteado. */
export function skipPrize(s: PublicState) {
  const v = prizeView(s);
  if (!v) return;
  let st = store;
  v.winners.filter(id => !(id in v.draws)).forEach(id => { st = { ...st, draws: setDraw(st, s.game, v.round, id, 0) }; });
  save(st);
}
