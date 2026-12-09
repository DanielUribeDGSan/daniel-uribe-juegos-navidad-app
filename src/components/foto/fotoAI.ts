// Juez de "Foto navideña" (OpenAI con visión). Recibe las fotos numeradas y SIN nombres.
import { AI_MODEL, hasAI } from '../../teamgame/encuestaAI';

const KEY = (import.meta.env.OPEN_IA || '').trim();
const API = 'https://api.openai.com/v1';
const SIDE = 768; // tamaño con el que se le mandan las fotos a la IA

export { hasAI };

export interface Verdict {
  ranking: { photo: number; reason: string }[]; // photo = índice (1-based) de la lista enviada
  comment: string;
}

/** Descarga la foto y la reduce a un JPEG pequeño (data URL). */
async function shrink(url: string): Promise<string> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  await img.decode();
  const scale = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

const SYSTEM = `Eres el juez de un concurso familiar de Navidad llamado "Foto navideña".
Cada invitado tomó UNA foto con su celular. Debes elegir las 3 fotos más bonitas.

Juzga SOLO qué tan bonita y lograda es la foto como imagen:
- composición y encuadre, uso de la luz y el color
- creatividad, originalidad e idea
- emoción, momento capturado, ambiente o espíritu navideño
NO tomes en cuenta la calidad técnica: ignora resolución, nitidez, ruido, desenfoque leve o que la cámara del celular sea mejor o peor.
Si una foto es una pantalla, una foto de otra foto o está totalmente negra, ponla al final.

Responde en español de México, en tono cálido y divertido, con este JSON:
{"ranking":[{"photo":<número de foto>,"reason":"<una frase corta de por qué>"}, ... (3 elementos: 1.º, 2.º y 3.º lugar)],
 "comment":"<una frase general sobre todas las fotos>"}
Si hay menos de 3 fotos, el ranking tiene tantas como fotos haya.`;

/** Pide a la IA el 1.º, 2.º y 3.º lugar. Lanza error si no hay llave o falla. */
export async function judgePhotos(urls: string[]): Promise<Verdict> {
  if (!hasAI()) throw new Error('Falta la llave OPEN_IA en el archivo .env');
  const images = await Promise.all(urls.map(shrink));

  const content: unknown[] = [{ type: 'text', text: `Hay ${urls.length} fotos. Cada imagen va precedida de su número.` }];
  images.forEach((dataUrl, i) => {
    content.push({ type: 'text', text: `Foto ${i + 1}:` });
    content.push({ type: 'image_url', image_url: { url: dataUrl, detail: 'low' } });
  });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 90000);
  try {
    const res = await fetch(`${API}/chat/completions`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: AI_MODEL,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content }],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `Error ${res.status}`);
    const out = JSON.parse(data.choices?.[0]?.message?.content || '{}') as Partial<Verdict>;
    const seen = new Set<number>();
    const ranking = (out.ranking || [])
      .map(r => ({ photo: Math.round(Number(r.photo)), reason: String(r.reason || '').trim() }))
      .filter(r => r.photo >= 1 && r.photo <= urls.length && !seen.has(r.photo) && seen.add(r.photo))
      .slice(0, 3);
    if (!ranking.length) throw new Error('La IA no regresó un resultado válido');
    return { ranking, comment: String(out.comment || '').trim() };
  } finally {
    clearTimeout(timer);
  }
}
