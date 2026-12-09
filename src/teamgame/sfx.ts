// Efectos de sonido sintetizados con Web Audio (no necesitan archivos).
let ctx: AudioContext | null = null;
const ac = () => {
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
};

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.25, slideTo?: number) {
  const c = ac();
  const t0 = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

/** Contexto de audio compartido (la voz del presentador también suena por aquí). */
export const audioCtx = () => ac();

export const sfx = {
  /** Respuesta correcta: campanazo. */
  correct() {
    try {
      tone(880, 0, 0.9, 'triangle', 0.3);
      tone(1320, 0, 0.9, 'sine', 0.15);
      tone(1760, 0.12, 0.8, 'sine', 0.1);
    } catch { /* sin audio */ }
  },
  /** Tacha: zumbido grave. */
  wrong() {
    try {
      tone(140, 0, 0.75, 'sawtooth', 0.22);
      tone(147, 0, 0.75, 'square', 0.12);
    } catch { /* sin audio */ }
  },
  /** Alguien tocó el botón. */
  buzz() {
    try {
      tone(520, 0, 0.12, 'square', 0.18);
      tone(780, 0.1, 0.25, 'square', 0.18);
    } catch { /* sin audio */ }
  },
  /** Aparece el tablero / se llevan los puntos. */
  fanfare() {
    try {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.45, 'triangle', 0.22));
    } catch { /* sin audio */ }
  },
  /** Clic de la ruleta al girar. */
  tick() {
    try { tone(1900, 0, 0.035, 'square', 0.04); } catch { /* sin audio */ }
  },
  /** Quedan 10 segundos: dos campanadas. */
  warn() {
    try { tone(988, 0, 0.18, 'square', 0.12); tone(988, 0.22, 0.18, 'square', 0.12); } catch { /* sin audio */ }
  },
  /** Últimos segundos: pitido corto. */
  countdown() {
    try { tone(1320, 0, 0.09, 'square', 0.1); } catch { /* sin audio */ }
  },
  /** Se acabó el tiempo. */
  timeUp() {
    try { tone(440, 0, 0.9, 'sawtooth', 0.18, 220); } catch { /* sin audio */ }
  },
  /** Se destapa una respuesta que nadie dijo. */
  flip() {
    try { tone(660, 0, 0.25, 'sine', 0.12, 990); } catch { /* sin audio */ }
  },
};
