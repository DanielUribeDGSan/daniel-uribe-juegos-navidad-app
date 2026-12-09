import { useCallback, useEffect, useRef } from 'react';
import { DIBUJO_CATEGORIES } from '../../data/dibujo_words';
import { GameConfig, backToLobby, nextRound, resolveItem, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, PrepScreen, Ring, RoundEndScreen, StatusFn, SwitchScreen, TeamLobby, TurnHeader, TurnProgress, useReportStatus, LiveRound,
} from '../../teamgame/HostScreens';
import { EV } from '../../teamgame/protocol';
import { HostWordButtons, LastWord, TurnClock } from '../mimica/MimicaDashboard';

const CATEGORIES = Object.keys(DIBUJO_CATEGORIES);
const ALL: { cat: string; word: string }[] = CATEGORIES.flatMap(cat => DIBUJO_CATEGORIES[cat].map(word => ({ cat, word })));

export const CFG: GameConfig = {
  game: 'dibujo',
  prepTime: 10,
  itemTime: 75,
  feedbackTime: 0,
  switchTime: 5,
  usesValidator: true,
  timed: true,
  passPenalty: 30,
  defaultPerPlayer: 5,
  defaultRounds: 4,
  categories: CATEGORIES,
  itemCount: ALL.length,
  categoryOf: i => ALL[i].cat,
  applyItem: i => ({ question: null, price: null, answerIdx: null, priceAnswer: null, word: (ALL[i] ?? ALL[0]).word }),
};

type Point = { x: number; y: number };
type Stroke = { color: string; size: number; points: Point[] };

export default function DibujoDashboard({ onStatus }: { onStatus?: StatusFn }) {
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
  useReportStatus(s, onStatus);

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
        <TeamLobby cfg={CFG} s={s} itemsLabel="Dibujos por jugador" onNewSession={newSession}
          onStart={settings => update(cur => startGame(CFG, cur, settings))} />
      );
      break;
    case 'prep':
      content = <PrepScreen s={s} prepTime={CFG.prepTime} onSkip={() => update(cur => skipWait(CFG, cur))} />;
      break;
    case 'switch':
      content = <SwitchScreen s={s} switchTime={CFG.switchTime} onSkip={() => update(cur => skipWait(CFG, cur))} />;
      break;
    case 'round_end':
      content = <RoundEndScreen s={s} onNext={() => update(cur => nextRound(CFG, cur))} />;
      break;
    case 'finished':
      content = <FinishedScreen s={s} onAgain={() => update(backToLobby)} onNewSession={newSession} />;
      break;
  }

  const validator = s.teams.find(t => t.id === s.validatorTeam);
  return (
    <>
      {content}
      {/* El lienzo siempre está montado para no perder trazos */}
      <div className={`flex-1 flex-col gap-5 min-h-0 ${playing ? 'flex' : 'hidden'}`}>
        <TurnHeader s={s} onExit={() => update(backToLobby)} right={<TurnClock s={s} />} />
        <TurnProgress s={s} />
      <LiveRound s={s} />
        <div className="flex-1 flex gap-6 min-h-[420px]">
          {/* Mismo formato 3:4 que el lienzo del celular para que el dibujo no se deforme */}
          <div className="flex-1 flex items-center justify-center min-h-0">
            <canvas
              ref={canvasRef}
              width={900}
              height={1200}
              className="bg-white rounded-xl pointer-events-none max-w-full max-h-full"
              style={{ aspectRatio: '3 / 4', height: '100%' }}
            />
          </div>
          <div className="w-72 shrink-0 flex flex-col gap-4">
            <div className="tile bg-cat-blue p-5 text-white flex flex-col items-center gap-3">
              <div className="bg-bg/40 rounded-full p-1.5"><Ring value={s.countdown} max={CFG.itemTime} size={130} stroke={s.countdown <= 10 ? '#FF7A6B' : '#FFFFFF'} /></div>
              <p className="font-mono font-bold tracking-[0.35em] text-xl text-center">{s.word ? s.word.split('').map(ch => (ch === ' ' ? ' ' : '_')).join('') : ''}</p>
              <p className="text-sm font-semibold text-center opacity-90">{s.word ? `${s.word.replace(/ /g, '').length} letras` : ''}</p>
            </div>
            <div className="bg-surface-high rounded-lg p-4 text-sm font-semibold text-muted flex flex-col gap-1">
              <span>Adivina: <b className="text-on-surface">{s.teams.find(t => t.id === s.activeTeam)?.name}</b></span>
              <span>Valida: <b className="text-on-surface">{validator?.name}</b></span>
              <span>{s.category} · dibujo {s.playerItem + 1} de {s.perPlayer}</span>
            </div>
            <LastWord s={s} />
            <div className="mt-auto flex flex-col gap-2">
              <HostWordButtons
                onCorrect={() => update(cur => resolveItem(CFG, cur, 'correct'))}
                onPass={() => update(cur => resolveItem(CFG, cur, 'pass'))}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
