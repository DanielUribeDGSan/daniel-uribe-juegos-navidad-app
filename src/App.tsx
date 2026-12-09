import { useCallback, useState } from "react";
import { FaArrowLeft, FaExpand, FaHome, FaPlay, FaQuestion, FaTheaterMasks, FaPaintBrush, FaGift, FaCamera, FaTags, FaWarehouse, FaPoll, FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import type { IconType } from "react-icons";
import { say, setVozActiva, stopVoice, vozActiva } from "./teamgame/narrator";
import RuletaRegalos from "./components/ruleta/RuletaRegalos";
import FotoDashboard from "./components/foto/FotoDashboard";
import PreguntasDashboard from "./components/preguntas/PreguntasDashboard";
import MimicaDashboard from "./components/mimica/MimicaDashboard";
import DibujoDashboard from "./components/dibujo/DibujoDashboard";
import PrecioDashboard from "./components/precio/PrecioDashboard";
import SubastaDashboard from "./components/subasta/SubastaDashboard";
import EncuestaDashboard from "./components/encuesta/EncuestaDashboard";
import { GAME_META, GameTab, Img3D, LogoMark } from "./components/GameArt";
import { HostStatus, Ring } from "./teamgame/HostScreens";
import { TEAM_COLORS } from "./teamgame/protocol";
import { PrizeSetup, PrizeTable } from "./teamgame/PrizeBox";
import { MODO_PRUEBA } from "./data/modo";
import "./App.css";

const TABS: { id: GameTab; Icon: IconType }[] = [
  { id: "PREGUNTAS", Icon: FaQuestion },
  { id: "MIMICA", Icon: FaTheaterMasks },
  { id: "DIBUJO", Icon: FaPaintBrush },
  { id: "PRECIO", Icon: FaTags },
  { id: "SUBASTA", Icon: FaWarehouse },
  { id: "ENCUESTA", Icon: FaPoll },
  { id: "FOTO", Icon: FaCamera },
  { id: "RULETA", Icon: FaGift },
];

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

function GameCard({ id, active, onClick }: { id: GameTab; active: boolean; onClick: () => void }) {
  const meta = GAME_META[id];
  return (
    <button
      onClick={onClick}
      className={`tile ${meta.tile} group relative h-36 p-4 flex flex-col justify-end items-start text-left text-white transition-transform hover:-translate-y-1 ${active ? "ring-[3px] ring-gold ring-offset-4 ring-offset-bg" : ""}`}
    >
      <Img3D name={meta.img} className="absolute -top-1 -right-2 w-24 h-24 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
      <span className="w-9 h-9 rounded-full bg-white text-bg flex items-center justify-center mb-3 relative">
        <FaPlay className="text-xs ml-0.5" />
      </span>
      <span className="font-display font-bold text-lg leading-tight relative">{meta.name}</span>
      <span className="text-sm font-semibold opacity-85 relative">{meta.subtitle}</span>
    </button>
  );
}

function DetailPanel({ tab, status }: { tab: GameTab; status: HostStatus | null }) {
  const meta = GAME_META[tab];
  return (
    <div className="h-full rounded-xl bg-surface p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
      <div className={`tile ${meta.tile} h-44 flex items-center justify-center shrink-0`}>
        <Img3D name={meta.img} float className="w-32 h-32" />
        <Img3D name={meta.extra} className="absolute left-4 bottom-3 w-16 h-16 -rotate-12" />
        <Img3D name="snowflake" className="absolute right-5 top-4 w-9 h-9 opacity-90" />
      </div>
      <div>
        <h2 className="font-display font-bold text-2xl">{meta.name}</h2>
        <p className="text-muted text-sm font-semibold">{meta.subtitle}</p>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-display font-semibold text-lg">Acerca de</h3>
        <p className="text-muted text-sm leading-relaxed">{meta.about}</p>
      </div>
      {tab !== "RULETA" && tab !== "FOTO" && <PrizeTable />}

      {status && (
        <>
          <div className="flex flex-col gap-3">
            <h3 className="font-display font-semibold text-lg">Partida</h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Equipos", value: status.joined, max: status.numTeams, stroke: "#6EE7A0" },
                { label: "Ronda", value: status.round, max: status.totalRounds, stroke: "#F6C453" },
                { label: "Turno", value: status.itemInTurn, max: status.itemsPerTurn, stroke: "#E0383E" },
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

/** Panel lateral en el inicio (todavía no eligen juego). */
function HomePanel() {
  return (
    <div className="h-full rounded-xl bg-surface p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
      <div className="tile bg-cat-pine h-44 flex items-center justify-center shrink-0">
        <Img3D name="santa" float className="w-32 h-32" />
        <Img3D name="gift" className="absolute left-4 bottom-3 w-16 h-16 -rotate-12" />
        <Img3D name="snowflake" className="absolute right-5 top-4 w-9 h-9 opacity-90" />
      </div>
      <div>
        <h2 className="font-display font-bold text-2xl">Juegos de Navidad</h2>
        <p className="text-muted text-sm font-semibold">Un celular por equipo</p>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-display font-semibold text-lg">¿Cómo se juega?</h3>
        <p className="text-muted text-sm leading-relaxed">
          Elijan un juego en las tarjetas o en el menú de la izquierda. Cada equipo escanea su QR con un solo celular,
          anota a sus integrantes y se lo van pasando cuando les toque.
        </p>
      </div>
      <PrizeTable />
    </div>
  );
}

export default function App() {
  // null = inicio (tarjetas de juegos)
  const [tab, setTab] = useState<GameTab | null>(null);
  const [voz, setVoz] = useState(vozActiva);
  const [status, setStatus] = useState<HostStatus | null>(null);
  const onStatus = useCallback((s: HostStatus) => setStatus(s), []);

  const selectTab = (t: GameTab | null) => {
    if (t === tab) return;
    setStatus(null);
    setTab(t);
    document.querySelector("main")?.scrollTo({ top: 0 });
  };

  return (
    <div className="relative grid grid-cols-[100px_1fr_364px] h-screen text-on-surface font-body">
      <div className="snow" aria-hidden="true" />
      {MODO_PRUEBA && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 rounded-full bg-gold text-bg font-bold text-sm px-4 py-1 shadow-lg pointer-events-none">
          🧪 MODO PRUEBA · datos de prueba (cámbialo en src/data/modo.ts)
        </div>
      )}
      {/* Riel izquierdo */}
      <nav className="relative z-10 p-4 pr-0">
        <div className="h-full rounded-xl bg-surface flex flex-col items-center py-6 gap-3">
          <button title="Inicio" onClick={() => selectTab(null)} className="mb-6 rounded-md transition-transform hover:scale-105">
            <LogoMark className="w-12 h-12" />
          </button>
          <button
            title="Inicio"
            onClick={() => selectTab(null)}
            className={`w-12 h-12 rounded-md flex items-center justify-center text-lg transition-colors ${tab === null ? "bg-accent text-white shadow-lg shadow-accent/30" : "text-muted hover:text-on-surface hover:bg-surface-high"}`}
          >
            <FaHome />
          </button>
          {TABS.map(({ id, Icon }) => (
            <button
              key={id}
              title={GAME_META[id].name}
              onClick={() => selectTab(id)}
              className={`w-12 h-12 rounded-md flex items-center justify-center text-lg transition-colors ${tab === id ? "bg-accent text-white shadow-lg shadow-accent/30" : "text-muted hover:text-on-surface hover:bg-surface-high"}`}
            >
              <Icon />
            </button>
          ))}
          <div className="flex-1" />
          <button title={voz ? 'Silenciar al presentador' : 'Activar la voz del presentador'}
            onClick={() => { const on = !voz; setVozActiva(on); setVoz(on); if (on) say('¡Hola, familia! Yo seré su presentador.', true); else stopVoice(); }}
            className="w-12 h-12 rounded-md flex items-center justify-center text-muted hover:text-on-surface hover:bg-surface-high transition-colors">
            {voz ? <FaVolumeUp /> : <FaVolumeMute />}
          </button>
          <button title="Pantalla completa" onClick={toggleFullscreen}
            className="w-12 h-12 rounded-md flex items-center justify-center text-muted hover:text-on-surface hover:bg-surface-high transition-colors">
            <FaExpand />
          </button>
        </div>
      </nav>

      {/* Centro */}
      <main className="relative z-10 overflow-y-auto custom-scrollbar px-8 py-8 flex flex-col gap-7 min-h-0">
        {tab === null ? (
          <>
            <header className="relative rounded-xl bg-surface overflow-hidden px-8 py-7 min-h-40 flex flex-col justify-center shrink-0">
              <div className="relative z-10 max-w-md">
                <p className="text-gold font-semibold text-sm mb-1">Navidad en familia</p>
                <h1 className="font-display font-bold text-4xl leading-tight">¡Hola, familia!</h1>
                <p className="text-muted font-semibold mt-1">Elijan un juego, armen sus equipos y que gane el mejor.</p>
              </div>
              <Img3D name="tree" className="absolute right-60 -bottom-4 w-36 h-36" />
              <Img3D name="santa" float className="absolute right-24 top-1/2 -translate-y-1/2 w-36 h-36" style={{ ["--r" as string]: "-6deg" }} />
              <Img3D name="gift" className="absolute right-4 bottom-2 w-20 h-20 rotate-12" />
              <Img3D name="star" className="absolute right-[13.5rem] top-3 w-10 h-10" />
            </header>
            <section className="flex flex-col gap-4">
              <h2 className="font-display font-semibold text-xl">Juegos</h2>
              <div className="grid grid-cols-3 gap-4 pt-3">
                {TABS.map(({ id }) => <GameCard key={id} id={id} active={false} onClick={() => selectTab(id)} />)}
              </div>
            </section>
            <PrizeSetup />
          </>
        ) : (
          <>
            <header className="flex items-center gap-3 shrink-0">
              <button title="Volver al inicio" onClick={() => selectTab(null)}
                className="w-10 h-10 rounded-md bg-surface flex items-center justify-center text-muted hover:text-on-surface hover:bg-surface-high transition-colors">
                <FaArrowLeft />
              </button>
              <Img3D name={GAME_META[tab].img} className="w-10 h-10" />
              <h1 className="font-display font-bold text-2xl">{GAME_META[tab].name}</h1>
            </header>
            <section className="rounded-xl bg-surface p-6 grow shrink-0 basis-auto flex flex-col min-h-[560px] mb-4">
              {tab === "PREGUNTAS" && <PreguntasDashboard onStatus={onStatus} />}
              {tab === "MIMICA" && <MimicaDashboard onStatus={onStatus} />}
              {tab === "DIBUJO" && <DibujoDashboard onStatus={onStatus} />}
              {tab === "PRECIO" && <PrecioDashboard onStatus={onStatus} />}
              {tab === "SUBASTA" && <SubastaDashboard onStatus={onStatus} />}
              {tab === "ENCUESTA" && <EncuestaDashboard onStatus={onStatus} />}
              {tab === "FOTO" && <FotoDashboard />}
              {tab === "RULETA" && <RuletaRegalos key="reset-1" />}
            </section>
          </>
        )}
      </main>

      {/* Panel derecho */}
      <aside className="relative z-10 p-4 pl-0 min-h-0">
        {tab === null ? <HomePanel /> : <DetailPanel tab={tab} status={status} />}
      </aside>

      <audio id="ganador-audio" src="/assets/ganador.mp3" preload="auto" />
    </div>
  );
}
