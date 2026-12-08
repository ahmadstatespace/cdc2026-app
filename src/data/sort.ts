import type { Indexes } from './indexes';
import { minutesOf } from './time';
import type { Paper, Session } from './types';

const DAY_ORDER = { mo: 0, tu: 1, we: 2, th: 3, fr: 4 } as const;

export function sessionKey(s: Session): number {
  return DAY_ORDER[s.day] * 10_000 + minutesOf(s.start ?? '00:00');
}

export function paperKey(idx: Indexes, p: Paper): number {
  const s = idx.sessionById.get(p.s);
  if (!s) return Number.MAX_SAFE_INTEGER;
  return DAY_ORDER[s.day] * 10_000 + minutesOf(p.start ?? s.start ?? '00:00');
}

export function sortPapers(idx: Indexes, ids: string[]): Paper[] {
  return ids
    .map((id) => idx.paperById.get(id))
    .filter((p): p is Paper => !!p)
    .sort((a, b) => paperKey(idx, a) - paperKey(idx, b));
}

export function sortSessions(idx: Indexes, ids: string[]): Session[] {
  return ids
    .map((id) => idx.sessionById.get(id))
    .filter((s): s is Session => !!s)
    .sort((a, b) => sessionKey(a) - sessionKey(b));
}
