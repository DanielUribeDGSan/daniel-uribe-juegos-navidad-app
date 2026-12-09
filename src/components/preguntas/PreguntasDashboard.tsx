import { FaForward } from 'react-icons/fa';
import { BsTriangleFill, BsDiamondFill, BsCircleFill, BsSquareFill } from 'react-icons/bs';
import { PREGUNTAS_CATEGORIES, Question } from '../../data/questions';
import { GameConfig, backToLobby, nextRound, resolveItem, shuffle, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, PrepScreen, Ring, RoundEndScreen, StatusFn, SwitchScreen, TeamLobby, TurnHeader, TurnProgress, useReportStatus, LiveRound, TeamBadge,
} from '../../teamgame/HostScreens';

const CATEGORIES = Object.keys(PREGUNTAS_CATEGORIES);
const ALL: { cat: string; q: Question }[] = CATEGORIES.flatMap(cat => PREGUNTAS_CATEGORIES[cat].map(q => ({ cat, q })));

export const stripLetter = (opt: string) => opt.replace(/^[A-D]\)\s*/, '');

export const CFG: GameConfig = {
  game: 'preguntas',
  prepTime: 10,
  itemTime: 30,
  feedbackTime: 5,
  switchTime: 5,
  usesValidator: false,
  simultaneous: true,
  timed: false,
  passPenalty: 0,
  defaultPerPlayer: 5,
  defaultRounds: 4,
  categories: CATEGORIES,
  itemCount: ALL.length,
  categoryOf: i => ALL[i].cat,
  applyItem: i => {
    const { q } = ALL[i] ?? ALL[0];
    // Se revuelven las opciones para que la correcta no quede siempre en el mismo lugar.
    const order = shuffle(q.options.map((_, k) => k));
    return {
      question: { text: q.question, options: order.map(k => stripLetter(q.options[k])) },
      word: null, price: null, priceAnswer: null,
      answerIdx: order.indexOf(q.answerIndex),
    };
  },
};

// Mismos colores que las tarjetas de categoría
const OPTIONS = [
  { bg: 'bg-cat-red', Icon: BsTriangleFill },
  { bg: 'bg-cat-purple', Icon: BsDiamondFill },
  { bg: 'bg-cat-blue', Icon: BsCircleFill },
  { bg: 'bg-cat-amber', Icon: BsSquareFill },
];

export default function PreguntasDashboard({ onStatus }: { onStatus?: StatusFn }) {
  const { state: s, update, newSession } = useTeamHost(CFG);
  useReportStatus(s, onStatus);

  switch (s.phase) {
    case 'lobby':
      return (
        <TeamLobby cfg={CFG} s={s} itemsLabel="Preguntas por jugador" onNewSession={newSession}
          onStart={settings => update(cur => startGame(CFG, cur, settings))} />
      );
    case 'prep':
      return <PrepScreen s={s} prepTime={CFG.prepTime} onSkip={() => update(cur => skipWait(CFG, cur))} />;
    case 'switch':
      return <SwitchScreen s={s} switchTime={CFG.switchTime} onSkip={() => update(cur => skipWait(CFG, cur))} />;
    case 'round_end':
      return <RoundEndScreen s={s} onNext={() => update(cur => nextRound(CFG, cur))} />;
    case 'finished':
      return <FinishedScreen s={s} onAgain={() => update(backToLobby)} onNewSession={newSession} />;
  }

  // turn / feedback
  const q = s.question;
  const fb = s.phase === 'feedback' ? s.results ?? null : null;
  const correctIdx = fb ? Object.values(fb)[0]?.correctIdx ?? null : null;
  const teams = s.teams.slice(0, s.numTeams);
  return (
    <div className="flex-1 flex flex-col gap-5 min-h-0">
      <TurnHeader
        s={s}
        onExit={() => update(backToLobby)}
        right={s.phase === 'turn' && (
          <button onClick={() => update(cur => resolveItem(CFG, cur, 'skip'))} className="btn btn-ghost !py-2 !px-4 text-sm"><FaForward /> Cerrar pregunta</button>
        )}
      />
      <TurnProgress s={s} />
      <LiveRound s={s} />

      <div className="flex-1 flex items-center gap-8 bg-surface-high rounded-xl p-8 min-h-0">
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          <span className="text-sm font-semibold text-accent-soft">{s.category ?? 'Pregunta'}</span>
          <h3 className="font-display font-bold text-4xl leading-tight">{q?.text}</h3>
          {fb ? (
            <div className="flex flex-wrap gap-2">
              {teams.map(t => {
                const r = fb[t.id];
                return (
                  <span key={t.id} className={`flex items-center gap-2 px-3 py-1.5 rounded-full font-semibold ${r?.correct ? 'bg-ok/15 text-ok' : 'bg-bad/15 text-bad'}`}>
                    <TeamBadge s={s} teamId={t.id} />
                    {r?.correct ? '¡Correcto!' : r?.kind === 'timeout' ? 'No contestó' : 'Incorrecto'}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-muted font-semibold">Todos los equipos contestan desde su celular · ya contestaron {s.answered?.length ?? 0} de {s.numTeams}</p>
          )}
        </div>
        {s.phase === 'turn' && <Ring value={s.countdown} max={CFG.itemTime} size={150} stroke={s.countdown <= 5 ? '#FF7A6B' : '#F6C453'} />}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {q?.options.map((opt, idx) => {
          const { bg, Icon } = OPTIONS[idx];
          const isRight = fb && idx === correctIdx;
          const pickers = fb ? teams.filter(t => fb[t.id]?.chosen === idx) : [];
          return (
            <div key={idx} className={`tile ${bg} flex items-center gap-4 p-5 min-h-24 transition-all duration-300 ${fb && !isRight ? 'opacity-40' : ''} ${isRight ? 'ring-4 ring-white scale-[1.02]' : ''}`}>
              <span className="w-12 h-12 rounded-full bg-white text-bg flex items-center justify-center shrink-0"><Icon /></span>
              <span className="flex-1 font-display font-semibold text-2xl text-white">{opt}</span>
              {pickers.map(t => (
                <span key={t.id} className="bg-white/90 text-bg rounded-full px-2.5 py-1 text-xs font-bold truncate max-w-32">{t.name}</span>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
