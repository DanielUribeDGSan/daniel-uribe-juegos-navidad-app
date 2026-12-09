// La Encuesta: reglas (funciones puras). Juego de tablero de encuestas para 2 equipos.
//
// Cada tablero tiene 7 respuestas tapadas ("le preguntamos a 100 personas...").
//  1. Botón: un integrante de cada equipo pasa al frente; el primero que toca el botón en su celular
//     se queda con el tablero.
//  2. Ese equipo escribe respuestas en su celular, un integrante a la vez (30 s cada uno). Cada respuesta
//     que no está en el tablero es una tacha. Si destapan todas, se llevan los puntos.
//  3. Con 3 tachas el otro equipo tiene UNA oportunidad de robar: si atina se lleva todos los puntos
//     acumulados; si no, se los lleva el equipo que ganó el botón.
// Cada ronda tiene `boardsPerRound` tableros (5 por defecto): gana la ronda quien ganó más tableros
// (empate → más puntos) y ese equipo sortea su premio. La ronda 2 vale doble (la 3, triple).
import { BOARDS, BoardDef } from '../data/encuesta_boards';
import {
  ActionPayload, addRound, FeudAnswerView, FeudLast, FeudStage, FeudVerdict, FeudView, MAX_TEAMS, PublicState, memberName,
} from './protocol';
import { emptyTeam, mapTeam, migrateTeams, shuffle } from './engine';
import type { HostLogic } from './useTeamHost';

export const ENCUESTA = {
  introTime: 6,       // "tablero 1: puntos sencillos"
  answerTime: 30,     // segundos para escribir la respuesta
  stealTime: 30,      // segundos para ponerse de acuerdo y robar
  switchTime: 5,      // segundos para pasar el celular
  revealTime: 14,     // segundos mostrando el tablero completo
  boardsPerRound: 5,
  strikes: 3,
  multipliers: [1, 2, 3],
};

export const multiplierLabel = (m: number) => (m >= 3 ? 'Puntos triples' : m === 2 ? 'Puntos dobles' : 'Puntos sencillos');

export interface EncuestaState extends PublicState {
  boards: BoardDef[];   // tableros de la partida (con respuestas: no se manda a los celulares)
  boardIdx: number;     // tablero actual dentro de `boards`
  answerTime: number;
}

export interface EncuestaSettings {
  totalRounds: number;
  boardsPerRound: number;
  boards?: BoardDef[];  // tableros hechos por la IA (si faltan se completan con el banco)
}

const bump = (s: EncuestaState): EncuestaState => ({ ...s, seq: s.seq + 1 });
const other = (team: number) => (team === 1 ? 2 : 1);
const ANSWER_STAGES: FeudStage[] = ['play', 'steal'];

export const currentBoard = (s: EncuestaState): BoardDef | undefined => s.boards[s.boardIdx];

export const initialEncuesta = (sessionId: string): EncuestaState => ({
  game: 'encuesta',
  sessionId,
  seq: 1,
  phase: 'lobby',
  numTeams: 2,
  totalRounds: 2,
  itemsPerTurn: ENCUESTA.boardsPerRound,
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
  feud: null,
  boards: [],
  boardIdx: 0,
  answerTime: ENCUESTA.answerTime,
});

/** Feud con los cambios `patch` (el feud siempre existe mientras hay tablero). */
const withFeud = (s: EncuestaState, patch: Partial<FeudView>): EncuestaState => ({ ...s, feud: { ...s.feud!, ...patch } });

const teamOf = (s: EncuestaState, id: number) => s.teams.find(t => t.id === id);

/** El siguiente integrante del equipo pasa a ser el que juega. */
const rotate = (s: EncuestaState, team: number): EncuestaState => mapTeam(s, team, t => ({ ...t, nextMember: t.nextMember + 1 }));

