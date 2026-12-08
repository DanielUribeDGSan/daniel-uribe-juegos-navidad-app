import { useMemo, useState } from 'react';
import { QUESTION_CATEGORIES, Question } from '../../data/questions';
import { GameConfig, backToLobby, nextRound, resolveItem, shuffle, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, PrepScreen, RoundEndScreen, ScoreboardFn, SwitchScreen, TeamLobby, TurnHeader, useReportScoreboard,
} from '../../teamgame/HostScreens';
import { FaHourglassHalf } from 'react-icons/fa';
import { BsTriangleFill, BsDiamondFill, BsCircleFill, BsSquareFill } from 'react-icons/bs';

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

const COLORS = [
  { bg: 'bg-red-500', border: 'border-red-700', Icon: BsTriangleFill, text: 'text-white' },
  { bg: 'bg-blue-500', border: 'border-blue-700', Icon: BsDiamondFill, text: 'text-white' },
  { bg: 'bg-yellow-500', border: 'border-yellow-700', Icon: BsCircleFill, text: 'text-black' },
  { bg: 'bg-green-500', border: 'border-green-700', Icon: BsSquareFill, text: 'text-white' },
];

export default function PreguntasDashboard({ onScoreboard }: { onScoreboard?: ScoreboardFn }) {
  const { state: s, update, newSession } = useTeamHost(CFG);
  const [category, setCategory] = useState<string>(s.category ?? CATEGORIES[0]);
  useReportScoreboard(s, onScoreboard);

  const content = useMemo(() => {
    switch (s.phase) {
      case 'lobby':
        return (
          <TeamLobby
            cfg={CFG}
            s={s}
            title="Voodoo Trivia por equipos"
            accent="text-orange-400"
            itemsLabel="Preguntas por turno"
            onNewSession={newSession}
            onStart={settings => update(cur => startGame(CFG, cur, { ...settings, category }))}
            extraSettings={
              <div className="flex flex-col items-center bg-black/30 rounded-xl px-4 py-2 border border-white/10">
                <span className="text-[11px] uppercase font-bold text-gray-400 tracking-wider">Categoría</span>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="mt-1 bg-[#111219] text-white font-black text-lg rounded-lg px-3 py-1 border border-white/20"
                >
                  {[...CATEGORIES, MIX].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            }
          />
        );
      case 'prep':
        return <PrepScreen s={s} onSkip={() => update(cur => skipWait(CFG, cur))} />;
      case 'switch':
        return <SwitchScreen s={s} onSkip={() => update(cur => skipWait(CFG, cur))} />;
      case 'round_end':
        return <RoundEndScreen s={s} onNext={() => update(cur => nextRound(CFG, cur))} />;
      case 'finished':
        return <FinishedScreen s={s} onAgain={() => update(backToLobby)} onNewSession={newSession} />;
      case 'turn':
      case 'feedback': {
        const q = s.question;
        const r = s.phase === 'feedback' ? s.result : null;
        return (
          <div className="w-full h-full flex flex-col p-6">
            <TurnHeader
              s={s}
              onExit={() => update(backToLobby)}
              right={
                s.phase === 'turn' ? (
                  <>
                    <span className={`text-4xl font-black ${s.countdown <= 5 ? 'text-red-500 animate-pulse' : 'text-white'} flex items-center gap-2`}><FaHourglassHalf className="text-3xl" /> {s.countdown}s</span>
                    <button onClick={() => update(cur => resolveItem(CFG, cur, 'skip'))} className="bg-white/10 text-gray-200 font-bold px-4 py-2 rounded-xl hover:bg-white/20">
                      Saltar
                    </button>
                  </>
                ) : null
              }
            />
            <div className="bg-[#20222f] p-8 rounded-2xl border border-white/10 shadow-xl mb-6 flex-1 flex flex-col items-center justify-center text-center">
              <h3 className="text-4xl font-black text-white leading-snug">{q?.text}</h3>
              {r && (
                <p className={`mt-6 text-4xl font-black uppercase ${r.correct ? 'text-green-400' : 'text-red-400'}`}>
                  {r.correct ? `¡Correcto! +${r.points}` : r.kind === 'timeout' ? '¡Se acabó el tiempo!' : r.kind === 'skip' ? 'Pregunta saltada' : 'Incorrecto'}
                </p>
              )}
              {!r && <p className="mt-4 text-gray-400 font-bold">Contesten desde el celular del equipo</p>}
            </div>
            <div className="grid grid-cols-2 gap-4 h-44">
              {q?.options.map((opt, idx) => {
                const dim = r && idx !== r.correctIdx;
                const chosenWrong = r && idx === r.chosen && !r.correct;
                return (
                  <div
                    key={idx}
                    className={`${COLORS[idx].bg} ${COLORS[idx].border} border-b-8 rounded-xl flex items-center p-5 shadow-lg relative overflow-hidden transition-all ${dim ? 'opacity-30' : ''} ${chosenWrong ? 'ring-8 ring-red-600 opacity-60' : ''} ${r && idx === r.correctIdx ? 'ring-8 ring-white scale-105' : ''}`}
                  >
                    {(() => { const Icon = COLORS[idx].Icon; return <Icon className={`text-4xl mr-4 shrink-0 drop-shadow-md ${COLORS[idx].text}`} />; })()}
                    <span className={`text-3xl font-black ${COLORS[idx].text} drop-shadow-md`}>{opt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }
    }
  }, [s, update, newSession, category]);

  return (
    <div className="w-full h-full flex flex-col">
      {content}
    </div>
  );
}
