import { useEffect, useRef, useState } from "react";
import { FaRedo } from "react-icons/fa";
import { Img3D, Img3DName } from "./GameArt";

// Tragamonedas navideño: 3 rodillos, se detienen uno por uno.
const SYMBOLS: { img: Img3DName; name: string }[] = [
  { img: "gift", name: "Regalo" },
  { img: "tree", name: "Árbol" },
  { img: "star", name: "Estrella" },
  { img: "bell", name: "Campana" },
  { img: "snowman", name: "Muñeco" },
  { img: "santa", name: "Santa" },
];
const TILES = ["bg-cat-red", "bg-cat-purple", "bg-cat-red"];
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
          const { img, name } = SYMBOLS[sym];
          return (
            <div key={i} className={`tile ${TILES[i]} aspect-[3/4] flex items-center justify-center`}>
              <div className={`relative w-3/4 aspect-square rounded-xl bg-[#FBF6EA] flex flex-col items-center justify-center gap-2 shadow-xl ${spinning[i] ? "blur-[1px] scale-95" : ""} transition-transform`}>
                <Img3D name={img} className="w-28 h-28" />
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