const openBoard = (s: EncuestaState, idx: number): EncuestaState => {
  const board = s.boards[idx];
  const perRound = s.itemsPerTurn;
  const round = Math.floor(idx / perRound) + 1;
  const multiplier = ENCUESTA.multipliers[Math.min(round, ENCUESTA.multipliers.length) - 1];
  return bump({
    ...s,
    phase: 'prep',
    boardIdx: idx,
    round,
    itemInTurn: (idx % perRound) + 1,
    itemCounter: idx + 1,
    countdown: ENCUESTA.introTime,
    activeTeam: 0,
    category: multiplierLabel(multiplier),
    feud: {
      board: (idx % perRound) + 1,
      boardsPerRound: perRound,
      multiplier,
      question: board.q,
      answers: board.a.map((): FeudAnswerView => ({ text: null, points: null, team: 0 })),
      stage: 'buzz',
      answerTime: s.answerTime,
      pot: 0,
      strikes: 0,
      control: 0,
      turnTeam: 0,
      speaker: '',
      reps: { 1: memberName(teamOf(s, 1)), 2: memberName(teamOf(s, 2)) },
      buzzTeam: 0,
      judging: false,
      last: null,
      winner: 0,
      won: 0,
    },
  });
};

export const startEncuesta = (s: EncuestaState, st: EncuestaSettings): EncuestaState => {
  const total = Math.max(1, st.totalRounds) * Math.max(1, st.boardsPerRound);
  const fromAI = (st.boards || []).filter(b => b.a.length >= 5);
  const usedQ = new Set(fromAI.map(b => b.q));
  const bank = shuffle(BOARDS.filter(b => !usedQ.has(b.q)));
  const boards = [...fromAI, ...bank].slice(0, total);
  const n: EncuestaState = {
    ...s,
    numTeams: 2,
    totalRounds: Math.ceil(boards.length / st.boardsPerRound),
    itemsPerTurn: st.boardsPerRound,
    answerTime: ENCUESTA.answerTime,
    boards,
    teams: s.teams.map(t => ({ ...t, score: 0, timeSec: 0, correct: 0, nextMember: 0, cash: 0, rounds: [] })),
  };
  return openBoard(n, 0);
};

/** Termina la presentación del tablero: aparece el botón. */
export const showBuzzer = (s: EncuestaState): EncuestaState =>
  s.phase === 'prep' && s.feud ? bump({ ...s, phase: 'turn', countdown: 0 }) : s;

/** Alguien tocó el botón: ese equipo se queda con el tablero y empieza a contestar. */
export const buzz = (s: EncuestaState, team: number): EncuestaState => {
  const f = s.feud;
  if (s.phase !== 'turn' || !f || f.stage !== 'buzz' || (team !== 1 && team !== 2)) return s;
  return bump(withFeud({ ...s, activeTeam: team, countdown: s.answerTime }, {
    stage: 'play', buzzTeam: team, control: team, turnTeam: team, strikes: 0, speaker: f.reps[team], last: null,
  }));
};

/** ¿Este equipo puede contestar ahora? */
export const canAnswer = (s: EncuestaState, team: number) => {
  const f = s.feud;
  return s.phase === 'turn' && !!f && ANSWER_STAGES.includes(f.stage) && f.turnTeam === team && !f.judging;
};

/** Llegó una respuesta: la IA la está revisando (se pausa el reloj). */
export const startJudging = (s: EncuestaState): EncuestaState => bump(withFeud(s, { judging: true }));

/** Se acaba el tablero: el equipo `team` se lleva los puntos (y el tablero) y se destapa lo que faltó. */
const award = (s: EncuestaState, team: number): EncuestaState => {
  const f = s.feud!;
  const won = f.pot * f.multiplier;
  const board = currentBoard(s)!;
  let n = team ? mapTeam(s, team, t => addRound({ ...t, score: t.score + won, correct: t.correct + 1 }, s.round, { points: won, correct: 1 })) : s;
  // En el siguiente tablero pasan al frente otros integrantes
  n = rotate(rotate(n, 1), 2);
  return withFeud({ ...n, phase: 'feedback', activeTeam: 0, countdown: ENCUESTA.revealTime }, {
    stage: 'reveal',
    winner: team,
    won,
    turnTeam: 0,
    speaker: '',
    judging: false,
    answers: f.answers.map((a, i) => (a.text !== null ? a : { text: board.a[i][0], points: board.a[i][1], team: 0 })),
  });
};

