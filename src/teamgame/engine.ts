// Motor de turnos por equipos. Funciones puras: reciben un estado y regresan el siguiente.
//
// Estructura de una partida:
//   ronda (una categoría distinta cada ronda)
//     └─ turno de cada equipo
//          └─ cada integrante juega `perPlayer` preguntas/palabras seguidas
//             y luego hay `switchTime` segundos para pasarle el celular al siguiente.
import {
  ActionPayload, GameKind, JoinPayload, MAX_TEAMS, PublicState, ResultKind, ResultView, TeamState,
  addRound, memberCount, pricePoints, validatorFor,
} from './protocol';

/** Estado completo del host: lo público + datos que no se mandan a los celulares. */
export interface HostState extends PublicState {
  pool: number[];            // orden de preguntas/palabras de la ronda
  poolPos: number;           // siguiente posición del pool
  used: number[];            // ya salieron en esta partida (no se repiten)
  answerIdx: number | null;  // respuesta correcta de la pregunta actual
  priceAnswer: number | null; // precio real del producto actual
}

export type ItemView = Pick<HostState, 'question' | 'word' | 'price' | 'answerIdx' | 'priceAnswer'>;

export interface GameConfig {
  game: GameKind;
  prepTime: number;      // segundos de "prepárense" antes de cada turno de equipo
  itemTime: number;      // segundos por pregunta / palabra
  feedbackTime: number;  // segundos mostrando el resultado (0 = sin pantalla)
  switchTime: number;    // segundos para pasar el celular
  usesValidator: boolean;
  timed: boolean;        // cuenta el tiempo del turno (mímica/dibujo)
  passPenalty: number;   // segundos extra al pasar / agotar tiempo
  defaultPerPlayer: number;
  defaultRounds: number;
  categories: string[];  // en orden: las primeras son las de las rondas por defecto
  itemCount: number;
  categoryOf: (i: number) => string;
  applyItem: (i: number) => ItemView;
}

export interface GameSettings {
  numTeams: number;
  totalRounds: number;
  perPlayer: number;
  roundCategories: string[];
}

export const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Completa campos nuevos de los equipos guardados con versiones anteriores. */
export const migrateTeams = (teams: TeamState[]) => teams.map(t => ({ ...emptyTeam(t.id), ...t }));

export const randomSessionId = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
};

/** Categorías por defecto para `rounds` rondas. */
export const defaultRoundCategories = (cfg: GameConfig, rounds: number) =>
  Array.from({ length: rounds }, (_, i) => cfg.categories[i % cfg.categories.length]);

export const emptyTeam = (id: number): TeamState => ({
  id, name: `Equipo ${id}`, members: [], joined: false, connected: false,
  nextMember: 0, score: 0, timeSec: 0, correct: 0, cash: 0, rounds: [],
});

const NO_ITEM: ItemView = { question: null, word: null, price: null, answerIdx: null, priceAnswer: null };

export const initialState = (cfg: GameConfig, sessionId: string): HostState => ({
  game: cfg.game,
  sessionId,
  seq: 1,
  phase: 'lobby',
  numTeams: 3,
  totalRounds: cfg.defaultRounds,
  itemsPerTurn: cfg.defaultPerPlayer * 4,
  perPlayer: cfg.defaultPerPlayer,
  playerItem: 0,
  roundCategories: defaultRoundCategories(cfg, cfg.defaultRounds),
  round: 1,
  activeTeam: 0,
  validatorTeam: 0,
  itemInTurn: 0,
  itemCounter: 0,
  countdown: 0,
  turnElapsed: 0,
  teams: Array.from({ length: MAX_TEAMS }, (_, i) => emptyTeam(i + 1)),
  ...NO_ITEM,
  auction: null,
  result: null,
  category: null,
  pool: [],
  poolPos: 0,
  used: [],
});

/** Completa campos que no existían en sesiones guardadas con versiones anteriores. */
export const migrate = (cfg: GameConfig, saved: HostState): HostState => ({
  ...initialState(cfg, saved.sessionId),
  ...saved,
  perPlayer: saved.perPlayer || cfg.defaultPerPlayer,
  roundCategories: Array.isArray(saved.roundCategories) && saved.roundCategories.length
    ? saved.roundCategories : defaultRoundCategories(cfg, cfg.defaultRounds),
  totalRounds: saved.perPlayer ? saved.totalRounds : cfg.defaultRounds,
  used: Array.isArray(saved.used) ? saved.used : [],
  teams: migrateTeams(saved.teams),
});

export const toPublic = (s: HostState): PublicState => {
  const { pool: _p, poolPos: _pp, used: _u, answerIdx: _a, priceAnswer: _pa, ...pub } = s;
  return pub;
};

const bump = (s: HostState): HostState => ({ ...s, seq: s.seq + 1 });

export const mapTeam = <S extends PublicState>(s: S, id: number, fn: (t: TeamState) => TeamState): S => ({
  ...s,
  teams: s.teams.map(t => (t.id === id ? fn(t) : t)),
});

