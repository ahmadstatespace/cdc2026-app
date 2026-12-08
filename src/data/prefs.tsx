import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

type Prefs = {
  starredSessions: string[];
  starredPapers: string[];
  myAuthorId: string | null;
  use24h: boolean;
  reminders: boolean;
  recentSearches: string[];
  /** Personal notes on papers, keyed by paper id. */
  notes: Record<string, { text: string; updatedAt: number }>;
  /** Preview mode: pretend "now" is a moment during the conference (epoch ms). */
  demo: { target: number; setAt: number } | null;
  /** How My CDC shows your picks. */
  agendaView: 'list' | 'calendar';
  /** Soft ukulele chime when the app starts (respects the silent switch). */
  openingSound: boolean;
};

const DEFAULTS: Prefs = {
  starredSessions: [],
  starredPapers: [],
  myAuthorId: null,
  use24h: true,
  reminders: false,
  recentSearches: [],
  notes: {},
  demo: null,
  agendaView: 'list',
  openingSound: true,
};

const KEY = 'cdc2026.prefs.v1';

type PrefsContextValue = Prefs & {
  loaded: boolean;
  isSessionStarred: (id: string) => boolean;
  isPaperStarred: (id: string) => boolean;
  toggleSession: (id: string) => boolean;
  togglePaper: (id: string) => boolean;
  update: (patch: Partial<Prefs>) => void;
  addRecentSearch: (q: string) => void;
  setNote: (paperId: string, text: string) => void;
};

const PrefsContext = createContext<PrefsContextValue | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setPrefs({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // Persist shortly after changes settle (notes change on every keystroke).
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(prefs)).catch(() => {}), 400);
    return () => clearTimeout(t);
  }, [prefs, loaded]);

  const update = useCallback((patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch })), []);

  const toggleIn = useCallback((key: 'starredSessions' | 'starredPapers', id: string) => {
    let nowStarred = false;
    setPrefs((p) => {
      const has = p[key].includes(id);
      nowStarred = !has;
      return { ...p, [key]: has ? p[key].filter((x) => x !== id) : [...p[key], id] };
    });
    return nowStarred;
  }, []);

  const value = useMemo<PrefsContextValue>(() => {
    const sessions = new Set(prefs.starredSessions);
    const papers = new Set(prefs.starredPapers);
    return {
      ...prefs,
      loaded,
      isSessionStarred: (id) => sessions.has(id),
      isPaperStarred: (id) => papers.has(id),
      toggleSession: (id) => {
        toggleIn('starredSessions', id);
        return !sessions.has(id);
      },
      togglePaper: (id) => {
        toggleIn('starredPapers', id);
        return !papers.has(id);
      },
      update,
      setNote: (paperId, text) =>
        setPrefs((p) => {
          const notes = { ...p.notes };
          if (text.trim()) notes[paperId] = { text, updatedAt: Date.now() };
          else delete notes[paperId];
          return { ...p, notes };
        }),
      addRecentSearch: (q) => {
        const term = q.trim();
        if (term.length < 2) return;
        setPrefs((p) => ({
          ...p,
          recentSearches: [term, ...p.recentSearches.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 8),
        }));
      },
    };
  }, [prefs, loaded, toggleIn, update]);

  return <PrefsContext value={value}>{children}</PrefsContext>;
}

export function usePrefs(): PrefsContextValue {
  const ctx = use(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used inside <PrefsProvider>');
  return ctx;
}
