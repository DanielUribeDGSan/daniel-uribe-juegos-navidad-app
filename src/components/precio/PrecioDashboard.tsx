import { FaForward } from 'react-icons/fa';
import DATA from '../../data/precio_items.json';
import IMAGES from '../../data/precio_images.json';
import { MODO_PRUEBA } from '../../data/modo';
import { PRUEBA_PRECIO } from '../../data/prueba';
import { GameConfig, backToLobby, nextRound, resolveItem, skipWait, startGame } from '../../teamgame/engine';
import { useTeamHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, LiveRound, PrepScreen, Ring, RoundEndScreen, StatusFn, SwitchScreen, TeamBadge, TeamLobby, TurnHeader, TurnProgress, useReportStatus,
} from '../../teamgame/HostScreens';
import { formatMoney } from '../../teamgame/protocol';
import { Img3D } from '../GameArt';

type Row = [name: string, unit: string, price: number, wiki: string];

/** Mismo slug que usa scripts/fetch-precio-images.mjs para nombrar las fotos. */
const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const TABLE = (MODO_PRUEBA ? PRUEBA_PRECIO : DATA) as unknown as Record<string, Row[]>;
const PHOTOS = IMAGES as Record<string, string>;
const CATEGORIES = Object.keys(TABLE).filter(k => !k.startsWith('_'));
const ALL = CATEGORIES.flatMap(cat => TABLE[cat].map(([name, unit, price]) => ({
  cat, name, unit, price, photo: PHOTOS[slugify(name)] as string | undefined,
})));

export const CFG: GameConfig = {
  game: 'precio',
  prepTime: 10,
  itemTime: 30,
  feedbackTime: 7,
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
    const it = ALL[i] ?? ALL[0];
    return { question: null, word: null, answerIdx: null, price: { name: it.name, unit: it.unit }, priceAnswer: it.price };
  },
};

const photoFor = (name?: string) => ALL.find(x => x.name === name)?.photo;

const verdict = (guess: number | null, actual: number | null) => {
  if (guess === null || !actual) return { text: 'No contestaron', cls: 'bg-bad/15 text-bad' };
  const err = Math.abs(guess - actual) / actual;
  if (err <= 0.05) return { text: '¡Exacto!', cls: 'bg-ok/15 text-ok' };
  if (err <= 0.1) return { text: '¡Muy cerca!', cls: 'bg-ok/15 text-ok' };
  if (err <= 0.3) return { text: 'Cerca', cls: 'bg-gold/15 text-gold' };
  return { text: guess > actual ? 'Muy caro' : 'Muy barato', cls: 'bg-bad/15 text-bad' };
};

export default function PrecioDashboard({ onStatus }: { onStatus?: StatusFn }) {
  const { state: s, update, newSession } = useTeamHost(CFG);
  useReportStatus(s, onStatus);

  switch (s.phase) {
    case 'lobby':
      return (
        <TeamLobby cfg={CFG} s={s} itemsLabel="Productos por jugador" onNewSession={newSession}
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
  const fb = s.phase === 'feedback' ? s.results ?? null : null;
  const photo = photoFor(s.price?.name);
  const actual = fb ? Object.values(fb)[0]?.actual ?? null : null;
  // Del más cercano al más lejano; empate → quien contestó primero (ya viene sumado en el tiempo)
  const rows = fb ? s.teams.slice(0, s.numTeams).map(t => ({ t, r: fb[t.id] })).sort((a, b) => (b.r?.points ?? 0) - (a.r?.points ?? 0)) : [];
  return (
    <div className="flex-1 flex flex-col gap-5 min-h-0">
      <TurnHeader
        s={s}
        onExit={() => update(backToLobby)}
        right={s.phase === 'turn' && (
          <button onClick={() => update(cur => resolveItem(CFG, cur, 'skip'))} className="btn btn-ghost !py-2 !px-4 text-sm"><FaForward /> Cerrar producto</button>
        )}
      />
      <TurnProgress s={s} />
      <LiveRound s={s} />

      <div className="flex-1 flex gap-8 bg-surface-high rounded-xl p-8 min-h-[420px]">
        <div className="w-[42%] shrink-0 bg-white rounded-xl flex items-center justify-center p-4 overflow-hidden">
          {photo
            ? <img src={`/assets/precio/${photo}`} alt={s.price?.name ?? ''} className="max-w-full max-h-[380px] object-contain rounded-md" />
            : <Img3D name="gift" className="w-48 h-48" />}
        </div>
        <div className="flex-1 flex flex-col gap-4 justify-center min-w-0">
          <span className="text-sm font-semibold text-accent-soft">{s.category}</span>
          <h3 className="font-display font-bold text-4xl leading-tight">{s.price?.name}</h3>
          <span className="self-start bg-surface-highest rounded-full px-4 py-1.5 font-semibold">{s.price?.unit}</span>

          {fb ? (
            <div className="flex flex-col gap-3 mt-2">
              <div className="bg-surface rounded-lg p-4">
                <p className="text-sm text-muted font-semibold">Precio aproximado</p>
                <p className="font-mono font-bold text-4xl text-gold tabular-nums">{actual !== null ? formatMoney(actual) : '—'}</p>
              </div>
              <div className="flex flex-col gap-2">
                {rows.map(({ t, r }, i) => {
                  const v = verdict(r?.guess ?? null, r?.actual ?? null);
                  return (
                    <div key={t.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${i === 0 && (r?.points ?? 0) > 0 ? 'bg-gold/15 ring-1 ring-gold' : 'bg-surface'}`}>
                      <TeamBadge s={s} teamId={t.id} className="flex-1 min-w-0 truncate" />
                      <span className="font-mono font-bold tabular-nums">{r?.guess != null ? formatMoney(r.guess) : '—'}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-sm font-semibold ${v.cls}`}>{v.text}</span>
                      <span className="font-mono font-bold w-20 text-right">+{r?.points ?? 0}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-6 mt-2">
              <Ring value={s.countdown} max={CFG.itemTime} size={130} stroke={s.countdown <= 5 ? '#FF7A6B' : '#F6C453'} />
              <p className="text-muted font-semibold text-lg">¿Cuánto cuesta en México?<br />Todos los equipos escriben su precio en su celular.<br />Ya contestaron {s.answered?.length ?? 0} de {s.numTeams}.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
