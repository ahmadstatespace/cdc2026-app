#!/usr/bin/env node
/**
 * Scrapes the CDC 2026 technical program from PaperPlaza and writes a compact
 * JSON file the app can bundle (offline snapshot) and fetch (live updates).
 *
 *   node scripts/scrape-program.mjs                 # fetch live from PaperPlaza
 *   node scripts/scrape-program.mjs --from ./raw    # parse previously saved HTML
 *   node scripts/scrape-program.mjs --out ./public/program.json
 */
import { load } from 'cheerio';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://css.paperplaza.net/conferences/conferences/CDC26/program';
const DAYS = [
  { id: 'mo', name: 'Monday', short: 'Mon', date: '2026-12-14', file: 'CDC26_ContentListWeb_1.html' },
  { id: 'tu', name: 'Tuesday', short: 'Tue', date: '2026-12-15', file: 'CDC26_ContentListWeb_2.html' },
  { id: 'we', name: 'Wednesday', short: 'Wed', date: '2026-12-16', file: 'CDC26_ContentListWeb_3.html' },
  { id: 'th', name: 'Thursday', short: 'Thu', date: '2026-12-17', file: 'CDC26_ContentListWeb_4.html' },
  { id: 'fr', name: 'Friday', short: 'Fri', date: '2026-12-18', file: 'CDC26_ContentListWeb_5.html' },
];

const args = process.argv.slice(2);
const argValue = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const fromDir = argValue('--from');
const outFile = argValue('--out') ?? path.join(import.meta.dirname, '..', 'assets', 'data', 'program.json');

// PaperPlaza serves windows-1252. Node's decoder treats that label as Latin-1,
// so remap the 0x80–0x9F block (curly quotes, dashes, …) explicitly.
const CP1252 = {
  0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡', 0x88: 'ˆ', 0x89: '‰',
  0x8a: 'Š', 0x8b: '‹', 0x8c: 'Œ', 0x8e: 'Ž', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•',
  0x96: '–', 0x97: '—', 0x98: '˜', 0x99: '™', 0x9a: 'š', 0x9b: '›', 0x9c: 'œ', 0x9e: 'ž', 0x9f: 'Ÿ',
};
const decoder = {
  decode: (buf) =>
    new TextDecoder('latin1').decode(buf).replace(/[\u0080-\u009f]/g, (c) => CP1252[c.charCodeAt(0)] ?? ''),
};

async function getPage(file) {
  if (fromDir) return decoder.decode(await readFile(path.join(fromDir, file)));
  const res = await fetch(`${BASE}/${file}`, { headers: { 'User-Agent': 'CDC2026-App-Sync/1.0' } });
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return decoder.decode(await res.arrayBuffer());
}

const clean = (s) => (s ?? '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const authorIdFromHref = (href) => (href ?? '').split('#')[1] ?? null;

function parseTimeRange(text) {
  const m = /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/.exec(text);
  return m ? { start: m[1].padStart(5, '0'), end: m[2].padStart(5, '0') } : null;
}

const authors = {}; // id -> { n: "Last, First" }
const keywords = {}; // slug -> label
const sessions = [];
const papers = [];

function rememberAuthor(id, name) {
  if (!id) return;
  if (!authors[id]) authors[id] = { n: name };
}

/**
 * Session code, type and room from the two session header rows.
 *
 * Since December 2026 PaperPlaza writes them in one cell:
 *   <b>TuAHT1</b>&nbsp; HT Session, South Pacific 1, 10:00 - 10:30   | Add to My Program
 * Earlier pages put the room in the first row's right cell and the type in the second's:
 *   <b>TuAHT1</b>                                                    | South Pacific 1
 *   The Koopman Operator in Data-Driven Control                      | HT Session
 */
function parseSessionHeader($, headers) {
  const codeCell = $(headers[0]).find('td').first();
  const code = clean(codeCell.find('b').first().text()) || clean(codeCell.find('a[name]').first().text());
  const rest = clean(codeCell.text()).slice(code.length).replace(/^[\s,]+/, '');
  const inline = /^(.+?),\s*(.+?)(?:,\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})?$/.exec(rest);
  if (inline) return { code, type: inline[1], room: inline[2] };

  const right = (row) => clean($(row).find('td.r').text()).replace(/Add to My Program/i, '').trim();
  return { code, type: right(headers[1]), room: right(headers[0]) };
}

