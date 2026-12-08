import { FaCheck, FaForward } from 'react-icons/fa';
import { MIMICA_WORDS } from '../../data/mimica_words';
import { GameConfig, backToLobby, nextRound, resolveItem, shuffle, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, PrepScreen, Ring, RoundEndScreen, StatusFn, SwitchScreen, TeamBadge, TeamLobby, TurnHeader, TurnProgress, useReportStatus,
} from '../../teamgame/HostScreens';
import { PublicState, formatTime } from '../../teamgame/protocol';
import { MimicaArt } from '../GameArt';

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

/** Tiempo del turno (compartido por Mímica y Dibujo). */
export function TurnClock({ s }: { s: PublicState }) {
  return (
    <div className="bg-surface-high rounded-full px-4 py-2 flex items-center gap-2">
      <span className="text-xs text-muted font-semibold">Tiempo del turno</span>
      <span className="font-mono font-bold tabular-nums">{formatTime(s.turnElapsed)}</span>
    </div>
  );
}

export function HostWordButtons({ onCorrect, onPass }: { onCorrect: () => void; onPass: () => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <button onClick={onPass} className="btn btn-ghost"><FaForward /> Pasar (+30s)</button>
      <button onClick={onCorrect} className="btn btn-ok"><FaCheck /> Correcto (manual)</button>
    </div>
  );
}

export default function MimicaDashboard({ onStatus }: { onStatus?: StatusFn }) {
  const { state: s, update, newSession } = useTeamHost(CFG);
  useReportStatus(s, onStatus);

  switch (s.phase) {
    case 'lobby':
      return (
        <TeamLobby cfg={CFG} s={s} itemsLabel="Palabras por turno" onNewSession={newSession}
          onStart={settings => update(cur => startGame(CFG, cur, { ...settings, category: null }))} />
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

  return (
    <div className="flex-1 flex flex-col gap-5 min-h-0">
      <TurnHeader s={s} onExit={() => update(backToLobby)} right={<TurnClock s={s} />} />
      <TurnProgress s={s} />
      <div className="flex-1 tile bg-cat-purple flex items-center gap-10 p-10 text-white min-h-0">
        <div className="flex-1 flex flex-col gap-4">
          <h2 className="font-display font-bold text-6xl">¡A actuar!</h2>
          <p className="text-2xl font-semibold">La palabra está en el celular. Los demás de <TeamBadge s={s} teamId={s.activeTeam} className="!text-white" /> griten sus respuestas.</p>
          <p className="text-lg font-semibold opacity-90">Valida {s.teams.find(t => t.id === s.validatorTeam)?.name} con su celular cuando lo adivinen.</p>
        </div>
        <div className="flex flex-col items-center gap-4">
          <MimicaArt className="w-40 h-40" />
          <div className="bg-bg/40 rounded-full p-1.5"><Ring value={s.countdown} max={CFG.itemTime} size={130} stroke={s.countdown <= 10 ? '#FF7A6B' : '#FFFFFF'} /></div>
        </div>
      </div>
      <HostWordButtons
        onCorrect={() => update(cur => resolveItem(CFG, cur, 'correct'))}
        onPass={() => update(cur => resolveItem(CFG, cur, 'pass'))}
      />
    </div>
  );
}
