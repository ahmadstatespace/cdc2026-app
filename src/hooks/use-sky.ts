import { useColorScheme } from 'react-native';

import { hstParts, minutesOf } from '@/data/time';

import { useNow } from './use-now';

export type SkyPhase = 'dawn' | 'day' | 'golden' | 'sunset' | 'night';

type Sky = {
  phase: SkyPhase;
  colors: [string, string];
  /** 0 = sun high in the sky, 1 = sitting on the horizon. */
  sunLow: number;
  night: boolean;
};

// Mid-December Honolulu: sunrise ≈ 7:00, sunset ≈ 17:50.
const PHASES: { phase: SkyPhase; from: string; light: [string, string]; dark: [string, string]; sunLow: number }[] = [
  { phase: 'night', from: '00:00', light: ['#081A33', '#1C4469'], dark: ['#030B18', '#0E2A47'], sunLow: 0 },
  { phase: 'dawn', from: '06:15', light: ['#3B4C7E', '#F29A8E'], dark: ['#1B2448', '#7A4A5E'], sunLow: 0.8 },
  { phase: 'day', from: '07:45', light: ['#0B3C49', '#12A19C'], dark: ['#03141A', '#0B5A5E'], sunLow: 0 },
  { phase: 'golden', from: '16:15', light: ['#164A5C', '#E8935A'], dark: ['#0A2530', '#7A4B2E'], sunLow: 0.45 },
  { phase: 'sunset', from: '17:20', light: ['#43275E', '#F2734E'], dark: ['#1E1233', '#7A3426'], sunLow: 0.9 },
  { phase: 'night', from: '18:30', light: ['#081A33', '#1C4469'], dark: ['#030B18', '#0E2A47'], sunLow: 0 },
];

export function skyAt(hm: string, scheme: 'light' | 'dark'): Sky {
  const m = minutesOf(hm);
  let current = PHASES[0];
  for (const p of PHASES) if (m >= minutesOf(p.from)) current = p;
  return {
    phase: current.phase,
    colors: scheme === 'dark' ? current.dark : current.light,
    sunLow: current.sunLow,
    night: current.phase === 'night',
  };
}

/** The hero sky for the current Honolulu time (follows preview mode too). */
export function useSky(): Sky {
  const now = useNow(60_000);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return skyAt(hstParts(now).hm, scheme);
}
