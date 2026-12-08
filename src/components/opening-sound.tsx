import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { usePrefs } from '@/data/prefs';

// Once per fresh launch, not every time the app comes back from the background.
let playedThisLaunch = false;

/**
 * Plays the soft "aloha" ukulele chime when the app starts.
 * - Silent when the iPhone's ring/silent switch is on silent (playsInSilentMode: false).
 * - Mixes with music or podcasts instead of pausing them.
 * - Off switch: Info → About → "Opening sound".
 * Skipped on web, where browsers block sound before the first tap.
 */
export function OpeningSound() {
  const { loaded, openingSound } = usePrefs();

  useEffect(() => {
    if (!loaded || playedThisLaunch || Platform.OS === 'web') return;
    playedThisLaunch = true;
    if (!openingSound) return;

    let player: ReturnType<typeof createAudioPlayer> | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
        player = createAudioPlayer(require('@/assets/sounds/aloha.m4a'));
        player.play();
        // The chime is 2.6 s; free the player once it's done.
        timer = setTimeout(() => {
          player?.release();
          player = null;
        }, 4000);
      } catch {
        // A missing sound is never worth an error.
      }
    })();
    return () => {
      if (timer) clearTimeout(timer);
      player?.release();
    };
  }, [loaded, openingSound]);

  return null;
}
