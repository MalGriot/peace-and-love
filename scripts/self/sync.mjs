// Self: refresh journal/self/snapshot.json from the source Google Docs.
// The page reads the docs live on every visit; this snapshot is only the
// fallback when Google is slow or unreachable. Run: node scripts/self/sync.mjs
// Keeps the previous text for any doc that fails, so a bad fetch never
// empties the archive.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = path.join(ROOT, 'journal/self');
const { parseDoc } = require(path.join(DIR, 'self-parse.js'));
const sources = JSON.parse(readFileSync(path.join(DIR, 'sources.json'), 'utf8'));
const snapFile = path.join(DIR, 'snapshot.json');
const prev = existsSync(snapFile) ? JSON.parse(readFileSync(snapFile, 'utf8')) : { docs: [] };
const ID = /^[A-Za-z0-9_-]{20,80}$/;

const docs = [];
let changed = false;
for (const d of sources.docs) {
  if (!ID.test(d.id)) { console.error('skipping bad doc id', d.id); continue; }
  const old = prev.docs.find((p) => p.id === d.id);
  try {
    const res = await fetch(`https://docs.google.com/document/d/${d.id}/export?format=txt`, { redirect: 'follow', signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    if (/<html/i.test(text.slice(0, 400))) throw new Error('got a web page, is the doc still link-shared?');
    if (!parseDoc(text, 'x').length) throw new Error('empty export');
    if (!old || old.text !== text) changed = true;
    docs.push({ id: d.id, name: d.name, text });
    console.log(`${d.name}: ${parseDoc(text, 'x').length} fragments`);
  } catch (e) {
    console.error(`${d.name}: fetch failed (${e.message}), keeping previous text`);
    if (old) docs.push(old);
  }
}
if (changed || docs.length !== prev.docs.length) {
  writeFileSync(snapFile, JSON.stringify({ fetched: new Date().toISOString(), docs }, null, 1) + '\n');
  console.log('snapshot updated');
} else console.log('snapshot unchanged');
