import { useState } from 'react';
import { FaArrowRight, FaGavel, FaWarehouse } from 'react-icons/fa';
import IMAGES from '../../data/subasta_images.json';
import { useHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, Ring, RoundEndScreen, StatusFn, Stepper, TeamBadge, TeamJoinPanel, useReportStatus,
} from '../../teamgame/HostScreens';
import { AuctionItemView, PublicState, TEAM_COLORS, formatMoney } from '../../teamgame/protocol';
import {
  SUBASTA, SUBASTA_LOGIC, backToLobbySubasta, boughtThisRound, maxRounds, nextRoundSubasta, nextUnit, sell, startBidding, startSubasta,
} from '../../teamgame/subasta';
import { Img3D } from '../GameArt';

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const PHOTOS = IMAGES as Record<string, string>;
const photoOf = (name: string) => PHOTOS[slugify(name)];

/** Tarjeta de un artículo del almacén. Sin `item` es una caja cerrada. */
function ItemCard({ item, delay = 0, reveal = false }: { item?: AuctionItemView; delay?: number; reveal?: boolean }) {
  const photo = item ? photoOf(item.name) : undefined;
  const value = item?.value;
  return (
    <div className={`rounded-lg overflow-hidden bg-surface-high flex flex-col ${reveal ? 'pop-in' : ''}`} style={reveal ? { animationDelay: `${delay}s` } : undefined}>
      <div className="flex-1 min-h-0 bg-white flex items-center justify-center p-2">
        {item && photo
          ? <img src={`/assets/subasta/${photo}`} alt={item.name} className="max-w-full max-h-full object-contain" />
          : <div className="relative"><Img3D name="package" className="w-24 h-24" /><span className="absolute inset-0 flex items-center justify-center font-display font-bold text-4xl text-white drop-shadow">?</span></div>}
      </div>
      <div className="px-3 py-2 min-h-[58px]">
        <p className="font-display font-semibold leading-tight truncate">{item ? item.name : 'Caja cerrada'}</p>
        {value != null ? (
          <p className="text-sm font-semibold flex justify-between gap-2">
            <span className="text-muted truncate">{item?.note}</span>
            <span className={`font-mono font-bold ${value >= 3000 ? 'text-gold' : value <= 200 ? 'text-bad' : 'text-on-surface'}`}>{formatMoney(value)}</span>
          </p>
        ) : (
          <p className="text-sm text-muted font-semibold">{item ? '¿Cuánto valdrá?' : '¿Qué habrá adentro?'}</p>
        )}
      </div>
    </div>
  );
}

/** El almacén: lo que se ve + cajas cerradas (o todo revelado). */
function Warehouse({ s, door }: { s: PublicState; door: boolean }) {
  const a = s.auction!;
  const revealed = a.items;
  const cards = revealed
    ? revealed.map((it, i) => <ItemCard key={i} item={it} reveal delay={0.25 + i * 0.55} />)
    : [...a.visible.map((it, i) => <ItemCard key={i} item={it} />), ...Array.from({ length: a.hidden }, (_, i) => <ItemCard key={`h${i}`} />)];
  return (
    <div className="relative flex-1 min-h-[440px] rounded-xl bg-[#2A2E30] p-4 overflow-hidden" style={{ boxShadow: 'inset 0 0 0 6px #474E52, inset 0 30px 60px rgba(0,0,0,.45)' }}>
      <div className="grid grid-cols-3 grid-rows-2 gap-3 h-full">{cards}</div>
      {door && <div key={`door-${s.round}`} className="door" aria-hidden="true" />}
    </div>
  );
}

