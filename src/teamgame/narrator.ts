// Voz del presentador: la pantalla principal va narrando el juego en voz alta
// (de quién es el turno, cómo van, las pujas, cuánto tiempo queda...) y pone sonidos.
// Usa la voz del sistema (speechSynthesis), no necesita internet.
// Nunca dice la palabra de Mímica ni de Dibujo.
import { useEffect, useRef } from 'react';
import {
  formatMoney, isSimultaneous, memberName, rankTeams, validatorFor, winnersOf,
  type PublicState, type TeamState,
} from './protocol';
import { roundWinners } from './prizes';
import { audioCtx, sfx } from './sfx';

/* ---------- Voz ---------- */

let voice: SpeechSynthesisVoice | null = null;
const pickVoice = () => {
  const all = window.speechSynthesis?.getVoices() ?? [];
  voice = all.find(v => v.lang === 'es-MX') ?? all.find(v => v.lang.startsWith('es-US')) ?? all.find(v => v.lang.startsWith('es')) ?? null;
};
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}

const VOZ_KEY = 'voz_presentador';
export const vozActiva = () => localStorage.getItem(VOZ_KEY) !== 'off';
export const setVozActiva = (on: boolean) => localStorage.setItem(VOZ_KEY, on ? 'on' : 'off');

/* Voz natural (OpenAI). Si no hay internet o clave, usa la voz del sistema. */
const KEY = (import.meta.env.OPEN_IA || '').trim();
const TTS_MODEL = (import.meta.env.OPEN_IA_TTS_MODEL || 'gpt-4o-mini-tts').trim();
const TTS_VOICE = 'ash';
const TTS_STYLE = 'Habla en español de México, como un presentador de concurso de televisión: cálido, entusiasta, claro y natural. Ritmo ágil.';

const cache = new Map<string, Promise<AudioBuffer>>();
function natural(text: string): Promise<AudioBuffer> {
  const hit = cache.get(text);
  if (hit) return hit;
  const p = fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: TTS_MODEL, voice: TTS_VOICE, input: text, instructions: TTS_STYLE, response_format: 'mp3' }),
  })
    .then(r => { if (!r.ok) throw new Error(`TTS ${r.status}`); return r.arrayBuffer(); })
    .then(b => audioCtx().decodeAudioData(b));
  p.catch(() => cache.delete(text));
  cache.set(text, p);
  if (cache.size > 300) cache.delete(cache.keys().next().value as string);
  return p;
}

let current: AudioBufferSourceNode | null = null;
const playBuffer = (buf: AudioBuffer) => new Promise<void>(resolve => {
  const c = audioCtx();
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(c.destination);
  src.onended = () => { if (current === src) current = null; resolve(); };
  current = src;
  src.start();
});

const speakSystem = (text: string) => new Promise<void>(resolve => {
  const synth = window.speechSynthesis;
  if (!synth) return resolve();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'es-MX';
  u.rate = 1.05;
  u.onend = u.onerror = () => resolve();
  setTimeout(resolve, 15000);
  synth.speak(u);
});

let gen = 0;
let chain: Promise<void> = Promise.resolve();

/** Dice un texto (en orden, uno tras otro). `urgent` corta lo que se esté diciendo (pujas, tiempo). */
export function say(text: string, urgent = false) {
  if (!text?.trim() || !vozActiva()) return;
  if (urgent) stopVoice();
  const my = gen;
  const buf = KEY ? natural(text) : null;
  buf?.catch(() => {});
  chain = chain.then(async () => {
    if (my !== gen) return;
    try {
      if (!buf) throw new Error('sin clave');
      const b = await buf;
      if (my === gen) await playBuffer(b);
    } catch {
      if (my === gen) await speakSystem(text);
    }
  });
}

export function stopVoice() {
  gen++;
  try { current?.stop(); } catch { /* ya terminó */ }
  current = null;
  window.speechSynthesis?.cancel();
  chain = Promise.resolve();
}

