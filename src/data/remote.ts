import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type { Info, Program } from './types';

/**
 * Live data lives at `${dataUrl}/program.json` and `${dataUrl}/info.json`
 * (published by .github/workflows/sync-program.yml). When `extra.dataUrl`
 * is not configured, the app simply runs on its bundled snapshot.
 */
const configuredUrl: unknown = (Constants.expoConfig?.extra as { dataUrl?: unknown } | undefined)?.dataUrl;
export const DATA_URL: string | null =
  typeof configuredUrl === 'string' && configuredUrl.startsWith('http') ? configuredUrl.replace(/\/$/, '') : null;

type CacheName = 'program.json' | 'info.json' | 'arxiv.json';

async function cacheFile(name: CacheName) {
  const { File, Paths } = await import('expo-file-system');
  return new File(Paths.document, name);
}

export async function readCache<T>(name: CacheName): Promise<T | null> {
  if (Platform.OS === 'web') return null;
  try {
    const file = await cacheFile(name);
    if (!file.exists) return null;
    return JSON.parse(await file.text()) as T;
  } catch {
    return null;
  }
}

export async function writeCache(name: CacheName, json: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const file = await cacheFile(name);
    if (!file.exists) file.create();
    file.write(json);
  } catch {
    // A failed cache write only costs us an extra download next launch.
  }
}

/**
 * Tiny manifest published next to the data (`version.json`). Phones poll it often and
 * only download the multi-megabyte program when its hash actually changed.
 */
export type Manifest = {
  program: { hash: string; generatedAt: string };
  info: { updatedAt: string };
  arxiv: { count: number; hash: string };
};

export async function fetchManifest(): Promise<Manifest | null> {
  if (!DATA_URL) return null;
  const res = await fetch(`${DATA_URL}/version.json?t=${Date.now()}`, { headers: { Accept: 'application/json' } });
  if (res.status === 404) return null; // older deployments without a manifest: fall back to full fetches
  if (!res.ok) throw new Error(`version.json: HTTP ${res.status}`);
  const m = (await res.json()) as Manifest;
  if (!m?.program?.hash || !m?.info?.updatedAt) throw new Error('Malformed version.json');
  return m;
}

async function fetchJson(name: CacheName): Promise<{ data: unknown; text: string } | null> {
  if (!DATA_URL) return null;
  const res = await fetch(`${DATA_URL}/${name}?t=${Date.now()}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const text = await res.text();
  return { data: JSON.parse(text), text };
}

export async function fetchProgram(): Promise<{ program: Program; text: string } | null> {
  const r = await fetchJson('program.json');
  if (!r) return null;
  const program = r.data as Program;
  if (!program?.meta?.hash || !Array.isArray(program.sessions)) throw new Error('Malformed program.json');
  return { program, text: r.text };
}

export async function fetchInfo(): Promise<{ info: Info; text: string } | null> {
  const r = await fetchJson('info.json');
  if (!r) return null;
  const info = r.data as Info;
  if (!info?.updatedAt || !Array.isArray(info.events)) throw new Error('Malformed info.json');
  return { info, text: r.text };
}

export type ArxivMap = Record<string, { id: string; title: string }>;

export async function fetchArxiv(): Promise<{ arxiv: ArxivMap; text: string } | null> {
  const r = await fetchJson('arxiv.json');
  if (!r || typeof r.data !== 'object' || r.data === null) return null;
  return { arxiv: r.data as ArxivMap, text: r.text };
}
