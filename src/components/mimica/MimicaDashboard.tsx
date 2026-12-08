import { FaCheck, FaForward, FaStopwatch } from 'react-icons/fa';
import { MIMICA_WORDS } from '../../data/mimica_words';
import { GameConfig, backToLobby, nextRound, resolveItem, shuffle, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, PrepScreen, RoundEndScreen, ScoreboardFn, SwitchScreen, TeamBadge, TeamLobby, TurnHeader, useReportScoreboard,
} from '../../teamgame/HostScreens';
import { PublicState, formatTime } from '../../teamgame/protocol';

const WORDS = Array.from(new Set(MIMICA_WORDS));

const CFG: GameConfig = {
  game: 'mimica',
  prepTime: 10,
  itemTime: 60,
  feedbackTime: 0,
  switchTime: 5,
  usesValidator: true,
  timed: true,
  passPenalty: 30,
  defaultItems: 8,
  buildPool: () => shuffle(WORDS.map((_, i) => i)),
  applyItem: (_s, poolIdx) => ({ question: null, word: WORDS[poolIdx] ?? WORDS[0], answerIdx: null }),
};

/** Vista del turno compartida por Mímica y Dibujo. */
export function WordTurnStats({ s }: { s: PublicState }) {
  return (
    <div className="flex items-center gap-4">
      <div className={`text-5xl font-black flex items-center gap-3 ${s.countdown <= 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
        <FaStopwatch className="text-orange-400" /> {s.countdown}s
      </div>
      <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/20 flex flex-col items-end">
        <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Tiempo del turno</span>
        <span className="text-2xl font-black text-white">{formatTime(s.turnElapsed)}</span>
      </div>
    </div>
  );
}

export function HostWordButtons({ onCorrect, onPass }: { onCorrect: () => void; onPass: () => void }) {
  return (
    <div className="flex justify-center gap-4">
      <button onClick={onPass} className="bg-white/10 text-gray-200 hover:bg-white/20 font-bold px-6 py-3 rounded-xl flex items-center gap-2">
        <FaForward /> Pasar (+30s)
      </button>
      <button onClick={onCorrect} className="bg-green-600/30 border-2 border-green-500 text-green-300 hover:bg-green-600 hover:text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2">
        <FaCheck /> Correcto (manual)
      </button>
    </div>
  );
}

export default function MimicaDashboard({ onScoreboard }: { onScoreboard?: ScoreboardFn }) {
  const { state: s, update, newSession } = useTeamHost(CFG);
  useReportScoreboard(s, onScoreboard);

  let content;
  switch (s.phase) {
    case 'lobby':
      content = (
        <TeamLobby
          cfg={CFG} s={s} title="Mímica Salvaje" accent="text-orange-400" itemsLabel="Palabras por turno"
          onNewSession={newSession}
          onStart={settings => update(cur => startGame(CFG, cur, { ...settings, category: null }))}
        />
      );
      break;
    case 'prep':
      content = <PrepScreen s={s} onSkip={() => update(cur => skipWait(CFG, cur))} />;
      break;
    case 'switch':
      content = <SwitchScreen s={s} onSkip={() => update(cur => skipWait(CFG, cur))} />;
      break;
    case 'round_end':
      content = <RoundEndScreen s={s} onNext={() => update(cur => nextRound(CFG, cur))} />;
      break;
    case 'finished':
      content = <FinishedScreen s={s} onAgain={() => update(backToLobby)} onNewSession={newSession} />;
      break;
    default:
      content = (
        <div className="w-full h-full flex flex-col p-6">
          <TurnHeader s={s} onExit={() => update(backToLobby)} right={<WordTurnStats s={s} />} />
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-6">
            <h2 className="text-6xl font-black text-white uppercase">¡A actuar!</h2>
            <p className="text-2xl text-gray-300 font-bold max-w-3xl">
              La palabra está en el celular. Los demás de <TeamBadge s={s} teamId={s.activeTeam} /> griten sus respuestas.
            </p>
            <p className="text-2xl text-gray-300 font-bold">
              <TeamBadge s={s} teamId={s.validatorTeam} /> valida con su celular cuando lo adivinen.
            </p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-4">
            <div className="w-full bg-black rounded-full h-8 overflow-hidden border border-white/20 relative">
              <div className="bg-gradient-to-r from-orange-600 to-yellow-400 h-full transition-all duration-500" style={{ width: `${(s.itemInTurn / s.itemsPerTurn) * 100}%` }} />
              <div className="absolute inset-0 flex items-center justify-center text-sm font-black text-white">
                {s.itemInTurn} / {s.itemsPerTurn} palabras
              </div>
            </div>
          </div>
          <HostWordButtons
            onCorrect={() => update(cur => resolveItem(CFG, cur, 'correct'))}
            onPass={() => update(cur => resolveItem(CFG, cur, 'pass'))}
          />
        </div>
      );
  }

  return (
    <div className="w-full h-full flex flex-col">
      {content}
    </div>
  );
}