/** Frases que se repiten mucho: se generan antes para que suenen al instante. */
const COMMON = [
  '¡Quedan diez segundos!', '¡A la una!', '¡A la dos!', '¡A la tercera!', '¡Correcto!', '¡Se acabó el tiempo!',
  '¡Prepárense!', 'Cambio de jugador. Pasen el celular.', 'Pasan. Veinte segundos más.', 'Esa ya salió.',
  'Vuelvan a mandarla.', '¡Botón listo! El primero en tocarlo se queda con el tablero.',
  '¡Empieza la subasta! Pujen desde el celular.',
];
let preloaded = false;
const preload = () => {
  if (preloaded || !KEY || !vozActiva()) return;
  preloaded = true;
  COMMON.forEach(t => natural(t).catch(() => {}));
};

/* ---------- Textos ---------- */

const money = (n: number) => formatMoney(n).replace('$', '') + ' pesos';
const list = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
const team = (s: PublicState, id: number) => s.teams.find(t => t.id === id);
const nameOf = (s: PublicState, id: number) => team(s, id)?.name ?? `Equipo ${id}`;

/** "Así van: Rojos 3, Verdes 2". */
const standings = (s: PublicState) => {
  const ranked = rankTeams(s);
  const val = (t: TeamState) =>
    s.game === 'subasta' ? money(t.cash + t.score)
      : s.game === 'preguntas' ? `${t.correct} correctas`
      : s.game === 'encuesta' ? `${t.correct} tableros`
      : s.game === 'precio' ? `${t.score} puntos`
      : `${t.correct} adivinadas`;
  return `Así van: ${ranked.map(t => `${t.name}, ${val(t)}`).join('; ')}.`;
};

const ACTION: Record<string, string> = { mimica: 'actuar', dibujo: 'dibujar' };

/* ---------- Narración por cambio de estado ---------- */

