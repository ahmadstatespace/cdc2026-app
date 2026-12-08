import { normalize, type AuthorEntry, type Indexes } from './indexes';
import type { Paper, Session } from './types';

export type SearchResults = {
  authors: AuthorEntry[];
  papers: Paper[];
  sessions: Session[];
  keywords: { id: string; label: string; count: number }[];
  rooms: { name: string; count: number }[];
  total: number;
};

export const EMPTY_RESULTS: SearchResults = {
  authors: [],
  papers: [],
  sessions: [],
  keywords: [],
  rooms: [],
  total: 0,
};

const allTokens = (text: string, tokens: string[]) => tokens.every((t) => text.includes(t));

/** Word-prefix match ranks above a mid-word match. */
function prefixScore(text: string, tokens: string[]): number {
  let score = 0;
  for (const t of tokens) {
    if (text.startsWith(t)) score += 3;
    else if (text.includes(` ${t}`)) score += 2;
    else score += 1;
  }
  return score;
}

export function search(
  query: string,
  idx: Indexes,
  opts: { abstracts: boolean; limit?: number } = { abstracts: true },
): SearchResults {
  const q = normalize(query.trim());
  if (q.length < 2) return EMPTY_RESULTS;
  const tokens = q.split(/[\s,]+/).filter(Boolean);
  const limit = opts.limit ?? 200;

  const authors: { a: AuthorEntry; score: number }[] = [];
  for (const a of idx.authorsSorted) {
    if (allTokens(a.norm, tokens)) authors.push({ a, score: prefixScore(a.norm, tokens) });
  }
  authors.sort((x, y) => y.score - x.score);

  const papers: { p: Paper; score: number }[] = [];
  for (const entry of idx.paperSearch) {
    let score = 0;
    if (allTokens(entry.text, tokens)) score = 10 + prefixScore(entry.title, tokens);
    else if (opts.abstracts && allTokens(entry.abs, tokens)) score = 1;
    if (score) papers.push({ p: idx.paperById.get(entry.id)!, score });
  }
  papers.sort((x, y) => y.score - x.score);

  const sessions = idx.sessionSearch
    .filter((s) => allTokens(s.text, tokens))
    .map((s) => idx.sessionById.get(s.id)!);

  const keywords = idx.keywordsSorted.filter((k) => allTokens(normalize(k.label), tokens));

  const rooms = idx.rooms
    .filter((r) => allTokens(normalize(r.name), tokens))
    .map((r) => ({ name: r.name, count: r.sessions.length }));

  return {
    authors: authors.slice(0, limit).map((x) => x.a),
    papers: papers.slice(0, limit).map((x) => x.p),
    sessions: sessions.slice(0, limit),
    keywords,
    rooms,
    total: authors.length + papers.length + sessions.length + keywords.length + rooms.length,
  };
}
