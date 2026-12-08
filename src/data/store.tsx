import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import bundledArxiv from '@/assets/data/arxiv.json';
import bundledInfo from '@/assets/data/info.json';
import bundledProgram from '@/assets/data/program.json';

import { buildIndexes, type Indexes } from './indexes';
import {
  DATA_URL,
  fetchArxiv,
  fetchInfo,
  fetchManifest,
  fetchProgram,
  readCache,
  writeCache,
  type ArxivMap,
} from './remote';
import type { Info, Program } from './types';

type SyncState = 'idle' | 'checking' | 'updated' | 'current' | 'offline' | 'disabled';

type DataContextValue = {
  program: Program;
  info: Info;
  idx: Indexes;
  /** arXiv preprints matched to program papers (paper id → arXiv id). */
  arxiv: ArxivMap;
  sync: { state: SyncState; lastChecked: string | null; error: string | null };
  refresh: () => Promise<void>;
};

const DataContext = createContext<DataContextValue | null>(null);

// Each check fetches only the tiny version.json, so it can run often.
const REFRESH_INTERVAL_MS = 2 * 60 * 1000;

const isNewer = (a: string | undefined, b: string | undefined) => !!a && (!b || Date.parse(a) > Date.parse(b));

export function DataProvider({ children }: { children: ReactNode }) {
  const [program, setProgram] = useState<Program>(bundledProgram as unknown as Program);
  const [info, setInfo] = useState<Info>(bundledInfo as unknown as Info);
  const [arxiv, setArxiv] = useState<ArxivMap>(bundledArxiv as ArxivMap);
  const [sync, setSync] = useState<DataContextValue['sync']>({
    state: DATA_URL ? 'idle' : 'disabled',
    lastChecked: null,
    error: null,
  });
  const programRef = useRef(program);
  const infoRef = useRef(info);
  const arxivCountRef = useRef(Object.keys(arxiv).length);
  const arxivHashRef = useRef<string | null>(null); // unknown until the first download
  const inFlight = useRef<Promise<void> | null>(null);

  const applyProgram = useCallback((next: Program) => {
    if (next.meta.hash === programRef.current.meta.hash) return false;
    programRef.current = next;
    setProgram(next);
    return true;
  }, []);

  const applyInfo = useCallback((next: Info) => {
    if (!isNewer(next.updatedAt, infoRef.current.updatedAt)) return false;
    infoRef.current = next;
    setInfo(next);
    return true;
  }, []);

  const refresh = useCallback(async () => {
    if (!DATA_URL) return;
    if (inFlight.current) return inFlight.current;
    const run = (async () => {
      setSync((s) => ({ ...s, state: 'checking' }));
      try {
        // The manifest is a few hundred bytes; only download what it says has changed.
        // Without one (404), check everything.
        const m = await fetchManifest();
        const wantProgram =
          !m ||
          (m.program.hash !== programRef.current.meta.hash &&
            isNewer(m.program.generatedAt, programRef.current.meta.generatedAt));
        const wantInfo = !m || isNewer(m.info.updatedAt, infoRef.current.updatedAt);
        const wantArxiv = !m || m.arxiv.hash !== arxivHashRef.current;

        // Each file is applied on its own, so one broken file can't hold back the others.
        const [p, i, ax] = await Promise.allSettled([
          wantProgram ? fetchProgram() : null,
          wantInfo ? fetchInfo() : null,
          wantArxiv ? fetchArxiv() : null,
        ]);
        let changed = false;
        // Accept a slightly smaller list (stale matches get pruned) but not a much older one.
        if (ax.status === 'fulfilled' && ax.value && Object.keys(ax.value.arxiv).length >= arxivCountRef.current * 0.9) {
          arxivCountRef.current = Object.keys(ax.value.arxiv).length;
          if (m) arxivHashRef.current = m.arxiv.hash;
          setArxiv(ax.value.arxiv);
          await writeCache('arxiv.json', ax.value.text);
        }
        if (
          p.status === 'fulfilled' &&
          p.value &&
          isNewer(p.value.program.meta.generatedAt, programRef.current.meta.generatedAt) &&
          applyProgram(p.value.program)
        ) {
          changed = true;
          await writeCache('program.json', p.value.text);
        }
        if (i.status === 'fulfilled' && i.value && applyInfo(i.value.info)) {
          changed = true;
          await writeCache('info.json', i.value.text);
        }
        const failed = [p, i].find((r): r is PromiseRejectedResult => r.status === 'rejected');
        setSync({
          state: changed ? 'updated' : failed ? 'offline' : 'current',
          lastChecked: new Date().toISOString(),
          error: failed ? String(failed.reason instanceof Error ? failed.reason.message : failed.reason) : null,
        });
      } catch (e) {
        setSync((s) => ({ ...s, state: 'offline', error: e instanceof Error ? e.message : String(e) }));
      } finally {
        inFlight.current = null;
      }
    })();
    inFlight.current = run;
    return run;
  }, [applyInfo, applyProgram]);

  // Cached copies from a previous session beat the bundled snapshot if they are newer.
  useEffect(() => {
    (async () => {
      const [cp, ci, ca] = await Promise.all([
        readCache<Program>('program.json'),
        readCache<Info>('info.json'),
        readCache<ArxivMap>('arxiv.json'),
      ]);
      if (ca && Object.keys(ca).length > Object.keys(bundledArxiv).length) {
        arxivCountRef.current = Object.keys(ca).length;
        setArxiv(ca);
      }
      if (cp && isNewer(cp.meta?.generatedAt, programRef.current.meta.generatedAt)) applyProgram(cp);
      if (ci) applyInfo(ci);
      refresh();
    })();
  }, [applyInfo, applyProgram, refresh]);

  // Keep it live: re-check on foreground and periodically while open.
  useEffect(() => {
    if (!DATA_URL) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const timer = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  const idx = useMemo(() => buildIndexes(program), [program]);
  const value = useMemo(() => ({ program, info, idx, arxiv, sync, refresh }), [program, info, idx, arxiv, sync, refresh]);

  return <DataContext value={value}>{children}</DataContext>;
}

export function useData(): DataContextValue {
  const ctx = use(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