function Lobby({ s, onStart, onNewSession }: { s: PublicState & { budget?: number }; onStart: (st: { numTeams: number; totalRounds: number; budget: number }) => void; onNewSession: () => void }) {
  const [numTeams, setNumTeams] = useState(s.numTeams);
  const [roundsRaw, setRounds] = useState(Math.min(s.totalRounds, 2));
  const rounds = Math.min(roundsRaw, maxRounds(numTeams));
  const [budget, setBudget] = useState(s.budget ?? 20000);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Stepper label="Equipos" value={numTeams} set={setNumTeams} min={2} max={4} />
        <Stepper label="Rondas" value={rounds} set={setRounds} min={1} max={maxRounds(numTeams)} />
        <div className="flex items-center gap-2 bg-surface-high rounded-full pl-5 pr-2 py-2">
          <span className="text-sm font-semibold text-muted">Dinero por equipo</span>
          {SUBASTA.budgets.map(b => (
            <button key={b} onClick={() => setBudget(b)}
              className={`px-3 py-1 rounded-full text-sm font-mono font-bold ${budget === b ? 'bg-accent text-white' : 'bg-surface-highest text-muted hover:text-on-surface'}`}>
              {formatMoney(b)}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-muted font-semibold">
        {rounds} {rounds === 1 ? 'ronda' : 'rondas'} de {numTeams} almacenes ({rounds * numTeams} en total). Cada equipo puede comprar un solo almacén por ronda
        y tiene {formatMoney(budget)} para toda la partida: lo que gasten ya no lo pueden volver a usar. Pujan desde el celular; cada puja deja al menos {SUBASTA.extend} segundos en el reloj.
        Gana la ronda quien compró el almacén que le dejó más ganancia (quien no compró, no gana). Gana el juego quien termine con más dinero (lo que le sobró + lo que vale lo que compró).
      </p>
      <TeamJoinPanel s={s} numTeams={numTeams} onNewSession={onNewSession} onStart={() => onStart({ numTeams, totalRounds: rounds, budget })} />
    </div>
  );
}

const auctionCall = (n: number) => (n === 3 ? '¡A la una!' : n === 2 ? '¡A las dos!' : n <= 1 ? '¡A las tres…!' : null);

export default function SubastaDashboard({ onStatus }: { onStatus?: StatusFn }) {
  const { state: s, update, newSession } = useHost(SUBASTA_LOGIC);
  useReportStatus(s, onStatus);

  if (s.phase === 'lobby') return <Lobby s={s} onNewSession={newSession} onStart={st => update(cur => startSubasta(cur, st))} />;
  if (s.phase === 'round_end') return <RoundEndScreen s={s} onNext={() => update(nextRoundSubasta)} />;
  if (s.phase === 'finished') return <FinishedScreen s={s} onAgain={() => update(backToLobbySubasta)} onNewSession={newSession} />;
  const a = s.auction;
  if (!a) return null;

  const leader = s.teams.find(t => t.id === a.highTeam);
  const teams = s.teams.slice(0, s.numTeams);
  const r = s.result;

  return (
    <div className="flex-1 flex flex-col gap-5 min-h-0">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-12 h-12 rounded-md bg-cat-cocoa flex items-center justify-center text-white text-xl shrink-0"><FaWarehouse /></span>
          <div className="min-w-0">
            <p className="font-display font-semibold text-lg truncate">{a.unit} <span className="text-muted font-body text-sm font-semibold">· Ronda {s.round}/{s.totalRounds} · Almacén {s.itemInTurn}/{s.itemsPerTurn}</span></p>
            <p className="text-sm text-muted truncate">{a.hint}</p>
          </div>
        </div>
        <button onClick={() => update(backToLobbySubasta)} className="btn btn-danger !py-2 !px-4 text-sm">Terminar</button>
      </div>

      <div className="flex-1 flex gap-5 min-h-0">
        <Warehouse s={s} door={s.phase === 'prep'} />

        <aside className="w-80 shrink-0 flex flex-col gap-4">
          {s.phase === 'prep' && (
            <div className="tile bg-cat-cocoa p-6 text-white flex flex-col items-center gap-3 text-center">
              <Img3D name="key" float className="w-16 h-16" />
              <h3 className="font-display font-bold text-2xl">¡Se abre el almacén!</h3>
              <p className="font-semibold opacity-90">Vean bien lo que hay. Hay {a.hidden} cajas cerradas.</p>
              <div className="bg-bg/40 rounded-full p-1.5"><Ring value={s.countdown} max={SUBASTA.openTime} size={110} stroke="#FFFFFF" /></div>
              <p className="text-sm font-semibold opacity-90">Precio de salida {formatMoney(a.openingBid)}</p>
              <button onClick={() => update(startBidding)} className="btn bg-white text-bg">Empezar subasta <FaGavel /></button>
            </div>
          )}

          {s.phase === 'turn' && (
            <>
              <div className="tile bg-cat-cocoa p-5 text-white flex flex-col gap-2">
                <span className="text-sm font-semibold opacity-90">{leader ? 'Puja más alta' : 'Precio de salida'}</span>
                <span key={a.highBid} className="font-mono font-bold text-5xl tabular-nums bid-flash">{formatMoney(leader ? a.highBid : a.openingBid)}</span>
                <span className="font-semibold">{leader ? <>Va ganando <TeamBadge s={s} teamId={leader.id} className="!text-white" /></> : 'Nadie ha pujado'}</span>
              </div>
              <div className="flex items-center gap-4 bg-surface-high rounded-lg p-4">
                <Ring value={s.countdown} max={SUBASTA.bidTime} size={88} stroke={s.countdown <= 3 ? '#FF7A6B' : '#F6C453'} />
                <p className="font-display font-bold text-2xl">{auctionCall(s.countdown) ?? '¡Pujen desde el celular!'}</p>
              </div>
              <div className="bg-surface-high rounded-lg p-4 flex flex-col gap-2">
                <p className="text-sm text-muted font-semibold">Dinero disponible</p>
                {teams.map(t => (
                  <div key={t.id} className={`flex items-center justify-between gap-2 ${boughtThisRound(s, t.id) ? 'opacity-50' : ''}`}>
                    <TeamBadge s={s} teamId={t.id} className="min-w-0 truncate" />
                    <span className="font-mono font-bold tabular-nums shrink-0">{boughtThisRound(s, t.id) ? 'Ya compró' : formatMoney(t.cash)}</span>
                  </div>
                ))}
              </div>
              {a.bids.length > 0 && (
                <div className="bg-surface-high rounded-lg p-4 flex flex-col gap-1.5 text-sm">
                  <p className="text-muted font-semibold">Últimas pujas</p>
                  {a.bids.map((b, i) => (
                    <div key={`${b.team}-${b.amount}`} className={`flex justify-between ${i ? 'text-muted' : 'font-semibold'}`}>
                      <span className={TEAM_COLORS[b.team]?.text}>{s.teams.find(t => t.id === b.team)?.name}</span>
                      <span className="font-mono">{formatMoney(b.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={() => update(sell)} className="btn btn-ghost mt-auto"><FaGavel /> ¡Vendido! (cerrar ya)</button>
            </>
          )}

          {s.phase === 'feedback' && r && (
            <>
              <div className="tile bg-cat-cocoa p-5 text-white flex flex-col gap-1 pop-in" style={{ animationDelay: '3.6s' }}>
                <span className="text-sm font-semibold opacity-90">Valor del almacén</span>
                <span className="font-mono font-bold text-5xl tabular-nums">{formatMoney(a.total ?? 0)}</span>
              </div>
              <div className="bg-surface-high rounded-lg p-5 flex flex-col gap-2 pop-in" style={{ animationDelay: '4s' }}>
                {r.guess !== null ? (
                  <>
                    <p className="font-semibold">Lo compró <TeamBadge s={s} teamId={a.highTeam} /></p>
                    <p className="text-muted font-semibold">Pagó <span className="font-mono text-on-surface">{formatMoney(r.guess)}</span></p>
                    <p className={`font-display font-bold text-3xl ${r.points >= 0 ? 'text-ok' : 'text-bad'}`}>
                      {r.points >= 0 ? `¡Ganó ${formatMoney(r.points)}!` : `Perdió ${formatMoney(-r.points)}`}
                    </p>
                  </>
                ) : (
                  <p className="font-display font-semibold text-xl">Nadie pujó por este almacén.</p>
                )}
              </div>
              <div className="mt-auto flex flex-col gap-2">
                <p className="text-xs text-muted font-semibold text-center">Sigue solo en {s.countdown} s</p>
                <button onClick={() => update(nextUnit)} className="btn btn-primary">
                  {s.itemInTurn < s.itemsPerTurn ? 'Siguiente almacén' : s.round < s.totalRounds ? 'Terminar ronda' : 'Ver quién ganó'} <FaArrowRight />
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
