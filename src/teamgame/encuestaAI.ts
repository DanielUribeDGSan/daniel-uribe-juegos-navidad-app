// IA de "La Encuesta" (OpenAI). La usa solo la pantalla principal: los celulares nunca ven la llave.
//   - transcribe(): convierte en texto lo que dijo el jugador (audio grabado en el celular)
//   - judgeAnswer(): decide si lo que dijo está en el tablero (o es lo mismo / está relacionado)
//   - generateBoards(): inventa tableros nuevos
// Si no hay llave o falla la red se usa una comparación local de texto.
import type { BoardDef, BoardRow } from '../data/encuesta_boards';

const KEY = (import.meta.env.OPEN_IA || '').trim();
export const AI_MODEL = (import.meta.env.OPEN_IA_MODEL || 'gpt-6-luna').trim();
const TRANSCRIBE_MODEL = (import.meta.env.OPEN_IA_TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe').trim();
const API = 'https://api.openai.com/v1';

export const hasAI = () => KEY.length > 0;

/* ---------- Comparación local ---------- */

const STOP = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'a', 'en', 'y', 'o', 'que', 'se', 'su', 'sus', 'mi', 'mis', 'con', 'por', 'para', 'lo', 'le', 'les', 'es', 'pues', 'este', 'esta', 'eh', 'mmm', 'ah']);

export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();

const stem = (w: string) => w.replace(/(es|s)$/, '');
const words = (s: string) => normalize(s).split(' ').filter(w => w && !STOP.has(w)).map(stem);

/** Busca la respuesta por texto (exacto, sinónimos o todas las palabras clave). -1 si no la encuentra. */
export function localMatch(heard: string, rows: BoardRow[]): number {
  const h = words(heard);
  if (!h.length) return -1;
  const hs = h.join(' ');
  for (let i = 0; i < rows.length; i++) {
    const [text, , aliases] = rows[i];
    const options = [text, ...(aliases ? aliases.split('|') : [])];
    for (const opt of options) {
      const o = words(opt);
      if (!o.length) continue;
      const os = o.join(' ');
      if (os === hs) return i;
      // todas las palabras de la opción aparecen en lo que dijeron ("pues el pavo" → "pavo")
      if (o.every(w => h.includes(w)) && h.length <= o.length + 3) return i;
    }
  }
  return -1;
}

/* ---------- OpenAI ---------- */

