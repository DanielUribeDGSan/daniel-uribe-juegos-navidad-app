import { useState } from 'react';
import { FaForward } from 'react-icons/fa';
import { BsTriangleFill, BsDiamondFill, BsCircleFill, BsSquareFill } from 'react-icons/bs';
import { QUESTION_CATEGORIES, Question } from '../../data/questions';
import { GameConfig, backToLobby, nextRound, resolveItem, shuffle, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, PrepScreen, Ring, RoundEndScreen, StatusFn, SwitchScreen, TeamLobby, TurnHeader, TurnProgress, useReportStatus,
} from '../../teamgame/HostScreens';

const CATEGORIES = Object.keys(QUESTION_CATEGORIES);
const ALL: { cat: string; q: Question }[] = CATEGORIES.flatMap(cat => QUESTION_CATEGORIES[cat].map(q => ({ cat, q })));
const MIX = 'Mezcla';

export const stripLetter = (opt: string) => opt.replace(/^[A-D]\)\s*/, '');

const CFG: GameConfig = {
  game: 'preguntas',
  prepTime: 10,
  itemTime: 30,
  feedbackTime: 4,
  switchTime: 10,
  usesValidator: false,
  timed: false,
  passPenalty: 0,
  defaultItems: 4,
  buildPool: s => {
    const idx = ALL.map((_, i) => i);
    if (!s.category || s.category === MIX) return shuffle(idx);
    // Primero la categoría elegida; si se acaban, siguen las demás.
    const chosen = shuffle(idx.filter(i => ALL[i].cat === s.category));
    const rest = shuffle(idx.filter(i => ALL[i].cat !== s.category));
    return [...chosen, ...rest];
  },
  applyItem: (_s, poolIdx) => {
    const { q } = ALL[poolIdx] ?? ALL[0];
    return { question: { text: q.question, options: q.options.map(stripLetter) }, word: null, answerIdx: q.answerIndex };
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
  const [category, setCategory] = useState<string>(s.category ?? CATEGORIES[0]);
  useReportStatus(s, onStatus);

  switch (s.phase) {
    case 'lobby':
      return (
        <TeamLobby
          cfg={CFG} s={s} itemsLabel="Preguntas por turno" onNewSession={newSession}
          onStart={settings => update(cur => startGame(CFG, cur, { ...settings, category }))}
          extraSettings={
            <div className="flex flex-wrap gap-2">
              {[...CATEGORIES, MIX].map(c => (
                <button key={c} onClick={() => setCategory(c)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${category === c ? 'bg-accent text-white' : 'bg-surface-high text-muted hover:text-on-surface'}`}>
                  {c}
                </button>
              ))}
            </div>
          }
        />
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
  const r = s.phase === 'feedback' ? s.result : null;
  return (
    <div className="flex-1 flex flex-col gap-5 min-h-0">
      <TurnHeader
        s={s}
        onExit={() => update(backToLobby)}
        right={s.phase === 'turn' && (
          <button onClick={() => update(cur => resolveItem(CFG, cur, 'skip'))} className="btn btn-ghost !py-2 !px-4 text-sm"><FaForward /> Saltar</button>
        )}
      />
      <TurnProgress s={s} />

      <div className="flex-1 flex items-center gap-8 bg-surface-high rounded-xl p-8 min-h-0">
        <div className="flex-1 flex flex-col gap-4">
          <span className="text-sm font-semibold text-accent-soft">{s.category === MIX ? 'Pregunta' : s.category}</span>
          <h3 className="font-display font-bold text-4xl leading-tight">{q?.text}</h3>
          {r ? (
            <span className={`self-start px-4 py-1.5 rounded-full font-display font-semibold text-xl ${r.correct ? 'bg-ok/15 text-ok' : 'bg-bad/15 text-bad'}`}>
              {r.correct ? `¡Correcto! +${r.points}` : r.kind === 'timeout' ? 'Se acabó el tiempo' : r.kind === 'skip' ? 'Pregunta saltada' : 'Incorrecto'}
            </span>
          ) : (
            <p className="text-muted font-semibold">Contesten desde el celular del equipo</p>
          )}
        </div>
        {s.phase === 'turn' && <Ring value={s.countdown} max={CFG.itemTime} size={150} stroke={s.countdown <= 5 ? '#FF7A6B' : '#F6C453'} />}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {q?.options.map((opt, idx) => {
          const { bg, Icon } = OPTIONS[idx];
          const isRight = r && idx === r.correctIdx;
          const isWrongPick = r && idx === r.chosen && !r.correct;
          return (
            <div key={idx} className={`tile ${bg} flex items-center gap-4 p-5 min-h-24 transition-all duration-300 ${r && !isRight ? 'opacity-30' : ''} ${isRight ? 'ring-4 ring-white scale-[1.02]' : ''} ${isWrongPick ? 'ring-4 ring-bad' : ''}`}>
              <span className="w-12 h-12 rounded-full bg-white text-bg flex items-center justify-center shrink-0"><Icon /></span>
              <span className="font-display font-semibold text-2xl text-white">{opt}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
