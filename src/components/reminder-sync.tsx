import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { hstToEpoch } from '@/data/time';

const LEAD_MS = 10 * 60 * 1000;
// iOS keeps at most 64 pending local notifications per app.
const MAX_PENDING = 60;

type Reminder = { at: number; title: string; body: string; url: string };

/** Keeps "10 minutes before" local notifications in sync with starred items. */
export function ReminderSync() {
  const { reminders, starredSessions, starredPapers, loaded } = usePrefs();
  const { idx } = useData();
  const router = useRouter();

  // Show reminders while the app is open, and open the item when one is tapped.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | undefined;
    import('expo-notifications').then((Notifications) => {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
      sub = Notifications.addNotificationResponseReceivedListener((response) => {
        const url = response.notification.request.content.data?.url;
        if (typeof url === 'string') router.push(url as Href);
      });
    });
    return () => sub?.remove();
  }, [router]);

  useEffect(() => {
    if (!loaded || Platform.OS === 'web') return;
    let cancelled = false;

    (async () => {
      const Notifications = await import('expo-notifications');
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!reminders || cancelled) return;

      const now = Date.now();
      const items: Reminder[] = [];
      for (const id of starredSessions) {
        const s = idx.sessionById.get(id);
        const t = s && idx.sessionEpoch(s);
        if (!s || !t) continue;
        items.push({ at: t.start - LEAD_MS, title: s.title, body: `Starts in 10 min · ${s.room}`, url: `/session/${s.id}` });
      }
      for (const id of starredPapers) {
        const p = idx.paperById.get(id);
        const s = p && idx.sessionById.get(p.s);
        const day = s && idx.dayById.get(s.day);
        if (!p || !s || !day || !p.start) continue;
        items.push({
          at: hstToEpoch(day.date, p.start) - LEAD_MS,
          title: p.title,
          body: `Talk ${p.code} in 10 min · ${s.room}`,
          url: `/paper/${p.id}`,
        });
      }
      const upcoming = items.filter((r) => r.at > now).sort((a, b) => a.at - b.at).slice(0, MAX_PENDING);
      for (const r of upcoming) {
        if (cancelled) return;
        await Notifications.scheduleNotificationAsync({
          content: { title: r.title, body: r.body, data: { url: r.url } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
        });
      }
    })().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [reminders, starredSessions, starredPapers, idx, loaded]);

  return null;
}