export const joinTeam = <S extends PublicState>(s: S, p: JoinPayload): S => {
  if (!(p.teamId >= 1 && p.teamId <= MAX_TEAMS)) return s;
  const members = (p.members || []).map(m => String(m).trim()).filter(Boolean).slice(0, 8);
  const name = String(p.name || '').trim().slice(0, 24) || `Equipo ${p.teamId}`;
  const cur = s.teams.find(t => t.id === p.teamId)!;
  if (cur.joined && cur.name === name && cur.members.join('|') === members.join('|')) return s;
  return mapTeam(s, p.teamId, t => ({ ...t, name, members, joined: true }));
};

/** Arma el orden de la ronda: primero la categoría de la ronda, luego las demás, sin repetir. */
const setupRound = (cfg: GameConfig, s: HostState, round: number): HostState => {
  const category = s.roundCategories[round - 1] ?? cfg.categories[(round - 1) % cfg.categories.length];
  const used = new Set(s.used);
  const all = Array.from({ length: cfg.itemCount }, (_, i) => i);
  const fresh = all.filter(i => !used.has(i));
  const pool = [
    ...shuffle(fresh.filter(i => cfg.categoryOf(i) === category)),
    ...shuffle(fresh.filter(i => cfg.categoryOf(i) !== category)),
    ...shuffle(all.filter(i => used.has(i))), // solo si de plano se acaban
  ];
  return { ...s, round, category, pool, poolPos: 0 };
};

const goPrep = (cfg: GameConfig, s: HostState, team: number): HostState =>
  bump({
    ...s,
    phase: 'prep',
    activeTeam: team,
    validatorTeam: cfg.usesValidator ? validatorFor(team, s.numTeams) : 0,
    itemsPerTurn: memberCount(s.teams.find(t => t.id === team)) * s.perPlayer,
    itemInTurn: 0,
    playerItem: 0,
    turnElapsed: 0,
    countdown: cfg.prepTime,
    ...NO_ITEM,
    result: null,
  });

const startItem = (cfg: GameConfig, s: HostState): HostState => {
  const idx = s.pool.length ? s.pool[s.poolPos % s.pool.length] : 0;
  return bump({
    ...s,
    phase: 'turn',
    countdown: cfg.itemTime,
    poolPos: s.poolPos + 1,
    used: s.used.includes(idx) ? s.used : [...s.used, idx],
    ...cfg.applyItem(idx),
  });
};

const endTurn = (cfg: GameConfig, s: HostState): HostState => {
  const next = s.activeTeam + 1;
  if (next <= s.numTeams) return goPrep(cfg, s, next);
  const base = { ...s, activeTeam: 0, validatorTeam: 0, ...NO_ITEM, countdown: 0 };
  return bump({ ...base, phase: s.round < s.totalRounds ? 'round_end' : 'finished' });
};

/** Después de cada pregunta/palabra: sigue el mismo integrante, cambio de jugador o fin del turno. */
const afterItem = (cfg: GameConfig, s: HostState): HostState => {
  if (s.playerItem < s.perPlayer && s.itemInTurn < s.itemsPerTurn) return startItem(cfg, s);
  const n = mapTeam(s, s.activeTeam, t => ({ ...t, nextMember: t.nextMember + 1 }));
  if (n.itemInTurn >= n.itemsPerTurn) return endTurn(cfg, n);
  return bump({ ...n, phase: 'switch', playerItem: 0, countdown: cfg.switchTime, ...NO_ITEM });
};

/** Cierra la pregunta/palabra actual con un resultado. */
export const resolveItem = (
  cfg: GameConfig, s: HostState, kind: ResultKind, chosen: number | null = null, guess: number | null = null,
): HostState => {
  if (s.phase !== 'turn') return s;
  let correct = false;
  let points = 0;
  let penalty = 0;
  let answerTime = 0; // preguntas: segundos que tardaron en contestar
  let reveal = s.word ?? '';

  if (cfg.game === 'preguntas') {
    correct = kind === 'answer' && chosen !== null && chosen === s.answerIdx;
    points = correct ? 1000 + s.countdown * 10 : 0;
    answerTime = kind === 'answer' ? cfg.itemTime - s.countdown : cfg.itemTime;
    reveal = s.question && s.answerIdx !== null ? s.question.options[s.answerIdx] : '';
  } else if (cfg.game === 'precio') {
    const actual = s.priceAnswer ?? 0;
    if (kind === 'guess' && guess !== null) {
      points = pricePoints(guess, actual);
      correct = actual > 0 && Math.abs(guess - actual) / actual <= 0.1;
    }
    answerTime = kind === 'guess' ? cfg.itemTime - s.countdown : cfg.itemTime;
    reveal = s.price?.name ?? '';
  } else {
    correct = kind === 'correct';
    penalty = kind === 'pass' || kind === 'timeout' ? cfg.passPenalty : 0;
  }

  const result: ResultView = {
    kind, correct, chosen,
    correctIdx: cfg.game === 'preguntas' ? s.answerIdx : null,
    points, penalty, reveal,
    guess: cfg.game === 'precio' ? guess : null,
    actual: cfg.game === 'precio' ? s.priceAnswer : null,
  };

  let n = mapTeam(s, s.activeTeam, t => addRound({
    ...t,
    score: t.score + points,
    timeSec: t.timeSec + penalty + answerTime,
    correct: t.correct + (correct ? 1 : 0),
  }, s.round, { time: penalty + answerTime, correct: correct ? 1 : 0, points }));
  n = {
    ...n,
    result,
    turnElapsed: n.turnElapsed + penalty,
    itemCounter: n.itemCounter + 1,
    itemInTurn: n.itemInTurn + 1,
    playerItem: n.playerItem + 1,
  };

  if (cfg.feedbackTime > 0) {
    // Se deja la pregunta/producto visible para mostrar el resultado.
    return bump({ ...n, phase: 'feedback', countdown: cfg.feedbackTime });
  }
  return afterItem(cfg, n);
};