/** Cambio de jugador (5 s para pasar el celular). */
const toSwitch = (s: EncuestaState): EncuestaState => {
  const f = s.feud!;
  const n = rotate(s, f.control);
  return withFeud({ ...n, phase: 'switch', countdown: ENCUESTA.switchTime }, { speaker: memberName(teamOf(n, f.control)) });
};

/** Termina el cambio de jugador: contesta el siguiente. */
export const backToPlay = (s: EncuestaState): EncuestaState =>
  s.phase === 'switch' && s.feud ? bump({ ...s, phase: 'turn', countdown: s.answerTime }) : s;

/**
 * Resultado de una respuesta. `idx` es la respuesta del tablero (-1 = no está).
 * `force` sirve para 'timeout' (se acabó el tiempo, cuenta como tacha) o 'retry' (falló la revisión: que la vuelvan a mandar, sin tacha).
 */
export const resolveAnswer = (
  s: EncuestaState, team: number, idx: number, heard: string, reason: string, force?: 'timeout' | 'retry',
): EncuestaState => {
  const f = s.feud;
  if (s.phase !== 'turn' || !f || !ANSWER_STAGES.includes(f.stage) || f.turnTeam !== team) return s;
  const board = currentBoard(s);
  if (!board) return s;

  const valid = idx >= 0 && idx < f.answers.length;
  const verdict: FeudVerdict = force ?? (valid ? (f.answers[idx].text === null ? 'correct' : 'repeat') : 'wrong');
  const last: FeudLast = { key: s.seq + 1, team, speaker: f.speaker, heard, idx: valid ? idx : -1, verdict, reason };

  if (verdict === 'retry') return bump(withFeud({ ...s, countdown: s.answerTime }, { judging: false, last }));

  let n: EncuestaState = withFeud(s, { judging: false, last });
  const correct = verdict === 'correct';
  if (correct) {
    const [text, points] = board.a[idx];
    const answers = f.answers.map((a, i) => (i === idx ? { text, points, team } : a));
    n = withFeud(n, { answers, pot: f.pot + points });
  }
  const allRevealed = n.feud!.answers.every(a => a.text !== null);

  if (f.stage === 'steal') return bump(award(n, correct ? team : f.control));

  // Jugando: el equipo del botón sigue contestando hasta 3 tachas
  if (correct) return bump(allRevealed ? award(n, f.control) : toSwitch(n));
  const strikes = f.strikes + 1;
  n = withFeud(n, { strikes });
  if (strikes >= ENCUESTA.strikes) {
    const thief = other(f.control);
    return bump(withFeud({ ...n, activeTeam: thief, countdown: ENCUESTA.stealTime }, {
      stage: 'steal', turnTeam: thief, speaker: teamOf(n, thief)?.name ?? `Equipo ${thief}`,
    }));
  }
  return bump(toSwitch(n));
};

/** Siguiente tablero, fin de ronda o fin del juego. */
export const nextBoard = (s: EncuestaState): EncuestaState => {
  if (s.phase !== 'feedback') return s;
  const next = s.boardIdx + 1;
  if (next >= s.boards.length) return bump({ ...s, phase: 'finished', countdown: 0 });
  if (next % s.itemsPerTurn === 0) return bump({ ...s, phase: 'round_end', countdown: 0 });
  return openBoard(s, next);
};

export const nextRoundEncuesta = (s: EncuestaState): EncuestaState =>
  s.phase === 'round_end' ? openBoard(s, s.boardIdx + 1) : s;

