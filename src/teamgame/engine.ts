// Motor de turnos por equipos. Funciones puras: reciben un estado y regresan el siguiente.
import {
  ActionPayload, GameKind, JoinPayload, MAX_TEAMS, PublicState, ResultKind, ResultView, TeamState,
  validatorFor,
} from './protocol';

/** Estado completo del host: lo público + datos que no se mandan a los celulares. */
export interface HostState extends PublicState {
  pool: number[];          // orden de preguntas/palabras
  answerIdx: number | null; // respuesta correcta de la pregunta actual
}

export interface GameConfig {
  game: GameKind;
  prepTime: number;      // segundos de "prepárense" antes de cada turno de equipo
  itemTime: number;      // segundos por pregunta / palabra
  feedbackTime: number;  // segundos mostrando si acertó (0 = sin pantalla)
  switchTime: number;    // segundos para pasar el celular
  usesValidator: boolean;
  timed: boolean;        // cuenta el tiempo del turno (mímica/dibujo)
  passPenalty: number;   // segundos extra al pasar / agotar tiempo
  defaultItems: number;
  buildPool: (s: HostState) => number[];
  applyItem: (s: HostState, poolIdx: number) => Pick<HostState, 'question' | 'word' | 'answerIdx'>;
}

export interface GameSettings {
  numTeams: number;
  totalRounds: number;
  itemsPerTurn: number;
  category: string | null;
}

export const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const randomSessionId = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
};

const emptyTeam = (id: number): TeamState => ({
  id, name: `Equipo ${id}`, members: [], joined: false, connected: false,
  nextMember: 0, score: 0, timeSec: 0, correct: 0,
});

export const initialState = (cfg: GameConfig, sessionId: string): HostState => ({
  game: cfg.game,
  sessionId,
  seq: 1,
  phase: 'lobby',
  numTeams: 3,
  totalRounds: 1,
  itemsPerTurn: cfg.defaultItems,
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
  result: null,
  category: null,
  pool: [],
  answerIdx: null,
});

export const toPublic = (s: HostState): PublicState => {
  const pub: Partial<HostState> = { ...s };
  delete pub.pool;
  delete pub.answerIdx;
  return pub as PublicState;
};

const bump = (s: HostState): HostState => ({ ...s, seq: s.seq + 1 });

const mapTeam = (s: HostState, id: number, fn: (t: TeamState) => TeamState): HostState => ({
  ...s,
  teams: s.teams.map(t => (t.id === id ? fn(t) : t)),
});

export const joinTeam = (s: HostState, p: JoinPayload): HostState => {
  if (!(p.teamId >= 1 && p.teamId <= MAX_TEAMS)) return s;
  const members = (p.members || []).map(m => String(m).trim()).filter(Boolean).slice(0, 8);
  const name = String(p.name || '').trim().slice(0, 24) || `Equipo ${p.teamId}`;
  const cur = s.teams.find(t => t.id === p.teamId)!;
  if (cur.joined && cur.name === name && cur.members.join('|') === members.join('|')) return s;
  return mapTeam(s, p.teamId, t => ({ ...t, name, members, joined: true }));
};

const goPrep = (cfg: GameConfig, s: HostState, team: number): HostState =>
  bump({
    ...s,
    phase: 'prep',
    activeTeam: team,
    validatorTeam: cfg.usesValidator ? validatorFor(team, s.numTeams) : 0,
    itemInTurn: 0,
    turnElapsed: 0,
    countdown: cfg.prepTime,
    question: null,
    word: null,
    answerIdx: null,
    result: null,
  });

const startItem = (cfg: GameConfig, s: HostState): HostState => {
  const poolIdx = s.pool.length ? s.pool[s.itemCounter % s.pool.length] : 0;
  return bump({ ...s, phase: 'turn', countdown: cfg.itemTime, result: null, ...cfg.applyItem(s, poolIdx) });
};