export const startGame = (cfg: GameConfig, s: HostState, settings: GameSettings): HostState => {
  const roundCategories = Array.from({ length: settings.totalRounds }, (_, i) =>
    settings.roundCategories[i] ?? cfg.categories[i % cfg.categories.length]);
  let n: HostState = {
    ...s,
    ...settings,
    roundCategories,
    itemCounter: 0,
    used: [],
    result: null,
    teams: s.teams.map(t => ({ ...t, score: 0, timeSec: 0, correct: 0, nextMember: 0, rounds: [] })),
  };
  n = setupRound(cfg, n, 1);
  return goPrep(cfg, n, 1);
};

export const nextRound = (cfg: GameConfig, s: HostState): HostState => {
  if (s.phase !== 'round_end') return s;
  return goPrep(cfg, setupRound(cfg, s, s.round + 1), 1);
};

export const backToLobby = (s: HostState): HostState =>
  bump({
    ...s,
    phase: 'lobby',
    round: 1,
    activeTeam: 0,
    validatorTeam: 0,
    itemInTurn: 0,
    playerItem: 0,
    itemCounter: 0,
    countdown: 0,
    turnElapsed: 0,
    ...NO_ITEM,
    result: null,
    category: null,
    teams: s.teams.map(t => ({ ...t, score: 0, timeSec: 0, correct: 0, nextMember: 0, rounds: [] })),
  });

/** "Empezar ya" / "ya tengo el celular": salta la cuenta regresiva. */
export const skipWait = (cfg: GameConfig, s: HostState): HostState => {
  if (s.phase === 'prep' || s.phase === 'switch') return startItem(cfg, s);
  if (s.phase === 'feedback') return afterItem(cfg, s);
  return s;
};

/** Se llama cada segundo. */
export const tick = (cfg: GameConfig, s: HostState): HostState => {
  switch (s.phase) {
    case 'prep':
    case 'switch':
      return s.countdown <= 1 ? startItem(cfg, s) : { ...s, countdown: s.countdown - 1 };
    case 'feedback':
      return s.countdown <= 1 ? afterItem(cfg, s) : { ...s, countdown: s.countdown - 1 };
    case 'turn': {
      let n: HostState = { ...s, countdown: s.countdown - 1 };
      if (cfg.timed) {
        n = mapTeam({ ...n, turnElapsed: n.turnElapsed + 1 }, n.activeTeam, t => addRound({ ...t, timeSec: t.timeSec + 1 }, n.round, { time: 1 }));
      }
      return n.countdown <= 0 ? resolveItem(cfg, n, 'timeout') : n;
    }
    default:
      return s;
  }
};

/** Acciones que llegan desde los celulares. */
export const applyAction = (cfg: GameConfig, s: HostState, a: ActionPayload): HostState => {
  if (!a || a.seq !== s.seq) return s; // acción vieja o repetida
  switch (a.type) {
    case 'answer':
      if (cfg.game === 'preguntas' && a.teamId === s.activeTeam && typeof a.option === 'number' && a.option >= 0 && a.option <= 3) {
        return resolveItem(cfg, s, 'answer', a.option);
      }
      return s;
    case 'guess':
      if (cfg.game === 'precio' && a.teamId === s.activeTeam && typeof a.guess === 'number' && Number.isFinite(a.guess) && a.guess >= 0) {
        return resolveItem(cfg, s, 'guess', null, Math.min(a.guess, 10_000_000));
      }
      return s;
    case 'correct':
      if (cfg.usesValidator && a.teamId === s.validatorTeam) return resolveItem(cfg, s, 'correct');
      return s;
    case 'pass':
      if (cfg.usesValidator && a.teamId === s.activeTeam) return resolveItem(cfg, s, 'pass');
      return s;
    case 'ready':
      if (a.teamId === s.activeTeam && (s.phase === 'prep' || s.phase === 'switch')) return skipWait(cfg, s);
      return s;
    default:
      return s;
  }
};
