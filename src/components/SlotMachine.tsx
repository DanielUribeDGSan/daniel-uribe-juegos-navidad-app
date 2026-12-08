import { useEffect, useRef, useState } from "react";
import type { IconType } from "react-icons";
import { FaBell, FaCandyCane, FaGift, FaSnowflake, FaStar, FaTree, FaRedo } from "react-icons/fa";

// Tragamonedas navideño: 3 rodillos, se detienen uno por uno.
const SYMBOLS: { Icon: IconType; color: string; name: string }[] = [
  { Icon: FaGift, color: "text-accent", name: "Regalo" },
  { Icon: FaTree, color: "text-ok", name: "Árbol" },
  { Icon: FaStar, color: "text-gold", name: "Estrella" },
  { Icon: FaBell, color: "text-cat-amber", name: "Campana" },
  { Icon: FaSnowflake, color: "text-team3-soft", name: "Copo" },
  { Icon: FaCandyCane, color: "text-bad", name: "Bastón" },
];
const TILES = ["bg-cat-red", "bg-cat-purple", "bg-cat-blue"];
const rand = () => Math.floor(Math.random() * SYMBOLS.length);

export default function SlotMachine() {
  const [reels, setReels] = useState([0, 2, 4]);
  const [spinning, setSpinning] = useState([false, false, false]);
  const [spins, setSpins] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(t => clearInterval(t)), []);

  const busy = spinning.some(Boolean);
  const done = spins > 0 && !busy;
  const jackpot = done && reels[0] === reels[1] && reels[1] === reels[2];
  const pair = done && !jackpot && new Set(reels).size === 2;

  const spin = () => {
    if (busy) return;
    setSpins(n => n + 1);
    setSpinning([true, true, true]);
    [0, 1, 2].forEach(i => {
      const iv = window.setInterval(() => setReels(r => r.map((v, j) => (j === i ? rand() : v))), 80);
      timers.current.push(iv);
      window.setTimeout(() => {
        clearInterval(iv);
        setReels(r => r.map((v, j) => (j === i ? rand() : v)));
        setSpinning(s => s.map((v, j) => (j === i ? false : v)));
      }, 1000 + i * 600);
    });
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-8">
      <div className="grid grid-cols-3 gap-5 w-full max-w-3xl">
        {reels.map((sym, i) => {
          const { Icon, color, name } = SYMBOLS[sym];
          return (
            <div key={i} className={`tile ${TILES[i]} aspect-[3/4] flex items-center justify-center`}>
              <div className={`relative w-3/4 aspect-square rounded-xl bg-white flex flex-col items-center justify-center gap-2 shadow-xl ${spinning[i] ? "blur-[1px] scale-95" : ""} transition-transform`}>
                <Icon className={`text-7xl ${color}`} />
                <span className="text-bg font-display font-semibold text-sm">{name}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="h-10 flex items-center">
        {jackpot && <span className="px-5 py-2 rounded-full bg-gold/15 text-gold font-display font-bold text-2xl">¡Premio mayor!</span>}
        {pair && <span className="px-5 py-2 rounded-full bg-ok/15 text-ok font-display font-semibold text-xl">¡Par! Casi…</span>}
        {done && !jackpot && !pair && <span className="text-muted font-semibold">Sin premio, intenta otra vez</span>}
      </div>

      <button onClick={spin} disabled={busy} className="btn btn-primary text-xl !px-10 disabled:opacity-50">
        <FaRedo className={busy ? "animate-spin" : ""} /> {busy ? "Girando…" : "Girar"}
      </button>
    </div>
  );
}
