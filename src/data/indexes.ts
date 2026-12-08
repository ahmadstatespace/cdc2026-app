import { hstToEpoch, minutesOf } from './time';
import type { Day, DayId, Paper, Program, Session } from './types';

/** Lowercase and strip accents so "Nešić", "Nesic" and "NESIC" all match. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[łŁ]/g, 'l')
    .replace(/[øØ]/g, 'o')
    .toLowerCase();
}

/** "Nesic, Dragan" -> "Dragan Nesic". */
export function displayName(indexName: string): string {
  const i = indexName.indexOf(',');
  if (i < 0) return indexName;
  return `${indexName.slice(i + 1).trim()} ${indexName.slice(0, i).trim()}`;
}

export function initials(indexName: string): string {
  const parts = displayName(indexName).split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export type AuthorEntry = {
  id: string;
  name: string; // "Last, First"
  display: string; // "First Last"
  affiliations: string[];
  papers: string[];
  roles: { session: string; role: string }[];
  norm: string;
};

export type TimeSlot = { key: string; start: string; end: string; sessions: Session[] };

export type Indexes = {
  days: Day[];
  dayById: Map<DayId, Day>;
  sessionById: Map<string, Session>;
  paperById: Map<string, Paper>;
  sessionsByDay: Map<DayId, Session[]>;
  slotsByDay: Map<DayId, TimeSlot[]>;
  authors: Map<string, AuthorEntry>;
  authorsSorted: AuthorEntry[];
  keywordPapers: Map<string, string[]>;
  keywordsSorted: { id: string; label: string; count: number }[];
  rooms: { name: string; sessions: Session[] }[];
  paperSearch: { id: string; title: string; text: string; abs: string }[];
  sessionSearch: { id: string; text: string }[];
  sessionEpoch: (s: Session) => { start: number; end: number } | null;
};

const trackNumber = (code: string) => Number(/(\d+)$/.exec(code)?.[1] ?? 0);

export function buildIndexes(program: Program): Indexes {
  const dayById = new Map(program.days.map((d) => [d.id, d]));
  const sessionById = new Map(program.sessions.map((s) => [s.id, s]));
  const paperById = new Map(program.papers.map((p) => [p.id, p]));

  const sessionsByDay = new Map<DayId, Session[]>();
  for (const d of program.days) sessionsByDay.set(d.id, []);
  for (const s of program.sessions) sessionsByDay.get(s.day)?.push(s);

  const slotsByDay = new Map<DayId, TimeSlot[]>();
  for (const [day, list] of sessionsByDay) {
    list.sort(
      (a, b) =>
        minutesOf(a.start ?? '00:00') - minutesOf(b.start ?? '00:00') ||
        trackNumber(a.code) - trackNumber(b.code),
    );
    const slots = new Map<string, TimeSlot>();
    for (const s of list) {
      const key = s.start ?? 'tba';
      const slot = slots.get(key) ?? { key, start: s.start ?? '', end: s.end ?? '', sessions: [] };
      if (s.end && s.end > slot.end) slot.end = s.end;
      slot.sessions.push(s);
      slots.set(key, slot);
    }
    slotsByDay.set(day, [...slots.values()]);
  }

  const authors = new Map<string, AuthorEntry>();
  const ensure = (id: string) => {
    let a = authors.get(id);
    if (!a) {
      const name = program.authors[id]?.n ?? 'Unknown';
      a = { id, name, display: displayName(name), affiliations: [], papers: [], roles: [], norm: '' };
      authors.set(id, a);
    }
    return a;
  };
  const addAff = (a: AuthorEntry, f: string) => {
    if (f && !a.affiliations.includes(f)) a.affiliations.push(f);
  };
  for (const p of program.papers) {
    for (const au of p.authors) {
      if (!au.a) continue;
      const a = ensure(au.a);
      if (!a.papers.includes(p.id)) a.papers.push(p.id);
      addAff(a, au.f);
    }
  }
  for (const s of program.sessions) {
    for (const person of s.people) {
      if (!person.a) continue;
      const a = ensure(person.a);
      a.roles.push({ session: s.id, role: person.r });
      addAff(a, person.f);
    }
  }
  for (const a of authors.values()) a.norm = normalize(`${a.display} ${a.name}`);
  const authorsSorted = [...authors.values()].sort((x, y) =>
    normalize(x.name).localeCompare(normalize(y.name)),
  );

  const keywordPapers = new Map<string, string[]>();
  for (const p of program.papers) {
    for (const k of p.kw) {
      const list = keywordPapers.get(k) ?? [];
      list.push(p.id);
      keywordPapers.set(k, list);
    }
  }
  const keywordsSorted = Object.entries(program.keywords)
    .map(([id, label]) => ({ id, label, count: keywordPapers.get(id)?.length ?? 0 }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const roomMap = new Map<string, Session[]>();
  for (const s of program.sessions) {
    const list = roomMap.get(s.room) ?? [];
    list.push(s);
    roomMap.set(s.room, list);
  }
  const rooms = [...roomMap.entries()]
    .map(([name, sessions]) => ({ name, sessions }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const paperSearch = program.papers.map((p) => ({
    id: p.id,
    title: normalize(p.title),
    text: normalize(`${p.code} ${p.title}`),
    abs: normalize(p.abs),
  }));
  const sessionSearch = program.sessions.map((s) => ({
    id: s.id,
    text: normalize(`${s.code} ${s.title} ${s.room} ${s.type}`),
  }));

  const sessionEpoch = (s: Session) => {
    const day = dayById.get(s.day);
    if (!day || !s.start || !s.end) return null;
    return { start: hstToEpoch(day.date, s.start), end: hstToEpoch(day.date, s.end) };
  };

  return {
    days: program.days,
    dayById,
    sessionById,
    paperById,
    sessionsByDay,
    slotsByDay,
    authors,
    authorsSorted,
    keywordPapers,
    keywordsSorted,
    rooms,
    paperSearch,
    sessionSearch,
    sessionEpoch,
  };
}
