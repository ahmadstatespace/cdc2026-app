import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import bundledArxiv from '@/assets/data/arxiv.json';
import bundledInfo from '@/assets/data/info.json';
import bundledProgram from '@/assets/data/program.json';

import { buildIndexes, type Indexes } from './indexes';
import { DATA_URL, fetchArxiv, fetchInfo, fetchProgram, readCache, writeCache, type ArxivMap } from './remote';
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

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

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
        const [p, i, ax] = await Promise.all([fetchProgram(), fetchInfo(), fetchArxiv().catch(() => null)]);
        if (ax && Object.keys(ax.arxiv).length >= Object.keys(bundledArxiv).length) {
          setArxiv(ax.arxiv);
          await writeCache('arxiv.json', ax.text);
        }
        let changed = false;
        if (p && isNewer(p.program.meta.generatedAt, programRef.current.meta.generatedAt) && applyProgram(p.program)) {
          changed = true;
          await writeCache('program.json', p.text);
        }
        if (i && applyInfo(i.info)) {
          changed = true;
          await writeCache('info.json', i.text);
        }
        setSync({ state: changed ? 'updated' : 'current', lastChecked: new Date().toISOString(), error: null });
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
      if (ca && Object.keys(ca).length > Object.keys(bundledArxiv).length) setArxiv(ca);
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
