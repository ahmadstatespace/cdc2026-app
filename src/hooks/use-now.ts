import { useEffect, useState } from 'react';

import { usePrefs } from '@/data/prefs';

/** Real wall-clock time (epoch ms), ticking every `tickMs`. */
export function useRealNow(tickMs = 30_000): number {
  const [real, setReal] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setReal(Date.now()), tickMs);
    return () => clearInterval(t);
  }, [tickMs]);
  return real;
}

/**
 * The current moment (epoch ms), ticking every 30 s. In preview mode it is a
 * simulated conference moment that keeps advancing in real time.
 */
export function useNow(tickMs = 30_000): number {
  const { demo } = usePrefs();
  const real = useRealNow(tickMs);
  return demo ? demo.target + (real - demo.setAt) : real;
}
