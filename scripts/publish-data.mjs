#!/usr/bin/env node
/**
 * Prepares the live data that phones download, or just checks it.
 *
 *   node scripts/publish-data.mjs --check          # validate info.json (and program/arxiv); exit 1 on problems
 *   node scripts/publish-data.mjs --out ./site/data  # validate, then write the publishable files
 *
 * Output: program.json, info.json, arxiv.json and version.json (a tiny manifest the
 * app polls so it only downloads what changed).
 *
 * `updatedAt` in the published info.json is stamped automatically: it becomes the later of
 * the value in the file and the time of the last git commit that touched info.json.
 * Editors never need to bump it by hand (bumping it still works).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const dataDir = path.join(root, 'assets', 'data');
const args = process.argv.slice(2);
const outDir = args.includes('--out') ? path.resolve(args[args.indexOf('--out') + 1]) : null;

const problems = [];
const problem = (where, msg) => problems.push(`${where}: ${msg}`);

async function readJson(name) {
  const text = await readFile(path.join(dataDir, name), 'utf8');
  try {
    return { text, data: JSON.parse(text) };
  } catch (e) {
    // Point at the line, since that's what someone editing on GitHub needs.
    const pos = Number(/position (\d+)/.exec(e.message)?.[1]);
    const line = Number.isFinite(pos) ? text.slice(0, pos).split('\n').length : null;
    problem(name, `not valid JSON${line ? ` (around line ${line})` : ''}: ${e.message}. Common causes: a missing comma, a trailing comma, or a straight quote " inside text (use “ ” or \\").`);
    return { text, data: null };
  }
}

const isStr = (v) => typeof v === 'string';
const isDate = (v) => isStr(v) && !Number.isNaN(Date.parse(v));
const isHHMM = (v) => isStr(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isDay = (v) => isStr(v) && /^2026-12-(1[0-9]|2[0-1])$/.test(v);

function checkArray(where, v, eachFn) {
  if (!Array.isArray(v)) return problem(where, 'must be a list [ … ]');
  v.forEach((item, i) => {
    if (!item || typeof item !== 'object') return problem(`${where}[${i}]`, 'must be an object { … }');
    eachFn?.(item, `${where}[${i}]`);
  });
}

function requireStrings(item, where, keys) {
  for (const k of keys) if (!isStr(item[k]) || !item[k].trim()) problem(where, `"${k}" is missing or empty`);
}

function uniqueIds(where, list) {
  if (!Array.isArray(list)) return;
  const seen = new Set();
  for (const item of list) {
    if (item?.id && seen.has(item.id)) problem(where, `id "${item.id}" is used twice; every id must be unique`);
    seen.add(item?.id);
  }
}

function validateInfo(info) {
  const w = 'info.json';
  if (!isDate(info.updatedAt)) problem(w, '"updatedAt" must be a date like "2026-12-14T08:00:00-10:00"');
  if (typeof info.version !== 'number') problem(w, '"version" must be a number');

  checkArray(`${w} → announcements`, info.announcements, (a, where) => {
    requireStrings(a, where, ['id', 'title', 'body']);
    if (a.level !== undefined && !['info', 'important'].includes(a.level)) problem(where, '"level" must be "info" or "important"');
    if (a.postedAt !== undefined && !isDate(a.postedAt)) problem(where, '"postedAt" must be a date like "2026-12-14T08:00:00-10:00"');
  });
  uniqueIds(`${w} → announcements`, info.announcements);

  const wifi = info.wifi;
  if (!wifi || typeof wifi !== 'object') problem(`${w} → wifi`, 'must be an object { "network": …, "password": …, "note": … }');
  else {
    for (const k of ['network', 'password']) {
      if (wifi[k] !== null && !isStr(wifi[k])) problem(`${w} → wifi`, `"${k}" must be text in quotes, or null`);
    }
    if (!isStr(wifi.note)) problem(`${w} → wifi`, '"note" must be text');
  }

  checkArray(`${w} → events`, info.events, (e, where) => {
    requireStrings(e, where, ['id', 'title', 'location']);
    if (!isDay(e.day)) problem(where, `"day" must be a conference date like "2026-12-15" (got ${JSON.stringify(e.day)})`);
    if (!isHHMM(e.start)) problem(where, `"start" must be 24-hour HH:MM Honolulu time (got ${JSON.stringify(e.start)})`);
    if (!isHHMM(e.end)) problem(where, `"end" must be 24-hour HH:MM Honolulu time (got ${JSON.stringify(e.end)})`);
    if (isHHMM(e.start) && isHHMM(e.end) && e.end <= e.start) problem(where, '"end" must be after "start"');
    if (!['social', 'break', 'meal', 'outreach', 'ceremony', 'special'].includes(e.kind)) {
      problem(where, '"kind" must be one of social, break, meal, outreach, ceremony, special');
    }
  });
  uniqueIds(`${w} → events`, info.events);

  if (!info.venue || typeof info.venue !== 'object') problem(`${w} → venue`, 'is missing');
  else checkArray(`${w} → venue.rooms`, info.venue.rooms, (r, where) => requireStrings(r, where, ['name', 'building']));

  for (const k of ['plenaries', 'committee', 'programCommittee', 'sponsors', 'places', 'explore']) checkArray(`${w} → ${k}`, info[k]);
  if (!info.conference || typeof info.conference !== 'object') problem(`${w} → conference`, 'is missing');
  if (!info.travel || typeof info.travel !== 'object') problem(`${w} → travel`, 'is missing');

  if (info.sessionTypeNotes !== undefined) {
    if (!info.sessionTypeNotes || typeof info.sessionTypeNotes !== 'object' || Array.isArray(info.sessionTypeNotes)) {
      problem(`${w} → sessionTypeNotes`, 'must be an object like { "HT Session": "…" }');
    } else {
      for (const [k, v] of Object.entries(info.sessionTypeNotes)) if (!isStr(v)) problem(`${w} → sessionTypeNotes`, `"${k}" must be text`);
    }
  }
  if (info.photoOptOut !== undefined && !(Array.isArray(info.photoOptOut) && info.photoOptOut.every(isStr))) {
    problem(`${w} → photoOptOut`, 'must be a list of author ids in quotes, e.g. ["12345"]');
  }
}

function validateProgram(p) {
  if (!p?.meta?.hash || !p?.meta?.generatedAt) problem('program.json', 'missing meta.hash / meta.generatedAt');
  if (!Array.isArray(p?.sessions) || p.sessions.length < 200) problem('program.json', 'has too few sessions');
  if (!Array.isArray(p?.papers) || p.papers.length < 1400) problem('program.json', 'has too few papers');
}

/** Later of the file's updatedAt and the last commit touching info.json. */
function stampUpdatedAt(info) {
  let committed = null;
  try {
    committed = execFileSync('git', ['log', '-1', '--format=%cI', '--', 'assets/data/info.json'], { cwd: root, encoding: 'utf8' }).trim() || null;
  } catch {
    // no git (e.g. a plain copy): keep the file's value
  }
  if (committed && (!isDate(info.updatedAt) || Date.parse(committed) > Date.parse(info.updatedAt))) {
    return { ...info, updatedAt: committed };
  }
  return info;
}