function parseDay(html, day) {
  const $ = load(html);
  $('table.trk').each((_, table) => {
    const rows = $(table).children('tbody').length ? $(table).find('> tbody > tr') : $(table).find('> tr');
    const headers = rows.filter('.sHdr');
    if (headers.length < 2) return;

    const codeAnchor = $(headers[0]).find('a[name]').first();
    const sessionId = codeAnchor.attr('name');
    const { code, type, room } = parseSessionHeader($, headers);
    const session = {
      id: sessionId,
      code,
      day: day.id,
      room,
      title: clean($(headers[1]).find('td').first().text()),
      type,
      start: null,
      end: null,
      people: [], // { r: role, a: authorId, f: affiliation }
      papers: [],
    };

    const paperRows = new Map();
    rows.each((_, tr) => {
      const $tr = $(tr);
      const anchor = $tr.attr('data-paper-anchor');
      if (anchor) {
        if (!paperRows.has(anchor)) paperRows.set(anchor, []);
        paperRows.get(anchor).push($tr);
        return;
      }
      const roleMatch = /^(Chair|Co-Chair|Organizer)\s*:/.exec(clean($tr.find('td').first().text()));
      if (roleMatch) {
        const link = $tr.find('td').first().find('a').first();
        const id = authorIdFromHref(link.attr('href'));
        rememberAuthor(id, clean(link.text()));
        session.people.push({ r: roleMatch[1], a: id, f: clean($tr.find('td.r').text()) });
      }
    });

    for (const [anchor, trs] of paperRows) {
      const paper = {
        id: anchor,
        code: '',
        s: sessionId,
        start: null,
        end: null,
        title: '',
        authors: [], // { a: authorId, f: affiliation }
        kw: [],
        abs: '',
      };
      for (const $tr of trs) {
        if ($tr.hasClass('pHdr')) {
          const text = clean($tr.find('td').first().text());
          const t = parseTimeRange(text);
          if (t) Object.assign(paper, t);
          const code = /Paper\s+(\S+)/.exec(text);
          if (code) paper.code = code[1];
        } else if ($tr.find('span.pTtl').length) {
          paper.title = clean($tr.find('span.pTtl').text());
        } else if ($tr.hasClass('author-row')) {
          const link = $tr.find('td').first().find('a').first();
          const id = authorIdFromHref(link.attr('href'));
          rememberAuthor(id, clean(link.text()));
          paper.authors.push({ a: id, f: clean($tr.find('td.r').text()) });
        } else if ($tr.find('div[id^="Ab"]').length) {
          const box = $tr.find('div[id^="Ab"]').first();
          box.find('a[href*="KeywordIndex"]').each((_, a) => {
            const slug = authorIdFromHref($(a).attr('href'));
            if (!slug) return;
            keywords[slug] = clean($(a).text());
            paper.kw.push(slug);
          });
          const text = clean(box.text());
          const idx = text.indexOf('Abstract:');
          paper.abs = idx >= 0 ? text.slice(idx + 'Abstract:'.length).trim() : '';
        }
      }
      session.papers.push(paper.id);
      papers.push(paper);
      if (paper.start && (!session.start || paper.start < session.start)) session.start = paper.start;
      if (paper.end && (!session.end || paper.end > session.end)) session.end = paper.end;
    }
    sessions.push(session);
  });
}

// The Program at a Glance is the authoritative source for session time slots
// (some sessions, e.g. RI interactive blocks, list no papers of their own).
function parseGlance(html) {
  const times = {};
  const re = /<a id="([a-z0-9]+)">\s*(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})\s*<\/a>/g;
  for (const m of html.matchAll(re)) times[m[1]] = parseTimeRange(m[2]);
  return times;
}

