import { useEffect, useRef, useState } from 'react';
import { FaDice, FaGift, FaRedo, FaTimes } from 'react-icons/fa';
import { Img3D } from '../components/GameArt';
import { PublicState, TEAM_COLORS, formatMoney } from './protocol';
import {
  COIN, PRIZE_PLAN, PrizeStore, drawPrize, freePkgs, prizePending, prizeView, resetPrizes, returnAllPrizes, skipPrize, totalMoney, usePrizes,
} from './prizes';
import { sfx } from './sfx';

/** ¿Falta que algún ganador sortee su premio? (para no avanzar de ronda). */
export const usePrizeGate = (s: PublicState) => prizePending(s, usePrizes());

const teamName = (s: PublicState, id: number) => s.teams.find(t => t.id === id)?.name ?? `Equipo ${id}`;

/**
 * Premio de la ronda en la pantalla principal: quién lo ganó, el botón de sorteo
 * (por si el celular falla) y el número grande que salió.
 */
export function PrizeBox({ s }: { s: PublicState }) {
  const st = usePrizes();
  const v = prizeView(s, st);
  const shown = useRef<Set<number> | null>(null);
  const [open, setOpen] = useState<{ n: number; team: number } | null>(null);
  const [showValue, setShowValue] = useState(false);

  // Cuando sale un número nuevo, mostrarlo en grande (los que ya estaban no se vuelven a mostrar)
  const drawn = v ? Object.entries(v.draws).filter(([, n]) => n > 0).map(([team, n]) => ({ team: Number(team), n })) : [];
  const drawnKey = drawn.map(d => `${d.team}:${d.n}`).join(',');
  useEffect(() => {
    if (!shown.current) { shown.current = new Set(drawn.map(d => d.n)); return; }
    const fresh = drawn.find(d => !shown.current!.has(d.n));
    if (fresh) {
      shown.current.add(fresh.n);
      setShowValue(false);
      setOpen(fresh);
      sfx.fanfare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawnKey]);

  if (!v) return null;
  const word = s.game === 'subasta' ? 'este almacén' : 'esta ronda';
  const pending = v.winners.filter(id => !(id in v.draws));

  let body;
  if (!v.winners.length) {
    body = (
      <p className="text-sm text-muted font-semibold">
        {s.game === 'subasta' ? 'Este almacén no da premio (nadie lo compró o quien lo compró no quedó en primer lugar en dinero)' : 'Nadie ganó esta ronda: su premio se queda en la mesa.'}
      </p>
    );
  } else {
    body = (
      <div className="flex flex-col gap-2">
        {v.winners.map(id => {
          const n = v.draws[id];
          const c = TEAM_COLORS[id];
          return (
            <div key={id} className="flex items-center gap-3 bg-surface-high rounded-md px-3 py-2.5">
              <span className={`w-3 h-3 rounded-full ${c.bg} shrink-0`} />
              <span className="font-semibold flex-1 min-w-0 truncate">{teamName(s, id)}</span>
              {n > 0 ? (
                <button onClick={() => { setShowValue(false); setOpen({ n, team: id }); }} className="font-display font-bold text-xl text-gold">Paquete #{n}</button>
              ) : n === 0 ? (
                <span className="text-sm text-muted font-semibold">Sin premio</span>
              ) : v.left === 0 ? (
                <span className="text-sm text-muted font-semibold">Ya no quedan paquetes</span>
              ) : (
                <>
                  <span className="text-xs text-muted font-semibold text-right">Toquen «Sortear» en su celular</span>
                  <button onClick={() => drawPrize(s, id)} className="btn btn-ghost !py-1.5 !px-3 text-sm shrink-0"><FaDice /> Sortear aquí</button>
                </>
              )}
            </div>
          );
        })}
        {pending.length > 0 && v.left > 0 && (
          <button onClick={() => skipPrize(s)} className="self-end text-xs text-muted font-semibold underline hover:text-on-surface">Seguir sin premio</button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full rounded-lg p-4 flex flex-col gap-3 bg-gold/10 ring-1 ring-gold/40">
      <div className="flex items-center gap-2">
        <FaGift className="text-gold" />
        <p className="font-display font-semibold text-lg flex-1">Premio de {word}</p>
        <span className="text-xs text-muted font-semibold">{v.left} paquetes en la mesa</span>
      </div>
      {body}

      {open && (
        <div className="fixed inset-0 z-50 bg-bg/85 backdrop-blur-sm flex items-center justify-center p-8">
          <div className="pop-in relative rounded-xl bg-surface ring-2 ring-gold p-10 flex flex-col items-center gap-4 text-center max-w-lg w-full">
            <Img3D name="gift" float className="w-28 h-28" />
            <p className="text-lg font-semibold text-muted">{teamName(s, open.team)}, vayan por el</p>
            <p className="font-display font-bold text-gold leading-none" style={{ fontSize: 'clamp(6rem, 18vw, 11rem)' }}>#{open.n}</p>
            <p className="font-display font-semibold text-2xl">¡Agarren el paquete {open.n} de la mesa!</p>
            {showValue ? (
              <p className="font-mono font-bold text-3xl text-ok">{formatMoney((st.pkgs.find(p => p.n === open.n)?.coins ?? 0) * COIN)}</p>
            ) : (
              <button onClick={() => setShowValue(true)} className="text-sm text-muted font-semibold underline hover:text-on-surface">¿Cuánto traía?</button>
            )}
            <button onClick={() => setOpen(null)} className="btn btn-primary text-lg !px-10 mt-2"><FaTimes /> Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Montos del plan agrupados: cuántos paquetes de cada uno quedan. */
const groups = (st: PrizeStore) =>
  PRIZE_PLAN.map(([coins]) => coins)
    .filter((c, i, arr) => arr.indexOf(c) === i)
    .concat(st.pkgs.map(p => p.coins).filter(c => !PRIZE_PLAN.some(([pc]) => pc === c)))
    .sort((a, b) => a - b)
    .map(coins => {
      const all = st.pkgs.filter(p => p.coins === coins);
      return { coins, total: all.length, left: all.filter(p => !p.taken).length };
    })
    .filter(g => g.total > 0);

/** Tablita: cuánto dinero queda en la mesa. */
export function PrizeTable() {
  const st = usePrizes();
  const free = freePkgs(st);
  const left = totalMoney(free);
  const all = totalMoney(st.pkgs);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display font-semibold text-lg">Premios en la mesa</h3>
        <span className="text-xs text-muted font-semibold">{free.length}/{st.pkgs.length} paquetes</span>
      </div>
      <div className="bg-surface-high rounded-md p-3 flex flex-col gap-1.5">
        {groups(st).map(g => (
          <div key={g.coins} className={`flex items-center gap-3 text-sm ${g.left ? '' : 'opacity-40 line-through'}`}>
            <span className="font-mono font-bold w-14 tabular-nums">{formatMoney(g.coins * COIN)}</span>
            <span className="flex gap-1 flex-1 flex-wrap">
              {Array.from({ length: g.total }, (_, i) => (
                <span key={i} className={`w-2.5 h-2.5 rounded-full ${i < g.left ? 'bg-gold' : 'bg-surface-highest'}`} />
              ))}
            </span>
            <span className="text-xs text-muted font-semibold tabular-nums">quedan {g.left}</span>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-white/10 pt-2 mt-1">
          <span className="text-sm font-semibold">Quedan</span>
          <span className="font-mono font-bold text-gold tabular-nums">{formatMoney(left)} <span className="text-muted font-semibold">de {formatMoney(all)}</span></span>
        </div>
      </div>
    </div>
  );
}

/** Inicio: lista para armar los paquetes y botones para reiniciar. */
export function PrizeSetup() {
  const st = usePrizes();
  const [list, setList] = useState(false);
  const [confirm, setConfirm] = useState<'return' | 'reset' | null>(null);
  const given = st.pkgs.filter(p => p.taken);
  const doConfirm = () => {
    if (confirm === 'return') returnAllPrizes();
    if (confirm === 'reset') resetPrizes();
    setConfirm(null);
  };
  return (
    <section className="rounded-xl bg-surface p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Img3D name="moneybag" className="w-12 h-12" />
        <div className="flex-1">
          <h2 className="font-display font-semibold text-xl">Premios</h2>
          <p className="text-sm text-muted font-semibold">
            {st.pkgs.length} paquetes de monedas de $10 ({formatMoney(totalMoney(st.pkgs))}). Quien gana una ronda de cualquier juego sortea un número y va por ese paquete.
          </p>
        </div>
        <button onClick={() => setList(l => !l)} className="btn btn-ghost !py-2 !px-4 text-sm"><FaGift /> {list ? 'Ocultar lista' : 'Lista para armar'}</button>
      </div>

      {list && (
        <>
          <p className="text-sm text-muted font-semibold">Envuelve cada paquete con cinta y escríbele su número encima. Tacha los que ya se llevaron.</p>
          <div className="grid grid-cols-6 gap-2">
            {st.pkgs.map(p => (
              <div key={p.n} title={p.taken} className={`rounded-md px-3 py-2 flex flex-col ${p.taken ? 'bg-surface-high/50 opacity-50' : 'bg-surface-high'}`}>
                <span className={`font-display font-bold text-xl ${p.taken ? 'line-through' : 'text-gold'}`}>#{p.n}</span>
                <span className="text-xs font-semibold">{p.coins} {p.coins === 1 ? 'moneda' : 'monedas'} · {formatMoney(p.coins * COIN)}</span>
                {p.taken && <span className="text-[10px] text-muted font-semibold truncate">{p.taken}</span>}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {confirm ? (
              <>
                <span className="text-sm font-semibold">
                  {confirm === 'return' ? '¿Regresar todos los paquetes a la mesa?' : '¿Repartir otra vez los montos? Tendrás que volver a numerar los paquetes.'}
                </span>
                <button onClick={doConfirm} className="btn btn-danger !py-2 !px-4 text-sm">Sí</button>
                <button onClick={() => setConfirm(null)} className="btn btn-ghost !py-2 !px-4 text-sm">No</button>
              </>
            ) : (
              <>
                {given.length > 0 && <button onClick={() => setConfirm('return')} className="btn btn-ghost !py-2 !px-4 text-sm"><FaRedo /> Regresar todos a la mesa</button>}
                <button onClick={() => setConfirm('reset')} className="btn btn-ghost !py-2 !px-4 text-sm"><FaDice /> Repartir montos de nuevo</button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
