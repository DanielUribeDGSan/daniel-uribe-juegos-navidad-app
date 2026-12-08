import { useCallback, useState } from "react";
import { FaExpand, FaPlay, FaQuestion, FaTheaterMasks, FaPaintBrush, FaDice } from "react-icons/fa";
import type { IconType } from "react-icons";
import SlotMachine from "./components/SlotMachine";
import PreguntasDashboard from "./components/preguntas/PreguntasDashboard";
import MimicaDashboard from "./components/mimica/MimicaDashboard";
import DibujoDashboard from "./components/dibujo/DibujoDashboard";
import { GAME_ART, GAME_META, GameTab, LogoMark } from "./components/GameArt";
import { HostStatus, Ring } from "./teamgame/HostScreens";
import { TEAM_COLORS } from "./teamgame/protocol";
import "./App.css";

const TABS: { id: GameTab; Icon: IconType }[] = [
  { id: "PREGUNTAS", Icon: FaQuestion },
  { id: "MIMICA", Icon: FaTheaterMasks },
  { id: "DIBUJO", Icon: FaPaintBrush },
  { id: "RULETA", Icon: FaDice },
];

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

function GameCard({ id, active, onClick }: { id: GameTab; active: boolean; onClick: () => void }) {
  const meta = GAME_META[id];
  const Art = GAME_ART[id];
  return (
    <button
      onClick={onClick}
      className={`tile ${meta.tile} group relative h-40 p-5 flex flex-col justify-end items-start text-left text-white transition-transform hover:-translate-y-1 ${active ? "ring-2 ring-accent ring-offset-4 ring-offset-bg" : ""}`}
    >
      <Art className="absolute -top-3 -right-3 w-28 h-28 drop-shadow-xl transition-transform group-hover:scale-110 group-hover:-rotate-6" />
      <span className="w-9 h-9 rounded-full bg-white text-bg flex items-center justify-center mb-3 relative">
        <FaPlay className="text-xs ml-0.5" />
      </span>
      <span className="font-display font-bold text-xl relative">{meta.name}</span>
      <span className="text-sm font-semibold opacity-85 relative">{meta.subtitle}</span>
    </button>
  );
}

function DetailPanel({ tab, status }: { tab: GameTab; status: HostStatus | null }) {
  const meta = GAME_META[tab];
  const Art = GAME_ART[tab];
  return (
    <div className="h-full rounded-xl bg-surface p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
      <div className={`tile ${meta.tile} h-40 flex items-center justify-center shrink-0`}>
        <Art className="w-28 h-28 relative drop-shadow-xl" />
      </div>
      <div>
        <h2 className="font-display font-bold text-2xl">{meta.name}</h2>
        <p className="text-muted text-sm font-semibold">{meta.subtitle}</p>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-display font-semibold text-lg">Acerca de</h3>
        <p className="text-muted text-sm leading-relaxed">{meta.about}</p>
      </div>

      {status && (
        <>
          <div className="flex flex-col gap-3">
            <h3 className="font-display font-semibold text-lg">Partida</h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Equipos", value: status.joined, max: status.numTeams, stroke: "#34D399" },
                { label: "Ronda", value: status.round, max: status.totalRounds, stroke: "#FCBB4C" },
                { label: "Turno", value: status.itemInTurn, max: status.itemsPerTurn, stroke: "#B94BFF" },
              ].map(r => (
                <div key={r.label} className="flex flex-col items-center gap-1.5">
                  <Ring value={r.value} max={r.max} size={72} stroke={r.stroke} />
                  <span className="text-xs text-muted font-semibold">{r.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-display font-semibold text-lg">Ranking en vivo</h3>
            <div className="flex flex-col gap-2">
              {status.rows.map((row, i) => (
                <div key={row.teamId} className="flex items-center gap-3 bg-surface-high rounded-md p-3">
                  <span className={`w-10 h-10 rounded-md ${TEAM_COLORS[row.teamId]?.bg ?? "bg-surface-highest"} flex items-center justify-center font-display font-bold text-white`}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{row.name}</p>
                    <p className="text-xs text-muted truncate">{row.detail}</p>
                  </div>
                  <span className="font-mono font-bold tabular-nums">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<GameTab>("PREGUNTAS");
  const [status, setStatus] = useState<HostStatus | null>(null);
  const onStatus = useCallback((s: HostStatus) => setStatus(s), []);

  const selectTab = (t: GameTab) => {
    if (t === tab) return;
    setStatus(null);
    setTab(t);
  };

  // En pleno juego escondemos las tarjetas para dar espacio a la partida.
  const showCards = tab === "RULETA" || !status || status.phase === "lobby";

  return (
    <div className="grid grid-cols-[100px_1fr_364px] h-screen bg-bg text-on-surface font-body">
      {/* Riel izquierdo */}
      <nav className="p-4 pr-0">
        <div className="h-full rounded-xl bg-surface flex flex-col items-center py-6 gap-3">
          <LogoMark className="w-10 h-10 mb-6" />
          {TABS.map(({ id, Icon }) => (
            <button
              key={id}
              title={GAME_META[id].name}
              onClick={() => selectTab(id)}
              className={`w-12 h-12 rounded-md flex items-center justify-center text-lg transition-colors ${tab === id ? "bg-accent/15 text-accent" : "text-muted hover:text-on-surface hover:bg-surface-high"}`}
            >
              <Icon />
            </button>
          ))}
          <div className="flex-1" />
          <button title="Pantalla completa" onClick={toggleFullscreen}
            className="w-12 h-12 rounded-md flex items-center justify-center text-muted hover:text-on-surface hover:bg-surface-high transition-colors">
            <FaExpand />
          </button>
        </div>
      </nav>

      {/* Centro */}
      <main className="overflow-y-auto custom-scrollbar px-8 py-8 flex flex-col gap-7 min-h-0">
        <header>
          <h1 className="font-display font-bold text-3xl">¡Hola, familia!</h1>
          <p className="text-muted font-semibold">Elijan un juego y armen sus equipos</p>
        </header>

        {showCards && (
          <section className="flex flex-col gap-4">
            <h2 className="font-display font-semibold text-xl">Juegos</h2>
            <div className="grid grid-cols-4 gap-5 pt-3">
              {TABS.map(({ id }) => <GameCard key={id} id={id} active={tab === id} onClick={() => selectTab(id)} />)}
            </div>
          </section>
        )}

        <section className="rounded-xl bg-surface p-6 flex-1 flex flex-col min-h-[560px]">
          {tab === "PREGUNTAS" && <PreguntasDashboard onStatus={onStatus} />}
          {tab === "MIMICA" && <MimicaDashboard onStatus={onStatus} />}
          {tab === "DIBUJO" && <DibujoDashboard onStatus={onStatus} />}
          {tab === "RULETA" && <SlotMachine />}
        </section>
      </main>

      {/* Panel derecho */}
      <aside className="p-4 pl-0 min-h-0">
        <DetailPanel tab={tab} status={status} />
      </aside>

      <audio id="ganador-audio" src="/assets/ganador.mp3" preload="auto" />
    </div>
  );
}