async function main() {
  const glanceHtml = await getPage('CDC26_ProgramAtAGlanceWeb.html');
  const glance = parseGlance(glanceHtml);
  const updated = /Last updated on ([^.<]+)/.exec(glanceHtml)?.[1]?.trim() ?? null;

  for (const day of DAYS) {
    const html = await getPage(day.file);
    const before = sessions.length;
    parseDay(html, day);
    console.log(`${day.name}: ${sessions.length - before} sessions`);
  }

  const byId = new Map(sessions.map((s) => [s.id, s]));
  for (const session of sessions) {
    const t = glance[session.id];
    if (t) Object.assign(session, t);
    // RI "Interactive Session" blocks (e.g. TuAIT1) continue the rapid-interaction
    // session with the same papers (TuAT1); link them so the app can show those papers.
    const ri = /^([a-z]{2})ait(\d+)$/.exec(session.id);
    if (ri && session.papers.length === 0 && byId.has(`${ri[1]}at${ri[2]}`)) {
      session.linked = `${ri[1]}at${ri[2]}`;
      byId.get(session.linked).linked = session.id;
    }
  }
  const missing = sessions.filter((s) => !s.start).map((s) => s.code);
  if (missing.length) console.warn(`Sessions without a time slot: ${missing.join(', ')}`);

  // If PaperPlaza changes its markup, refuse to publish garbage to every phone.
  const problems = sanityCheck(sessions, papers);
  if (problems.length) {
    throw new Error(`Scraped program looks wrong, not writing it:\n  - ${problems.join('\n  - ')}`);
  }

  // Content hash lets the app (and CI) skip work when nothing actually changed.
  const hash = createHash('sha1')
    .update(JSON.stringify({ sessions, papers, authors, keywords, updated }))
    .digest('hex')
    .slice(0, 12);
  const previous = await readFile(outFile, 'utf8').then(JSON.parse).catch(() => null);
  if (previous?.meta?.hash === hash && !args.includes('--force')) {
    console.log(`No program changes (hash ${hash}); ${outFile} left untouched.`);
    return;
  }

  const data = {
    meta: {
      version: 1,
      hash,
      generatedAt: new Date().toISOString(),
      sourceUpdated: updated,
      source: `${BASE}/`,
      timezone: 'Pacific/Honolulu',
      utcOffset: '-10:00',
    },
    days: DAYS.map(({ file, ...d }) => d),
    sessions,
    papers,
    authors,
    keywords,
  };

  await mkdir(path.dirname(outFile), { recursive: true });
  const json = JSON.stringify(data);
  await writeFile(outFile, json);
  console.log(
    `Wrote ${outFile}: ${sessions.length} sessions, ${papers.length} papers, ` +
      `${Object.keys(authors).length} authors, ${Object.keys(keywords).length} keywords, ` +
      `${(json.length / 1024 / 1024).toFixed(2)} MB (source updated: ${updated})`,
  );
}

function sanityCheck(sessions, papers) {
  const problems = [];
  if (sessions.length < 200) problems.push(`only ${sessions.length} sessions (expected about 285)`);
  if (papers.length < 1400) problems.push(`only ${papers.length} papers (expected about 1,670)`);
  const bad = (field, ok) => {
    const offenders = sessions.filter((s) => !ok(s[field])).map((s) => s.code || s.id);
    if (offenders.length > 3) problems.push(`${offenders.length} sessions with a bad ${field} (e.g. ${offenders.slice(0, 3).join(', ')})`);
  };
  bad('room', (v) => v && v.length <= 40 && !/program|\d{1,2}:\d{2}/i.test(v));
  bad('type', (v) => v && v.length <= 40 && !/program/i.test(v));
  bad('code', (v) => /^[A-Za-z0-9]{3,12}$/.test(v ?? ''));
  bad('start', (v) => /^\d{2}:\d{2}$/.test(v ?? ''));
  const untitled = papers.filter((p) => !p.title).length;
  if (untitled > 10) problems.push(`${untitled} papers without a title`);
  return problems;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
