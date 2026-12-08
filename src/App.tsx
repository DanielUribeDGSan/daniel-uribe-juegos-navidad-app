import { useState, useCallback } from "react";
import {
  Zap, CircleDashed, Star,
  Crown, BarChart2, ChevronRight, FileText,
  HelpCircle
} from "lucide-react";
import {
  FaStar, FaLeaf, FaTrophy, FaFire, FaPaintBrush, FaCoins
} from "react-icons/fa";
import { GiTribalMask, GiEvilEyes } from "react-icons/gi";
import AnimatedLogo from "./AnimatedLogo";
import SlotMachine from "./components/SlotMachine";
import PreguntasDashboard from "./components/preguntas/PreguntasDashboard";
import MimicaDashboard from "./components/mimica/MimicaDashboard";
import DibujoDashboard from "./components/dibujo/DibujoDashboard";
import type { ScoreRow } from "./teamgame/HostScreens";
import "./App.css";

function App() {
  const [balance] = useState(1022.00);
  const [activeTab, setActiveTab] = useState('PREGUNTAS');
  // Ranking por equipos que reporta el juego activo
  const [scoreboard, setScoreboard] = useState<ScoreRow[]>([]);
  const onScoreboard = useCallback((rows: ScoreRow[]) => setScoreboard(rows), []);

  const changeTab = (tab: string) => {
    if (tab !== activeTab) setScoreboard([]);
    setActiveTab(tab);
  };

  return (
    <div className="flex h-screen w-screen bg-[#111219] font-sans text-white overflow-hidden selection:bg-[#3b82f6] selection:text-white relative">
      
      {/* Background Jungle Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[400px] bg-gradient-to-b from-[#111b2b] to-transparent opacity-80"></div>
        <div className="absolute top-0 left-20 w-4 h-64 bg-green-900/20 rounded-full blur-sm"></div>
        <div className="absolute top-0 right-32 w-6 h-80 bg-green-900/20 rounded-full blur-sm"></div>
      </div>
      
      <audio id="ganador-audio" src="/assets/ganador.mp3" preload="auto" />

      {/* LEFT SIDEBAR */}
      <aside className="w-64 bg-[#191a24] flex flex-col justify-between border-r border-white/5 z-20 shadow-2xl overflow-y-auto custom-scrollbar">
        <div className="p-4 pt-6">
          <div className="flex items-center justify-center mb-8 cursor-pointer">
            <AnimatedLogo />
          </div>

          <nav className="space-y-1">
            <div onClick={() => changeTab('PREGUNTAS')}><SidebarItem icon={<HelpCircle size={18} />} label="PREGUNTAS" active={activeTab === 'PREGUNTAS'} /></div>
            <div onClick={() => changeTab('MIMICA')}><SidebarItem icon={<GiTribalMask size={18} />} label="MIMICA" active={activeTab === 'MIMICA'} /></div>
            <div onClick={() => changeTab('DIBUJO')}><SidebarItem icon={<FaPaintBrush size={18} />} label="DIBUJO" active={activeTab === 'DIBUJO'} /></div>
            <SidebarItem icon={<div className="w-1 h-4 bg-orange-500 rounded mr-1"></div>} label="LIVE DEALERS" />
            <div onClick={() => changeTab('ROULETTE')}><SidebarItem icon={<CircleDashed size={18} />} label="ROULETTE" active={activeTab === 'ROULETTE'} /></div>
            <SidebarItem icon={<Star size={18} />} label="MINES" />
            <SidebarItem icon={<Zap size={18} />} label="CRASH" />
          </nav>

          <div className="mt-6 mx-4 relative rounded-xl overflow-hidden shadow-lg group cursor-pointer border border-[#2a2c3a]">
             <div className="h-28 bg-[#1f1513] flex flex-col items-center justify-center relative">
               <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] opacity-30"></div>
               <GiTribalMask className="text-6xl text-orange-500 drop-shadow-md z-10" />
               <div className="absolute bottom-2 inset-x-0 bg-black/60 py-1 text-center backdrop-blur-sm z-10">
                 <span className="text-[10px] font-black uppercase tracking-widest text-orange-300">VOODOO RUSH</span>
               </div>
             </div>
          </div>

          <div className="h-px bg-white/5 my-6 mx-2"></div>

          <nav className="space-y-1">
            <SidebarItem icon={<Crown size={18} />} label="HELP CENTER" />
            <SidebarItem icon={<FileText size={18} />} label="FAQ" />
            <SidebarItem icon={<BarChart2 size={18} />} label="RANK SYSTEM" />
          </nav>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col relative z-10">

        {/* TOP BAR */}
        <header className="h-16 flex items-center justify-between px-6 bg-[#111219] shadow-md z-30 border-b border-white/5">
          <div className="flex-1"></div>
          <div className="flex items-center gap-4 bg-[#191a24] rounded-full p-1.5 px-2 border border-white/5">
             <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center text-yellow-200 text-xs shadow-inner"><FaCoins /></div>
                <span className="text-sm font-bold text-white">{balance.toFixed(2)}</span>
             </div>
          </div>
          <div className="flex-1 flex justify-end items-center gap-4">
             <div className="flex items-center gap-3 bg-[#191a24] p-1.5 pr-4 rounded-full border border-white/5 cursor-pointer">
                <div className="flex flex-col items-end">
                   <span className="text-[10px] font-bold text-white uppercase tracking-wider">NEOMODEON</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-green-900 border border-green-500 flex items-center justify-center text-green-400">
                   <GiEvilEyes size={18} />
                </div>
             </div>
          </div>
        </header>

        {/* GAME AREA */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar relative z-10 flex flex-col">
          
          {/* MAIN GAME VIEW (Toggles based on Active Tab) */}
          {activeTab === 'PREGUNTAS' || activeTab === 'MIMICA' || activeTab === 'DIBUJO' ? (
          <div className="relative w-full h-full max-w-[95%] mx-auto rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-center p-2">
             <div className="absolute inset-0 bg-[#25312a] z-0 rounded-xl overflow-hidden">
                <div className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-[#111915] to-transparent"></div>
             </div>

             <div className="relative w-full h-full flex flex-col items-center justify-center py-4 z-10 min-h-0">
                {/* Frame - Stone/Wood Structure */}
                <div className="relative w-full h-full max-w-[95%] flex flex-col items-center">
                   
                   {/* Top Arch */}
                   <div className="w-[105%] h-24 bg-[#c88d51] border-b-8 border-[#9e6730] rounded-t-lg z-20 flex items-center justify-center relative shadow-[0_10px_10px_rgba(0,0,0,0.5)]">
                      <div className="bg-[#9e3a24] px-10 py-3 rounded-full border-4 border-[#ffb347] shadow-[0_5px_15px_rgba(0,0,0,0.5)] flex items-center justify-center transform -translate-y-4">
                         <span className="text-4xl font-black text-[#ffedcc] drop-shadow-[0_2px_2px_rgba(0,0,0,1)] uppercase tracking-tighter" style={{ WebkitTextStroke: '1px #4a1c11' }}>VOODOO <br/> {activeTab === 'MIMICA' ? 'MIMICA' : activeTab === 'DIBUJO' ? 'DIBUJO' : 'TRIVIA'}</span>
                      </div>
                      <FaLeaf className="absolute top-2 left-1/2 text-green-500 text-3xl transform -translate-x-1/2 -translate-y-8 drop-shadow-md" />
                   </div>

                   {/* Pillars & Board */}
                   <div className="relative w-full flex-1 flex items-stretch px-4 min-h-0">
                      {/* Left Pillar (Tiki) */}
                      <div className="w-24 h-full relative z-20 -mr-4 flex flex-col justify-between">
                         <div className="flex-1 bg-[#47858c] border-x-4 border-[#2c585e] shadow-[inset_10px_0_20px_rgba(0,0,0,0.5)] flex flex-col items-center py-4 gap-2 overflow-hidden">
                            {[...Array(15)].map((_, i) => (
                               <div key={i} className="flex flex-col items-center gap-2 flex-shrink-0">
                                  <GiTribalMask className={`${["text-[#f97316]", "text-[#eab308]", "text-[#ef4444]", "text-[#3b82f6]"][i % 4]} text-6xl drop-shadow-[0_2px_5px_rgba(0,0,0,0.8)]`} />
                                  <div className="w-16 h-2 bg-[#2c585e]"></div>
                               </div>
                            ))}
                         </div>
                         {/* Torch */}
                         <div className="absolute -left-6 bottom-10 w-12 h-32 flex flex-col items-center">
                            <FaFire className="text-orange-500 text-4xl animate-pulse drop-shadow-[0_0_15px_rgba(249,115,22,0.8)]" />
                            <div className="w-4 h-20 bg-[#6b4226] border-2 border-[#4a2e1b] rounded-b-full"></div>
                         </div>
                      </div>
                      
                      {/* Screen Board */}
                      <div className="flex-1 bg-[#1a1130] border-8 border-[#eab308] shadow-[inset_0_0_50px_rgba(0,0,0,0.9)] relative z-10 overflow-y-auto custom-scrollbar flex flex-col">
                         {activeTab === 'PREGUNTAS' ? <PreguntasDashboard onScoreboard={onScoreboard} /> : activeTab === 'MIMICA' ? <MimicaDashboard onScoreboard={onScoreboard} /> : <DibujoDashboard onScoreboard={onScoreboard} />}
                      </div>

                      {/* Right Pillar (Tiki) */}
                      <div className="w-24 h-full relative z-20 -ml-4 flex flex-col justify-between">
                         <div className="flex-1 bg-[#47858c] border-x-4 border-[#2c585e] shadow-[inset_-10px_0_20px_rgba(0,0,0,0.5)] flex flex-col items-center py-4 gap-2 overflow-hidden">
                            {[...Array(15)].map((_, i) => (
                               <div key={i} className="flex flex-col items-center gap-2 flex-shrink-0">
                                  <GiTribalMask className={`${["text-[#f97316]", "text-[#eab308]", "text-[#ef4444]", "text-[#3b82f6]"][i % 4]} text-6xl drop-shadow-[0_2px_5px_rgba(0,0,0,0.8)]`} />
                                  <div className="w-16 h-2 bg-[#2c585e]"></div>
                               </div>
                            ))}
                         </div>
                         {/* Torch */}
                         <div className="absolute -right-6 bottom-10 w-12 h-32 flex flex-col items-center">
                            <FaFire className="text-orange-500 text-4xl animate-pulse drop-shadow-[0_0_15px_rgba(249,115,22,0.8)]" />
                            <div className="w-4 h-20 bg-[#6b4226] border-2 border-[#4a2e1b] rounded-b-full"></div>
                         </div>
                      </div>
                   </div>

                   {/* Bottom Base */}
                   <div className="w-[105%] h-12 bg-[#c88d51] border-t-8 border-[#9e6730] rounded-b-lg z-20 flex items-center justify-center relative shadow-[0_10px_20px_rgba(0,0,0,0.6)]"></div>
                </div>
             </div>
          </div>
          ) : activeTab === 'ROULETTE' ? (
             <SlotMachine />
          ) : (
             <div className="flex-1 flex items-center justify-center text-gray-500">Coming Soon</div>
          )}
        </div>
      </main>

      {/* RIGHT SIDEBAR */}
      <aside className="w-[320px] bg-[#191a24] flex flex-col border-l border-white/5 z-20 shadow-[-5px_0_15px_rgba(0,0,0,0.5)] p-4 pt-6 overflow-y-auto custom-scrollbar">
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
             <FaTrophy className="text-yellow-500 text-lg" />
             <span className="text-sm font-black text-white uppercase tracking-wider">RANKING EN VIVO</span>
             <span className="bg-green-900/50 text-green-400 text-[10px] font-bold px-1.5 rounded-full">{scoreboard.length}</span>
          </div>
          <ChevronRight size={14} className="text-gray-500 cursor-pointer hover:text-white" />
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
          {scoreboard.length === 0 ? (
             <div className="text-center text-gray-500 text-xs py-10 font-bold">Esperando equipos...</div>
          ) : (
             scoreboard.map((p, idx) => (
               <div key={idx} className={`bg-[#20222f] p-3 rounded-xl border flex items-center gap-3 ${idx === 0 ? 'border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 'border-white/5'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-black ${idx === 0 ? 'bg-yellow-500' : 'bg-gray-600'}`}>
                     {idx === 0 ? <FaCrown className="text-white"/> : p.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 flex flex-col">
                     <span className="text-sm font-black text-white uppercase tracking-wider">{p.name}</span>
                     <span className="text-xs text-orange-400 font-bold">{p.detail}</span>
                  </div>
                  {idx === 0 && <FaTrophy className="text-yellow-500" />}
               </div>
             ))
          )}
        </div>
      </aside>
    </div>
  );
}

function SidebarItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center gap-4 px-6 py-3 cursor-pointer transition-colors relative group ${active ? 'text-white bg-[#20222f] rounded-lg' : 'text-gray-500 hover:text-white hover:bg-white/5 rounded-lg'}`}>
      <div className={`w-6 flex justify-center ${active ? 'text-orange-500' : ''}`}>{icon}</div>
      <span className={`text-[10px] font-black tracking-widest ${active ? 'text-white' : ''}`}>{label}</span>
      {label === "ROULETTE" && <FaStar className="absolute right-4 text-orange-500 text-[10px]" />}
    </div>
  );
}

function FaCrown(props: any) {
  return <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 576 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}><path d="M528 288h-46.65l-33.18-132.74a16 16 0 0 0 -19.34-11.66l-105.44 26.36L299.16 34.2a16 16 0 0 0 -30.32 0l-24.22 135.76-105.44-26.36a16 16 0 0 0 -19.34 11.66L86.65 288H48a16 16 0 0 0 0 32h5.5l27.12 144.62A32 32 0 0 0 112 496h352a32 32 0 0 0 31.38-26.12L522.5 320H528a16 16 0 0 0 0-32zM122.92 432L100.41 320h53.18l80.26-118.86-90-88.75 62.46 15.61a16 16 0 0 0 19.34-11.66l19.57-78.27 15.65 88a16 16 0 0 0 20.48 12.87l68.18-17-74.9 83.18H419.6L395.08 432z"></path></svg>;
}

export default App;