const sha = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);

const info = await readJson('info.json');
const program = await readJson('program.json');
const arxiv = await readJson('arxiv.json');
if (info.data) validateInfo(info.data);
if (program.data) validateProgram(program.data);
if (arxiv.data && (typeof arxiv.data !== 'object' || Array.isArray(arxiv.data))) problem('arxiv.json', 'must be an object');

if (problems.length) {
  console.error(`✗ Not publishing. Fix ${problems.length === 1 ? 'this' : `these ${problems.length} problems`} and commit again:\n`);
  for (const p of problems) console.error(`  • ${p}`);
  console.error('\nPhones keep showing the last good version until then.');
  process.exit(1);
}

const stamped = stampUpdatedAt(info.data);
console.log(`✓ info.json is valid (updatedAt ${stamped.updatedAt}); program ${program.data.meta.hash}; ${Object.keys(arxiv.data).length} arXiv links`);

if (outDir) {
  const infoText = JSON.stringify(stamped);
  const manifest = {
    program: { hash: program.data.meta.hash, generatedAt: program.data.meta.generatedAt },
    info: { updatedAt: stamped.updatedAt },
    arxiv: { count: Object.keys(arxiv.data).length, hash: sha(arxiv.text) },
  };
  await mkdir(outDir, { recursive: true });
  await Promise.all([
    writeFile(path.join(outDir, 'program.json'), program.text),
    writeFile(path.join(outDir, 'info.json'), infoText),
    writeFile(path.join(outDir, 'arxiv.json'), arxiv.text),
    writeFile(path.join(outDir, 'version.json'), JSON.stringify(manifest)),
  ]);
  console.log(`Wrote ${outDir}`);
}