function narrate(p: PublicState, s: PublicState) {
  const entered = s.seq !== p.seq;
  const phaseIn = (ph: PublicState['phase']) => entered && s.phase === ph && p.phase !== ph;
  const g = s.game;

  // Cuenta regresiva: aviso a los 10 segundos y pitidos en los últimos 5
  const timed = s.phase === 'turn' && (g !== 'encuesta' || s.feud?.stage === 'play' || s.feud?.stage === 'steal');
  if (timed && s.countdown !== p.countdown && !entered) {
    if (g === 'subasta') {
      if (s.auction?.highTeam && s.countdown <= 3 && s.countdown >= 1) {
        say(['¡A la tercera!', '¡A la dos!', '¡A la una!'][s.countdown - 1], true);
      }
    } else if (s.countdown === 10) {
      sfx.warn();
      say('¡Quedan diez segundos!', true);
    } else if (s.countdown <= 5 && s.countdown >= 1) {
      sfx.countdown();
    } else if (s.countdown === 0) {
      sfx.timeUp();
    }
  }

  // Juego terminado / fin de ronda (común a todos)
  if (phaseIn('round_end')) {
    sfx.fanfare();
    const w = (s.prize?.winners?.length ? s.prize.winners : roundWinners(s, s.round)).map(id => nameOf(s, id));
    say(`¡Fin de la ronda ${s.round}! ${w.length ? (w.length > 1 ? `Empate entre ${list(w)}.` : `La gana ${w[0]}.`) : 'Nadie ganó esta ronda.'} ${w.length ? 'Toquen sortear en su celular para su premio.' : ''} ${standings(s)}`);
    return;
  }
  if (phaseIn('finished')) {
    sfx.fanfare();
    const w = winnersOf(s).map(t => t.name);
    say(`¡Se acabó el juego! ${w.length > 1 ? `Empate entre ${list(w)}` : `¡Ganó ${w[0]}!`}. ¡Felicidades! ${standings(s)}`);
    return;
  }

  // Premio sorteado
  const pd = p.prize?.draws ?? {}, sd = s.prize?.draws ?? {};
  for (const [id, n] of Object.entries(sd)) {
    if (n > 0 && pd[Number(id)] !== n) say(`${nameOf(s, Number(id))} se lleva el paquete número ${n}. ¡Vayan por él a la mesa!`);
  }

  if (g === 'subasta') return narrateSubasta(p, s, entered);
  if (g === 'encuesta') return narrateEncuesta(p, s, entered);

  const simul = isSimultaneous(g);
  const active = team(s, s.activeTeam);

  if (entered && s.phase === 'prep') {
    if (simul) {
      say(s.round !== p.round || p.phase === 'lobby' || p.phase === 'round_end'
        ? `Ronda ${s.round}: ${s.category ?? ''}. Todos los equipos juegan a la vez. Empiezan ${list(s.teams.slice(0, s.numTeams).map(t => `${memberName(t)} de ${t.name}`))}. ¡Prepárense!`
        : '¡Prepárense!');
    } else if (active) {
      const val = s.validatorTeam || validatorFor(s.activeTeam, s.numTeams);
      say(`Ronda ${s.round}: ${s.category ?? ''}. Le toca a ${active.name}. Empieza ${memberName(active)}. ${val ? `Valida ${nameOf(s, val)}.` : ''}`);
    }
    return;
  }

  if (entered && s.phase === 'turn') {
    if (g === 'preguntas' && s.question && s.itemCounter !== p.itemCounter) {
      sfx.flip();
      say(s.question.text.replace(/^\[Prueba\]\s*/, ''));
    } else if (g === 'precio' && s.price && s.itemCounter !== p.itemCounter) {
      sfx.flip();
      say(`¿Cuánto cuesta ${s.price.name}? ${s.price.unit}.`);
    } else if ((g === 'mimica' || g === 'dibujo') && active) {
      if (s.itemCounter !== p.itemCounter && p.phase === 'turn' && s.result) {
        if (s.result.correct) { sfx.correct(); say('¡Correcto!', true); }
        else if (s.result.kind === 'pass') { sfx.wrong(); say('Pasan. Veinte segundos más.', true); }
        else if (s.result.kind === 'timeout') { sfx.timeUp(); say('¡Se acabó el tiempo!', true); }
      } else if (p.phase !== 'turn') {
        sfx.flip();
        say(`¡A ${ACTION[g]}, ${memberName(active)}!`);
      }
    }
    return;
  }

  if (entered && s.phase === 'feedback' && (g === 'preguntas' || g === 'precio')) {
    const res = s.results ?? (s.result ? { [s.activeTeam]: s.result } : {});
    const ids = Object.keys(res).map(Number);
    if (g === 'preguntas') {
      const ok = ids.filter(id => res[id]?.correct).map(id => nameOf(s, id));
      if (ok.length) sfx.correct(); else sfx.wrong();
      const reveal = Object.values(res)[0]?.reveal ?? '';
      say(`La respuesta correcta es: ${reveal}. ${ok.length ? `Acertó ${list(ok)}.` : 'Nadie acertó.'}`);
    } else {
      const actual = Object.values(res)[0]?.actual;
      const best = ids.filter(id => res[id]?.guess != null).sort((a, b) => (res[b].points - res[a].points))[0];
      sfx.fanfare();
      say(`El precio es ${actual != null ? money(actual) : ''}. ${best ? `El más cercano: ${nameOf(s, best)}, con ${res[best].points} puntos.` : 'Nadie contestó.'}`);
    }
    return;
  }

  if (entered && s.phase === 'switch') {
    if (simul) say('Cambio de jugador. Pasen el celular.');
    else if (active) say(`Cambio. Pásale el celular a ${memberName(active)}.`);
  }
}

