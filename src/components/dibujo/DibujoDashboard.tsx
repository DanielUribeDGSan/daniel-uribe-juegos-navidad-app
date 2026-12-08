import { useCallback, useEffect, useRef } from 'react';
import { DIBUJO_WORDS } from '../../data/dibujo_words';
import { GameConfig, backToLobby, nextRound, resolveItem, shuffle, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, PrepScreen, RoundEndScreen, ScoreboardFn, SwitchScreen, TeamBadge, TeamLobby, TurnHeader, useReportScoreboard,
} from '../../teamgame/HostScreens';
import { EV } from '../../teamgame/protocol';
import { HostWordButtons, WordTurnStats } from '../mimica/MimicaDashboard';

const WORDS = Array.from(new Set(DIBUJO_WORDS));

const CFG: GameConfig = {
  game: 'dibujo',
  prepTime: 10,
  itemTime: 75,
  feedbackTime: 0,
  switchTime: 5,
  usesValidator: true,
  timed: true,
  passPenalty: 30,
  defaultItems: 4,
  buildPool: () => shuffle(WORDS.map((_, i) => i)),
  applyItem: (_s, poolIdx) => ({ question: null, word: WORDS[poolIdx] ?? WORDS[0], answerIdx: null }),
};

type Point = { x: number; y: number };
type Stroke = { color: string; size: number; points: Point[] };

export default function DibujoDashboard({ onScoreboard }: { onScoreboard?: ScoreboardFn }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRef = useRef<number>(-1);
  const strokesRef = useRef<Stroke[]>([]);

  const clearCanvas = () => {
    const c = canvasRef.current;
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };

  const drawStrokes = (strokes: Stroke[]) => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const w = c.width, h = c.height;
    strokes.forEach(st => {
      if (!st.points?.length) return;
      ctx.beginPath();
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.size * Math.min(w, h);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(st.points[0].x * w, st.points[0].y * h);
      if (st.points.length === 1) ctx.lineTo(st.points[0].x * w + 0.1, st.points[0].y * h);
      for (let i = 1; i < st.points.length; i++) ctx.lineTo(st.points[i].x * w, st.points[i].y * h);
      ctx.stroke();
    });
  };

  const onExtra = useCallback((event: string, payload: any) => {
    if (payload?.item !== itemRef.current) return; // trazo de otra palabra
    if (event === EV.STROKES) {
      strokesRef.current = payload.strokes || [];
      drawStrokes(strokesRef.current);
    } else if (event === EV.CLEAR) {
      strokesRef.current = [];
      clearCanvas();
    } else if (event === EV.DRAW) {
      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      if (!c || !ctx) return;
      const { p0, p1, color, size } = payload;
      const w = c.width, h = c.height;
      ctx.beginPath();
      ctx.moveTo(p0.x * w, p0.y * h);
      ctx.lineTo(p1.x * w, p1.y * h);
      ctx.strokeStyle = color;
      ctx.lineWidth = size * Math.min(w, h);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }, []);

  const { state: s, update, newSession } = useTeamHost(CFG, [EV.DRAW, EV.STROKES, EV.CLEAR], onExtra);
  useReportScoreboard(s, onScoreboard);

  // Palabra nueva → lienzo limpio
  useEffect(() => {
    if (itemRef.current !== s.itemCounter) {
      itemRef.current = s.itemCounter;
      strokesRef.current = [];
      clearCanvas();
    }
  }, [s.itemCounter]);

  const playing = s.phase === 'turn';

  let content = null;
  switch (s.phase) {
    case 'lobby':
      content = (
        <TeamLobby
          cfg={CFG} s={s} title="Dibujo Extremo" accent="text-pink-400" itemsLabel="Dibujos por turno"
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
  }

  return (
    <div className="w-full h-full flex flex-col">
      {content}
      {/* El lienzo siempre está montado para no perder trazos */}
      <div className={`w-full h-full flex-col p-6 ${playing ? 'flex' : 'hidden'}`}>
        <TurnHeader s={s} onExit={() => update(backToLobby)} right={<WordTurnStats s={s} />} />
        <p className="text-lg text-gray-300 font-bold mb-2 text-center">
          Adivina <TeamBadge s={s} teamId={s.activeTeam} /> · valida <TeamBadge s={s} teamId={s.validatorTeam} />
          {s.word && <span className="ml-3 tracking-[0.4em] text-white">{s.word.split('').map(ch => (ch === ' ' ? ' ' : '_')).join('')}</span>}
        </p>
        {/* Mismo formato 3:4 que el lienzo del celular para que el dibujo no se deforme */}
        <div className="flex-1 min-h-[360px] mb-4 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={900}
            height={1200}
            className="bg-white rounded-xl border-4 border-gray-300 pointer-events-none max-w-full max-h-full"
            style={{ aspectRatio: '3 / 4', height: '100%' }}
          />
        </div>
        <HostWordButtons
          onCorrect={() => update(cur => resolveItem(CFG, cur, 'correct'))}
          onPass={() => update(cur => resolveItem(CFG, cur, 'pass'))}
        />
      </div>
    </div>
  );
}