const endTurn = (cfg: GameConfig, s: HostState): HostState => {
  const next = s.activeTeam + 1;
  if (next <= s.numTeams) return goPrep(cfg, s, next);
  const base = { ...s, activeTeam: 0, validatorTeam: 0, question: null, word: null, answerIdx: null, countdown: 0 };
  return bump({ ...base, phase: s.round < s.totalRounds ? 'round_end' : 'finished' });
};

const afterItem = (cfg: GameConfig, s: HostState): HostState => {
  if (s.itemInTurn >= s.itemsPerTurn) return endTurn(cfg, s);
  return bump({ ...s, phase: 'switch', countdown: cfg.switchTime, question: null, word: null, answerIdx: null });
};

/** Cierra la pregunta/palabra actual con un resultado. */
export const resolveItem = (cfg: GameConfig, s: HostState, kind: ResultKind, chosen: number | null = null): HostState => {
  if (s.phase !== 'turn') return s;
  let correct = false;
  let points = 0;
  let penalty = 0;
  let reveal = s.word ?? '';

  if (cfg.game === 'preguntas') {
    correct = kind === 'answer' && chosen !== null && chosen === s.answerIdx;
    points = correct ? 1000 + s.countdown * 10 : 0;
    reveal = s.question && s.answerIdx !== null ? s.question.options[s.answerIdx] : '';
  } else {
    correct = kind === 'correct';
    penalty = kind === 'pass' || kind === 'timeout' ? cfg.passPenalty : 0;
  }

  const result: ResultView = {
    kind, correct, chosen,
    correctIdx: cfg.game === 'preguntas' ? s.answerIdx : null,
    points, penalty, reveal,
  };

  let n = mapTeam(s, s.activeTeam, t => ({
    ...t,
    score: t.score + points,
    timeSec: t.timeSec + penalty,
    correct: t.correct + (correct ? 1 : 0),
    nextMember: t.nextMember + 1,
  }));
  n = {
    ...n,
    result,
    turnElapsed: n.turnElapsed + penalty,
    itemCounter: n.itemCounter + 1,
    itemInTurn: n.itemInTurn + 1,
  };

  if (cfg.feedbackTime > 0) {
    // Se deja la pregunta visible para mostrar la respuesta correcta.
    return bump({ ...n, phase: 'feedback', countdown: cfg.feedbackTime });
  }
  return afterItem(cfg, n);
};

export const startGame = (cfg: GameConfig, s: HostState, settings: GameSettings): HostState => {
  let n: HostState = {
    ...s,
    ...settings,
    round: 1,
    itemCounter: 0,
    result: null,
    teams: s.teams.map(t => ({ ...t, score: 0, timeSec: 0, correct: 0, nextMember: 0 })),
  };
  n = { ...n, pool: cfg.buildPool(n) };
  return goPrep(cfg, n, 1);
};

export const nextRound = (cfg: GameConfig, s: HostState): HostState => {
  if (s.phase !== 'round_end') return s;
  return goPrep(cfg, { ...s, round: s.round + 1 }, 1);
};

export const backToLobby = (s: HostState): HostState =>
  bump({
    ...s,
    phase: 'lobby',
    round: 1,
    activeTeam: 0,
    validatorTeam: 0,
    itemInTurn: 0,
    itemCounter: 0,
    countdown: 0,
    turnElapsed: 0,
    question: null,
    word: null,
    answerIdx: null,
    result: null,
    teams: s.teams.map(t => ({ ...t, score: 0, timeSec: 0, correct: 0, nextMember: 0 })),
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
        n = mapTeam({ ...n, turnElapsed: n.turnElapsed + 1 }, n.activeTeam, t => ({ ...t, timeSec: t.timeSec + 1 }));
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
    case 'correct':
      if (cfg.usesValidator && a.teamId === s.validatorTeam) return resolveItem(cfg, s, 'correct');
      return s;
    case 'pass':
      if (cfg.game !== 'preguntas' && a.teamId === s.activeTeam) return resolveItem(cfg, s, 'pass');
      return s;
    case 'ready':
      if (a.teamId === s.activeTeam && (s.phase === 'prep' || s.phase === 'switch')) return skipWait(cfg, s);
      return s;
    default:
      return s;
  }
};