async function chatJSON<T>(system: string, user: string, timeoutMs = 25000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API}/chat/completions`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: AI_MODEL,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    return JSON.parse(data.choices?.[0]?.message?.content || '{}') as T;
  } finally {
    clearTimeout(timer);
  }
}

const b64ToBlob = (b64: string, mime: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
};

const extFor = (mime: string) =>
  mime.includes('mp4') || mime.includes('m4a') || mime.includes('aac') ? 'm4a'
    : mime.includes('ogg') ? 'ogg' : mime.includes('wav') ? 'wav' : mime.includes('mpeg') ? 'mp3' : 'webm';

/** Audio (base64) → texto en español. */
export async function transcribe(b64: string, mime: string, question: string): Promise<string> {
  if (!hasAI()) throw new Error('Falta la variable OPEN_IA en el .env');
  const cleanMime = mime.split(';')[0] || 'audio/webm';
  const form = new FormData();
  form.append('file', b64ToBlob(b64, cleanMime), `respuesta.${extFor(cleanMime)}`);
  form.append('model', TRANSCRIBE_MODEL);
  form.append('language', 'es');
  form.append('prompt', `Concurso familiar mexicano. Pregunta: "${question}". El concursante contesta con una palabra o frase corta.`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(`${API}/audio/transcriptions`, {
      method: 'POST', signal: ctrl.signal, headers: { Authorization: `Bearer ${KEY}` }, body: form,
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    return String(data.text || '').trim();
  } finally {
    clearTimeout(timer);
  }
}

const JUDGE_SYSTEM = `Eres el juez de un concurso familiar mexicano de encuestas ("le preguntamos a 100 personas...").
Te doy la pregunta, la lista numerada de respuestas del tablero y lo que dijo el concursante (puede venir de reconocimiento de voz, con errores de ortografía o palabras de relleno).
Decide a cuál respuesta del tablero corresponde lo que dijo.
Acepta como correcta: la misma respuesta, sinónimos, singular/plural, regionalismos mexicanos, errores de transcripción que suenan parecido, una forma más específica o más general que claramente significa lo mismo (p. ej. "hacer ruido con la nariz" = "Roncar", "chamarra" = "Abrigo").
No aceptes respuestas que solo están vagamente relacionadas, que son de otra categoría o que mezclan varias cosas sin decidirse.
Si coincide con varias, elige la más cercana. Responde SOLO JSON: {"match": <número de la respuesta o -1>, "reason": "<explicación breve en español, máximo 12 palabras>"}`;

export interface Judgement { idx: number; reason: string; source: 'ia' | 'local' }

/** ¿Lo que dijeron está en el tablero? Devuelve el índice (0..n-1) o -1. */
export async function judgeAnswer(question: string, rows: BoardRow[], heard: string): Promise<Judgement> {
  const local = localMatch(heard, rows);
  if (local >= 0) return { idx: local, reason: 'Coincide con el tablero', source: 'local' };
  if (!hasAI()) return { idx: -1, reason: 'No está en el tablero', source: 'local' };
  const list = rows.map(([t], i) => `${i + 1}. ${t}`).join('\n');
  const out = await chatJSON<{ match?: number; reason?: string }>(
    JUDGE_SYSTEM,
    `Pregunta: ${question}\nRespuestas del tablero:\n${list}\n\nEl concursante dijo: "${heard}"`,
  );
  const n = Number(out.match);
  const idx = Number.isInteger(n) && n >= 1 && n <= rows.length ? n - 1 : -1;
  return { idx, reason: String(out.reason || (idx >= 0 ? 'Está en el tablero' : 'No está en el tablero')).slice(0, 90), source: 'ia' };
}

const GEN_SYSTEM = `Creas tableros para un concurso familiar mexicano de encuestas, estilo "le preguntamos a 100 personas".
Cada tablero: una pregunta corta y divertida para toda la familia (sin groserías fuertes) y EXACTAMENTE 7 respuestas cortas (1 a 4 palabras) que dirían mexicanos comunes, ordenadas de la más popular a la menos popular.
Los puntos son enteros, van bajando, el primero entre 25 y 45, el último al menos 2, y la suma de los 7 entre 85 y 100.
Incluye para cada respuesta 1 a 3 sinónimos o formas comunes de decirla.
Responde SOLO JSON: {"boards":[{"q":"...","a":[["respuesta", puntos, "sinonimo1|sinonimo2"], ...]}]}`;

/** Inventa `count` tableros nuevos. Si `theme` viene, todos van de ese tema. */
export async function generateBoards(count: number, theme: string, avoid: string[]): Promise<BoardDef[]> {
  if (!hasAI()) throw new Error('Falta la variable OPEN_IA en el .env');
  const out = await chatJSON<{ boards?: BoardDef[] }>(
    GEN_SYSTEM,
    `Crea ${count} tableros distintos${theme ? ` sobre el tema: ${theme}` : ' de temas variados (Navidad, familia, comida mexicana, vida diaria)'}.\nNo repitas estas preguntas: ${avoid.slice(0, 40).join(' / ')}`,
    90000,
  );
  const boards = (out.boards || [])
    .map(b => ({
      q: String(b?.q || '').trim(),
      a: (Array.isArray(b?.a) ? b.a : [])
        .map(r => [String(r?.[0] || '').trim(), Math.max(1, Math.round(Number(r?.[1]) || 0)), String(r?.[2] || '')] as BoardRow)
        .filter(r => r[0])
        .sort((x, y) => y[1] - x[1])
        .slice(0, 7),
    }))
    .filter(b => b.q && b.a.length >= 5);
  if (!boards.length) throw new Error('La IA no regresó tableros');
  return boards;
}