export const backToLobbyEncuesta = (s: EncuestaState): EncuestaState =>
  bump({
    ...s,
    phase: 'lobby',
    round: 1,
    countdown: 0,
    activeTeam: 0,
    feud: null,
    category: null,
    boards: [],
    boardIdx: 0,
    teams: s.teams.map(t => ({ ...t, score: 0, correct: 0, nextMember: 0, rounds: [] })),
  });

/* ---------- Atajos del conductor (por si la IA se equivoca o un celular falla) ---------- */

/** El conductor destapa una respuesta como si la hubiera dicho el equipo en turno. */
export const hostReveal = (s: EncuestaState, idx: number): EncuestaState => {
  const f = s.feud;
  if (!f || s.phase !== 'turn' || !ANSWER_STAGES.includes(f.stage)) return s;
  return resolveAnswer({ ...s, feud: { ...f, judging: false } }, f.turnTeam, idx, f.answers[idx]?.text ?? currentBoard(s)?.a[idx]?.[0] ?? '', 'La marcó el conductor');
};

/** El conductor pone tacha al equipo en turno. */
export const hostStrike = (s: EncuestaState): EncuestaState => {
  const f = s.feud;
  if (!f || s.phase !== 'turn' || !ANSWER_STAGES.includes(f.stage)) return s;
  return resolveAnswer({ ...s, feud: { ...f, judging: false } }, f.turnTeam, -1, '', 'Tacha del conductor');
};

/** Si la revisión se quedó atorada, que vuelvan a mandar la respuesta (sin tacha). */
export const unstickJudging = (s: EncuestaState): EncuestaState => {
  const f = s.feud;
  if (!f?.judging) return s;
  return resolveAnswer({ ...s, feud: { ...f, judging: false } }, f.turnTeam, -1, '', 'No se pudo revisar, vuelvan a mandarla', 'retry');
};

/* ---------- Reloj y acciones de los celulares ---------- */

const tickEncuesta = (s: EncuestaState): EncuestaState => {
  const f = s.feud;
  switch (s.phase) {
    case 'prep':
      return s.countdown <= 1 ? showBuzzer(s) : { ...s, countdown: s.countdown - 1 };
    case 'turn': {
      if (!f || f.judging || f.stage === 'buzz') return s;
      if (s.countdown > 1) return { ...s, countdown: s.countdown - 1 };
      return resolveAnswer({ ...s, countdown: 0 }, f.turnTeam, -1, '', 'Se acabó el tiempo', 'timeout');
    }
    case 'switch':
      return s.countdown <= 1 ? backToPlay(s) : { ...s, countdown: s.countdown - 1 };
    case 'feedback':
      return s.countdown <= 1 ? nextBoard(s) : { ...s, countdown: s.countdown - 1 };
    default:
      return s;
  }
};

const applyEncuesta = (s: EncuestaState, a: ActionPayload): EncuestaState => {
  if (!a) return s;
  const f = s.feud;
  switch (a.type) {
    case 'buzz':
      // El botón no revisa `seq`: gana el primero que llega mientras el botón esté activo
      return buzz(s, a.teamId);
    case 'ready':
      return a.seq === s.seq && s.phase === 'switch' && f?.control === a.teamId ? backToPlay(s) : s;
    default:
      return s;
  }
};

export const ENCUESTA_LOGIC: HostLogic<EncuestaState> = {
  game: 'encuesta',
  initial: initialEncuesta,
  migrate: saved => {
    const n = { ...initialEncuesta(saved.sessionId), ...saved, teams: migrateTeams(saved.teams) };
    // Partidas guardadas con las reglas anteriores: se regresa al inicio
    if (n.feud && !(['buzz', 'play', 'steal', 'reveal'] as string[]).includes(n.feud.stage)) return backToLobbyEncuesta(n);
    // Si se cerró la app mientras la IA revisaba, que vuelvan a contestar
    return n.feud?.judging ? { ...n, feud: { ...n.feud, judging: false } } : n;
  },
  tick: tickEncuesta,
  apply: applyEncuesta,
  toPublic: ({ boards: _b, boardIdx: _i, answerTime: _t, ...pub }) => pub,
};
