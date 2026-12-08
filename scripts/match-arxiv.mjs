#!/usr/bin/env node
/**
 * Finds arXiv preprints for program papers and writes assets/data/arxiv.json:
 *   { "<paperId>": { "id": "2603.20189", "title": "…" } }
 *
 * A match needs a near-identical title AND at least one shared author surname.
 * Progress is saved as it goes; re-running only checks papers not yet matched
 * (pass --retry-misses to re-check earlier misses, e.g. a week later).
 * arXiv asks for at most one API request every 3 seconds.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const programPath = path.join(root, 'assets', 'data', 'program.json');
const outPath = path.join(root, 'assets', 'data', 'arxiv.json');
const statePath = path.join(root, 'scripts', '.arxiv-checked.json');
const retryMisses = process.argv.includes('--retry-misses');
const DELAY_MS = 3100;

const program = JSON.parse(await readFile(programPath, 'utf8'));
const matches = JSON.parse(await readFile(outPath, 'utf8').catch(() => '{}'));
const checked = new Set(retryMisses ? [] : JSON.parse(await readFile(statePath, 'utf8').catch(() => '[]')));

const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\$[^$]*\$/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const words = (s) => norm(s).split(' ').filter(Boolean);
const surname = (indexName) => norm(indexName.split(',')[0]).split(' ').pop();

/** Similarity of two titles: token Dice coefficient. */
function titleSimilarity(a, b) {
  const A = words(a);
  const B = words(b);
  const setB = new Set(B);
  const common = A.filter((w) => setB.has(w)).length;
  return (2 * common) / (A.length + B.length || 1);
}

const decode = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

function parseFeed(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: /<id>https?:\/\/arxiv\.org\/abs\/([^<]+?)(v\d+)?<\/id>/.exec(e)?.[1],
    title: decode((/<title>([\s\S]*?)<\/title>/.exec(e)?.[1] ?? '').replace(/\s+/g, ' ').trim()),
    authors: [...e.matchAll(/<name>([^<]+)<\/name>/g)].map((m) => norm(decode(m[1])).split(' ').pop()),
  }));
}

async function query(searchQuery) {
  const url = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(searchQuery)}&max_results=5`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'CDC2026-App/1.0 (conference program app)' },
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) return parseFeed(await res.text());
      if (res.status !== 429 && res.status < 500) return [];
    } catch {
      // network hiccup: retry
    }
    await new Promise((r) => setTimeout(r, DELAY_MS * (attempt + 2)));
  }
  return [];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function pickMatch(paper, entries) {
  const ours = new Set(paper.authors.map((a) => surname(program.authors[a.a]?.n ?? '')).filter(Boolean));
  let best = null;
  for (const e of entries) {
    if (!e.id) continue;
    const sim = titleSimilarity(paper.title, e.title);
    const sharedAuthor = e.authors.some((s) => ours.has(s));
    if (sim >= 0.88 && sharedAuthor && (!best || sim > best.sim)) best = { ...e, sim };
  }
  return best;
}

// Paper ids are slot positions (e.g. thbt18_05), so a paper that moves takes a new id.
// Re-key stored matches by title so a moved paper keeps its preprint and the slot's
// new occupant doesn't inherit the wrong one.
{
  const byTitle = new Map(program.papers.map((p) => [norm(p.title), p.id]));
  const titleOf = new Map(program.papers.map((p) => [p.id, p.title]));
  let moved = 0;
  let dropped = 0;
  const stale = Object.entries(matches).filter(
    ([id, m]) => !(titleOf.has(id) && titleSimilarity(titleOf.get(id), m.title) >= 0.88),
  );
  for (const [id] of stale) delete matches[id];
  for (const [, m] of stale) {
    const newId = [...byTitle].find(([t]) => titleSimilarity(t, m.title) >= 0.88)?.[1];
    if (newId && !matches[newId]) {
      matches[newId] = m;
      moved++;
    } else dropped++;
  }
  if (moved || dropped) {
    console.log(`Re-keyed ${moved} moved papers, dropped ${dropped} stale matches.`);
    await writeFile(outPath, JSON.stringify(matches));
  }
}

const todo = program.papers.filter((p) => !matches[p.id] && !checked.has(p.id) && p.title.length > 12);
console.log(`${Object.keys(matches).length} matched already; checking ${todo.length} papers (~${Math.ceil((todo.length * DELAY_MS * 1.3) / 60000)} min)`);

let found = 0;
for (const [i, paper] of todo.entries()) {
  const phrase = words(paper.title).join(' ');
  let entries = await query(`ti:"${phrase}"`);
  let hit = pickMatch(paper, entries);
  if (!hit) {
    // Fallback: significant title words + an author surname (handles LaTeX/punctuation differences).
    await sleep(DELAY_MS);
    const key = words(paper.title).filter((w) => w.length > 3).slice(0, 7);
    const au = surname(program.authors[paper.authors.at(-1)?.a ?? paper.authors[0]?.a]?.n ?? '');
    if (key.length >= 3 && au) {
      entries = await query(`${key.map((w) => `ti:${w}`).join(' AND ')} AND au:${au}`);
      hit = pickMatch(paper, entries);
    }
  }
  if (hit) {
    matches[paper.id] = { id: hit.id, title: hit.title };
    found++;
  }
  checked.add(paper.id);
  if ((i + 1) % 10 === 0 || i === todo.length - 1) {
    await writeFile(outPath, JSON.stringify(matches));
    await writeFile(statePath, JSON.stringify([...checked]));
    console.log(`${i + 1}/${todo.length} checked · ${found} new matches · ${Object.keys(matches).length} total`);
  }
  await sleep(DELAY_MS);
}
await writeFile(outPath, JSON.stringify(matches));
await writeFile(statePath, JSON.stringify([...checked]));
console.log(`Done: ${Object.keys(matches).length} papers have arXiv versions.`);
