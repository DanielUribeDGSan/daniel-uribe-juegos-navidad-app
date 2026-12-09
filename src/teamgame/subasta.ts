// Subasta de almacenes: reglas (funciones puras).
//
// Cada equipo empieza con el mismo dinero para toda la partida. Cada ronda tiene tantos almacenes
// como equipos y se abren uno por uno: se ven algunos artículos y el resto viene en cajas cerradas.
// Todos los equipos pujan al mismo tiempo desde su celular; cada puja reinicia el reloj. Cuando se
// acaba el tiempo, el que pujó más paga su puja (ese dinero ya no lo puede usar) y se revela todo.
// Cada equipo puede comprar UN almacén por ronda. Gana la ronda quien compró el almacén que le dejó
// más ganancia (quien no compró, no gana). Gana el juego quien termina con más dinero:
// lo que le sobró + el valor de lo que compró.
import REAL from '../data/subasta_units.json';
import { MODO_PRUEBA } from '../data/modo';
import { PRUEBA_SUBASTA } from '../data/prueba';

const DATA = MODO_PRUEBA ? PRUEBA_SUBASTA : REAL;
import { ActionPayload, AuctionItemView, MAX_TEAMS, PublicState, addRound, roundStat } from './protocol';
import { emptyTeam, mapTeam, migrateTeams, shuffle } from './engine';
import type { HostLogic } from './useTeamHost';

type Row = [name: string, note: string, value: number, wiki: string];
export interface UnitItem { name: string; note: string; value: number }
export interface Unit { name: string; hint: string; items: UnitItem[] }

export const UNITS: Unit[] = (DATA as unknown as { units: { name: string; hint: string; items: Row[] }[] }).units.map(u => ({
  name: u.name,
  hint: u.hint,
  items: u.items.map(([name, note, value]) => ({ name, note, value })),
}));

export const SUBASTA = {
  visible: 3,        // artículos que se alcanzan a ver
  openTime: 15,      // segundos para ver el almacén antes de pujar
  bidTime: 20,       // segundos de subasta
  extend: 10,        // cada puja deja al menos estos segundos en el reloj
  revealTime: 30,    // segundos mostrando lo que había adentro
  openingBid: 500,   // puja mínima
  minRaise: 100,     // subida mínima
  budgets: [10000, 20000, 30000],
};

export interface SubastaState extends PublicState {
  order: number[];   // almacenes de esta partida (índices de UNITS)
  budget: number;    // dinero inicial de cada equipo
}

export interface SubastaSettings { numTeams: number; totalRounds: number; budget: number }

const bump = (s: SubastaState): SubastaState => ({ ...s, seq: s.seq + 1 });

/** Posición del almacén actual en `order` (ronda y almacén dentro de la ronda). */
const unitPos = (s: PublicState, round = s.round, k = s.itemInTurn) => (round - 1) * s.itemsPerTurn + (k - 1);

export const currentUnit = (s: SubastaState): Unit | undefined => UNITS[s.order[unitPos(s)]];

/** Rondas posibles con `numTeams` equipos (un almacén por equipo en cada ronda). */
export const maxRounds = (numTeams: number) => Math.max(1, Math.floor(UNITS.length / Math.max(1, numTeams)));

/** ¿El equipo ya compró un almacén en esta ronda? (solo uno por ronda) */
export const boughtThisRound = (s: PublicState, teamId: number) =>
  roundStat(s.teams.find(t => t.id === teamId), s.round).correct > 0;

export const initialSubasta = (sessionId: string): SubastaState => ({
  game: 'subasta',
  sessionId,
  seq: 1,
  phase: 'lobby',
  numTeams: 3,
  totalRounds: 4,
  itemsPerTurn: 1,
  perPlayer: 1,
  playerItem: 0,
  roundCategories: [],
  round: 1,
  activeTeam: 0,
  validatorTeam: 0,
  itemInTurn: 0,
  itemCounter: 0,
  countdown: 0,
  turnElapsed: 0,
  teams: Array.from({ length: MAX_TEAMS }, (_, i) => emptyTeam(i + 1)),
  question: null,
  word: null,
  price: null,
  auction: null,
  result: null,
  category: null,
  order: [],
  budget: 20000,
});

const hiddenView = (it: UnitItem): AuctionItemView => ({ name: it.name, note: '', value: null });

const openUnit = (s: SubastaState, round: number, k: number): SubastaState => {
  const pos = unitPos(s, round, k);
  const unit = UNITS[s.order[pos]];
  return bump({
    ...s,
    phase: 'prep',
    round,
    itemInTurn: k,
    countdown: SUBASTA.openTime,
    category: unit.name,
    itemCounter: pos + 1,
    result: null,
    auction: {
      unit: unit.name,
      hint: unit.hint,
      visible: unit.items.slice(0, SUBASTA.visible).map(hiddenView),
      hidden: Math.max(0, unit.items.length - SUBASTA.visible),
      items: null,
      total: null,
      openingBid: SUBASTA.openingBid,
      highBid: 0,
      highTeam: 0,
      bids: [],
    },
  });
};