function narrateSubasta(p: PublicState, s: PublicState, entered: boolean) {
  const a = s.auction, pa = p.auction;
  if (entered && s.phase === 'prep' && a) {
    sfx.fanfare();
    const seen = a.visible.map(v => v.name);
    say(`Ronda ${s.round}, almacén ${s.itemInTurn} de ${s.itemsPerTurn}: ${a.unit}. ${a.hint.replace(/^\[Prueba\]\s*/, '')} Se alcanza a ver: ${list(seen)}${a.hidden ? `, y ${a.hidden} cajas cerradas` : ''}. Precio de salida: ${money(a.openingBid)}.`);
    return;
  }
  if (entered && s.phase === 'turn' && p.phase === 'prep') {
    sfx.buzz();
    say('¡Empieza la subasta! Pujen desde el celular.', true);
    return;
  }
  if (s.phase === 'turn' && a && pa && a.highBid !== pa.highBid && a.highTeam) {
    sfx.buzz();
    say(`${nameOf(s, a.highTeam)}, ${money(a.highBid)}.`, true);
    return;
  }
  if (entered && s.phase === 'feedback' && a) {
    const r = s.result;
    if (!a.highTeam) { sfx.wrong(); say(`Nadie pujó. El almacén valía ${money(a.total ?? 0)}.`, true); return; }
    const profit = r?.points ?? 0;
    if (profit >= 0) sfx.correct(); else sfx.wrong();
    say(`¡Vendido a ${nameOf(s, a.highTeam)} por ${money(a.highBid)}! Adentro había ${money(a.total ?? 0)}. ${profit >= 0 ? `Ganancia de ${money(profit)}.` : `Perdieron ${money(-profit)}.`}`, true);
  }
}

function narrateEncuesta(p: PublicState, s: PublicState, entered: boolean) {
  const f = s.feud, pf = p.feud;
  if (!f) return;
  if (entered && s.phase === 'prep') {
    const reps = Object.entries(f.reps).map(([id, n]) => `${n} de ${nameOf(s, Number(id))}`);
    say(`Tablero ${f.board} de ${f.boardsPerRound}${f.multiplier > 1 ? ', puntos dobles' : ''}. Pasan al frente ${list(reps)}. Le preguntamos a cien personas: ${f.question.replace(/^\[Prueba\]\s*/, '')}`);
    return;
  }
  if (entered && s.phase === 'turn' && f.stage === 'buzz' && pf?.stage !== 'buzz') {
    say('¡Botón listo! El primero en tocarlo se queda con el tablero.', true);
    return;
  }
  if (pf && f.stage === 'play' && pf.stage === 'buzz' && f.control) {
    say(`¡${nameOf(s, f.control)} tocó primero! Escribe la respuesta ${f.speaker}.`, true);
    return;
  }
  if (f.last && f.last.key !== pf?.last?.key) {
    const l = f.last;
    const txt = l.verdict === 'correct' ? `¡${f.answers[l.idx]?.text ?? 'Correcto'}! Está en el tablero.`
      : l.verdict === 'repeat' ? 'Esa ya salió.'
      : l.verdict === 'timeout' ? '¡Se acabó el tiempo!'
      : l.verdict === 'retry' ? 'Vuelvan a mandarla.'
      : `${l.heard}... ¡No está en el tablero!`;
    say(txt, true);
  }
  if (pf && f.stage === 'steal' && pf.stage !== 'steal') {
    say(`¡Tres tachas! ${nameOf(s, f.turnTeam)} tiene una sola oportunidad para robar los puntos.`);
    return;
  }
  if (entered && s.phase === 'switch') {
    say(`Cambio. Contesta ${f.speaker}.`);
    return;
  }
  if (entered && s.phase === 'feedback' && f.winner) {
    say(`${nameOf(s, f.winner)} se lleva ${f.won} puntos. Así van: ${s.teams.slice(0, s.numTeams).map(t => `${t.name}, ${t.correct} tableros`).join('; ')}.`);
  }
}

/** Narra el juego de la pantalla principal mientras está montado. */
export function useNarrator(s: PublicState) {
  const prev = useRef<PublicState | null>(null);
  useEffect(() => {
    const p = prev.current;
    prev.current = s;
    if (!p || p.sessionId !== s.sessionId || p.game !== s.game) return;
    try { narrate(p, s); } catch { /* que la voz nunca rompa el juego */ }
  }, [s]);
  useEffect(() => { preload(); return () => stopVoice(); }, []);
}
