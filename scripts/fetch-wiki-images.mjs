// Baja fotos desde Wikipedia (imagen principal del artículo) para los juegos con fotos.
// Uso:
//   node scripts/fetch-wiki-images.mjs precio    → Atínale al precio
//   node scripts/fetch-wiki-images.mjs subasta   → Subasta de almacenes
//   agrega --force para volver a bajar todas.
// Si cambias el artículo de Wikipedia de un artículo, la foto se vuelve a bajar sola.
// Las fotos que ya no se usan se borran. En macOS se reducen a 440 px con `sips`.
import { readFile, writeFile, mkdir, access, readdir, unlink } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (p, fallback) => { try { return JSON.parse(await readFile(path.join(root, p), 'utf8')); } catch { return fallback; } };

const DATASETS = {
  precio: {
    out: 'public/assets/precio',
    map: 'src/data/precio_images.json',
    sources: 'scripts/precio_sources.json',
    items: async () => {
      const data = await readJson('src/data/precio_items.json', {});
      return Object.entries(data).filter(([k]) => !k.startsWith('_')).flatMap(([, rows]) => rows.map(([name, , , wiki]) => ({ name, wiki })));
    },
  },
  subasta: {
    out: 'public/assets/subasta',
    map: 'src/data/subasta_images.json',
    sources: 'scripts/subasta_sources.json',
    items: async () => {
      const data = await readJson('src/data/subasta_units.json', { units: [] });
      return data.units.flatMap(u => u.items.map(([name, , , wiki]) => ({ name, wiki })));
    },
  },
};

const which = process.argv[2];
const ds = DATASETS[which];
if (!ds) { console.log(`Uso: node scripts/fetch-wiki-images.mjs ${Object.keys(DATASETS).join('|')} [--force]`); process.exit(1); }
const force = process.argv.includes('--force');
const UA = 'JuegosNavidadFamilia/1.0 (uso personal)';

export const slugify = s =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const outDir = path.join(root, ds.out);
const map = await readJson(ds.map, {});
const sources = await readJson(ds.sources, {});
await mkdir(outDir, { recursive: true });

const exists = p => access(p).then(() => true, () => false);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const run = promisify(execFile);

/** Busca la imagen principal de hasta 50 artículos por consulta. */
async function thumbsFor(titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=480&pilimit=50&titles=${encodeURIComponent(batch.join('|'))}`;
    const json = await (await fetch(url, { headers: { 'User-Agent': UA } })).json();
    const alias = {};
    for (const r of [...(json.query?.normalized ?? []), ...(json.query?.redirects ?? [])]) alias[r.from] = r.to;
    const byTitle = {};
    for (const pg of Object.values(json.query?.pages ?? {})) if (pg.thumbnail) byTitle[pg.title] = pg.thumbnail.source;
    for (const t of batch) {
      let k = t;
      for (let n = 0; n < 3 && alias[k]; n++) k = alias[k];
      out[t] = byTitle[k] ?? null;
    }
    await sleep(1000);
  }
  return out;
}

async function download(src, dest) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(src, { headers: { 'User-Agent': UA } });
    if (res.ok) { await writeFile(dest, Buffer.from(await res.arrayBuffer())); return true; }
    if (res.status !== 429) return false;
    await sleep(3000 * (attempt + 1));
  }
  return false;
}

const items = await ds.items();
const todo = [];
for (const { name, wiki } of items) {
  const slug = slugify(name);
  const same = sources[slug] === undefined || sources[slug] === wiki;
  if (!force && same && map[slug] && await exists(path.join(outDir, map[slug]))) { sources[slug] = wiki; continue; }
  todo.push({ name, wiki, slug });
}
const thumbs = await thumbsFor([...new Set(todo.map(t => t.wiki))]);
const missing = [];
for (const { name, wiki, slug } of todo) {
  const src = thumbs[wiki];
  if (!src) { missing.push(`${name} (${wiki})`); continue; }
  const ext = (src.match(/\.(jpe?g|png|gif|webp)(?:$|\?)/i)?.[1] ?? 'jpg').toLowerCase().replace('jpeg', 'jpg');
  const file = `${slug}.${ext}`;
  const dest = path.join(outDir, file);
  if (await download(src, dest)) {
    if (process.platform === 'darwin') await run('sips', ['-Z', '440', dest]).catch(() => {});
    if (map[slug] && map[slug] !== file) await unlink(path.join(outDir, map[slug])).catch(() => {});
    map[slug] = file; sources[slug] = wiki; console.log('ok', name);
  } else missing.push(`${name} (descarga)`);
  await sleep(700);
}

// Quitar artículos que ya no existen y sus fotos
const live = new Set(items.map(i => slugify(i.name)));
for (const slug of Object.keys(map)) if (!live.has(slug)) { delete map[slug]; delete sources[slug]; }
const keep = new Set(Object.values(map));
for (const f of await readdir(outDir)) if (!keep.has(f)) { await unlink(path.join(outDir, f)); console.log('borrada', f); }

const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(path.join(root, ds.map), JSON.stringify(sorted(map), null, 2) + '\n');
await writeFile(path.join(root, ds.sources), JSON.stringify(sorted(sources), null, 2) + '\n');
console.log(`\n${Object.keys(map).length} fotos.`);
if (missing.length) console.log('Sin foto:\n  ' + missing.join('\n  '));