export const startSubasta = (s: SubastaState, st: SubastaSettings): SubastaState => {
  const rounds = Math.max(1, Math.min(st.totalRounds, maxRounds(st.numTeams)));
  const n: SubastaState = {
    ...s,
    numTeams: st.numTeams,
    totalRounds: rounds,
    itemsPerTurn: st.numTeams,
    budget: st.budget,
    order: shuffle(UNITS.map((_, i) => i)).slice(0, rounds * st.numTeams),
    teams: s.teams.map(t => ({ ...t, score: 0, timeSec: 0, correct: 0, nextMember: 0, cash: st.budget, rounds: [] })),
  };
  return openUnit(n, 1, 1);
};

/** Empieza la subasta (se salta el tiempo de ver el almacén). */
export const startBidding = (s: SubastaState): SubastaState =>
  s.phase === 'prep' ? bump({ ...s, phase: 'turn', countdown: SUBASTA.bidTime }) : s;

/** ¡Vendido! Cobra la puja y revela todo el almacén. */
export const sell = (s: SubastaState): SubastaState => {
  if (s.phase !== 'turn' || !s.auction) return s;
  const unit = currentUnit(s);
  if (!unit) return s;
  const total = unit.items.reduce((sum, it) => sum + it.value, 0);
  const a = s.auction;
  let n: SubastaState = s;
  if (a.highTeam) {
    n = mapTeam(n, a.highTeam, t => addRound({ ...t, cash: t.cash - a.highBid, score: t.score + total, correct: t.correct + 1 }, s.round, { points: total - a.highBid, correct: 1 }));
  }
  const winner = n.teams.find(t => t.id === a.highTeam);
  return bump({
    ...n,
    phase: 'feedback',
    countdown: SUBASTA.revealTime,
    auction: { ...a, items: unit.items.map(it => ({ ...it })), total },
    result: {
      kind: 'answer',
      correct: a.highTeam > 0 && total >= a.highBid,
      chosen: null,
      correctIdx: null,
      points: a.highTeam ? total - a.highBid : 0, // ganancia (o pérdida) del ganador
      penalty: 0,
      reveal: winner?.name ?? '',
      guess: a.highTeam ? a.highBid : null,
      actual: total,
    },
  });
};

/** Después de revelar: siguiente almacén de la ronda, fin de la ronda o fin del juego. */
export const nextUnit = (s: SubastaState): SubastaState => {
  if (s.phase !== 'feedback') return s;
  if (s.itemInTurn < s.itemsPerTurn) return openUnit(s, s.round, s.itemInTurn + 1);
  const base: SubastaState = { ...s, countdown: 0, auction: null, result: null };
  return bump({ ...base, phase: s.round < s.totalRounds ? 'round_end' : 'finished' });
};

/** Siguiente ronda (después de entregar el premio). */
export const nextRoundSubasta = (s: SubastaState): SubastaState =>
  s.phase === 'round_end' ? openUnit(s, s.round + 1, 1) : s;

/** Puja mínima que puede hacer cualquier equipo ahora. */
export const minBid = (s: PublicState) => {
  const a = s.auction;
  if (!a) return 0;
  return a.highTeam ? a.highBid + SUBASTA.minRaise : a.openingBid;
};

export const placeBid = (s: SubastaState, teamId: number, amount: number): SubastaState => {
  const a = s.auction;
  if (s.phase !== 'turn' || !a) return s;
  const team = s.teams.find(t => t.id === teamId);
  if (!team || teamId > s.numTeams || teamId === a.highTeam || boughtThisRound(s, teamId)) return s;
  const bid = Math.round(amount);
  if (!Number.isFinite(bid) || bid < minBid(s) || bid > team.cash) return s;
  return bump({
    ...s,
    countdown: Math.max(s.countdown, SUBASTA.extend),
    auction: { ...a, highBid: bid, highTeam: teamId, bids: [{ team: teamId, amount: bid }, ...a.bids].slice(0, 6) },
  });
};

export const backToLobbySubasta = (s: SubastaState): SubastaState =>
  bump({
    ...s,
    phase: 'lobby',
    round: 1,
    itemInTurn: 0,
    countdown: 0,
    auction: null,
    result: null,
    category: null,
    teams: s.teams.map(t => ({ ...t, score: 0, correct: 0, cash: 0, rounds: [] })),
  });

const tickSubasta = (s: SubastaState): SubastaState => {
  switch (s.phase) {
    case 'prep':
      return s.countdown <= 1 ? startBidding(s) : { ...s, countdown: s.countdown - 1 };
    case 'turn':
      return s.countdown <= 1 ? sell({ ...s, countdown: 0 }) : { ...s, countdown: s.countdown - 1 };
    case 'feedback':
      return s.countdown <= 1 ? nextUnit(s) : { ...s, countdown: s.countdown - 1 };
    default:
      return s;
  }
};

const applySubasta = (s: SubastaState, a: ActionPayload): SubastaState => {
  // Las pujas no revisan `seq`: lo que importa es que superen la puja actual.
  if (a?.type === 'bid' && typeof a.amount === 'number') return placeBid(s, a.teamId, a.amount);
  return s;
};

export const SUBASTA_LOGIC: HostLogic<SubastaState> = {
  game: 'subasta',
  initial: initialSubasta,
  migrate: saved => ({ ...initialSubasta(saved.sessionId), ...saved, teams: migrateTeams(saved.teams) }),
  tick: tickSubasta,
  apply: applySubasta,
  toPublic: ({ order: _o, budget: _b, ...pub }) => pub,
};
