import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Hero } from '@/components/hero';
import { MyCalendar, type AgendaItem } from '@/components/my-calendar';
import { NotesSection } from '@/components/paper-extras';
import { PaperRow, SessionCard } from '@/components/program-items';
import { Icon } from '@/components/ui/icon';
import { Button, Card, Divider, EmptyState, Group, haptic, ListRow, Pill, SectionHeader, Stagger } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { sortPapers, sortSessions } from '@/data/sort';
import { useData } from '@/data/store';
import { formatDate, formatTime, hstToEpoch, minutesOf } from '@/data/time';
import type { DayId } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { TAB_HREF } from '@/components/tab-context';
import { useTheme } from '@/hooks/use-theme';

type Item = AgendaItem;

export default function AgendaScreen() {
  const theme = useTheme();
  const router = useRouter();
  const now = useNow();
  const prefs = usePrefs();
  const { idx } = useData();

  const items = useMemo(() => {
    const list: Item[] = [];
    for (const s of sortSessions(idx, prefs.starredSessions)) {
      if (s.start && s.end) list.push({ kind: 'session', id: s.id, day: s.day, start: s.start, end: s.end, room: s.room, session: s });
    }
    for (const p of sortPapers(idx, prefs.starredPapers)) {
      const s = idx.sessionById.get(p.s);
      if (s && p.start && p.end)
        list.push({ kind: 'paper', id: p.id, day: s.day, start: p.start, end: p.end, room: s.room, paper: p, sessionId: s.id });
    }
    return list;
  }, [idx, prefs.starredSessions, prefs.starredPapers]);

  const byDay = useMemo(() => {
    const map = new Map<DayId, Item[]>();
    for (const d of idx.days) map.set(d.id, []);
    for (const it of items) map.get(it.day)!.push(it);
    for (const list of map.values()) list.sort((a, b) => minutesOf(a.start) - minutesOf(b.start));
    return [...map.entries()].filter(([, list]) => list.length);
  }, [items, idx.days]);

  /** Two picks clash when they overlap in time in different rooms (a talk inside its own starred session is fine). */
  const conflicts = useMemo(() => {
    const out = new Map<string, string>();
    for (const [, list] of byDay) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const b = list[j];
          if (minutesOf(b.start) >= minutesOf(a.end)) break;
          const sameSession =
            (a.kind === 'paper' && b.kind === 'session' && a.sessionId === b.id) ||
            (b.kind === 'paper' && a.kind === 'session' && b.sessionId === a.id) ||
            (a.kind === 'paper' && b.kind === 'paper' && a.sessionId === b.sessionId);
          if (a.room !== b.room && !sameSession) {
            out.set(a.id, b.room);
            out.set(b.id, a.room);
          }
        }
      }
    }
    return out;
  }, [byDay]);

  const me = prefs.myAuthorId ? idx.authors.get(prefs.myAuthorId) : undefined;
  const myPapers = me ? sortPapers(idx, me.papers) : [];
  const myRoles = me ? sortSessions(idx, [...new Set(me.roles.map((r) => r.session))]) : [];

  const toggleReminders = async (on: boolean) => {
    if (on && Platform.OS !== 'web') {
      const Notifications = await import('expo-notifications');
      const { granted } = await Notifications.requestPermissionsAsync();
      if (!granted) {
        Alert.alert('Notifications are off', 'Allow notifications for this app in Settings to get session reminders.');
        return;
      }
    }
    haptic.success();
    prefs.update({ reminders: on });
  };

  const upcomingCount = items.filter((it) => hstToEpoch(idx.dayById.get(it.day)!.date, it.end) > now).length;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.six }}>
      <Hero compact>
        <AppText variant="overline" tint="rgba(255,255,255,0.85)">
          Your conference
        </AppText>
        <AppText variant="title" tint="#fff">
          My CDC
        </AppText>
        <AppText variant="callout" tint="rgba(255,255,255,0.9)">
          {items.length === 0
            ? 'Star sessions and talks to build your schedule.'
            : `${prefs.starredSessions.length} session${prefs.starredSessions.length === 1 ? '' : 's'} · ${prefs.starredPapers.length} talk${prefs.starredPapers.length === 1 ? '' : 's'} · ${upcomingCount} upcoming`}
        </AppText>
      </Hero>

      <Stagger style={styles.body}>
        {me && (myPapers.length > 0 || myRoles.length > 0) && (
          <>
            <SectionHeader overline={`Aloha, ${me.display.split(' ')[0]}`} title="You’re on the program" action="Profile" onAction={() => router.push({ pathname: '/author/[id]', params: { id: me.id } })} />
            {myPapers.length > 0 && (
              <Group>
                {myPapers.map((p, i) => (
                  <View key={p.id}>
                    <PaperRow paper={p} showSession now={now} />
                    {i < myPapers.length - 1 && <Divider inset={72} />}
                  </View>
                ))}
              </Group>
            )}
            {myRoles.map((s) => (
              <SessionCard key={s.id} session={s} now={now} showDay showTime compact />
            ))}
          </>
        )}

        {Platform.OS !== 'web' && (
          <Group>
            <ListRow
              icon="bell"
              iconColor={theme.accent}
              title="Remind me 10 min before"
              subtitle="A notification before each starred session and talk"
              trailing={<Switch value={prefs.reminders} onValueChange={toggleReminders} trackColor={{ true: theme.tint }} />}
              last
            />
          </Group>
        )}

        {!me && (
          <Card style={styles.meCard}>
            <Icon name="badge" size={22} color={theme.tint} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="subheading">Presenting or chairing?</AppText>
              <AppText variant="caption" color="textSecondary">
                Search your name and tap “This is me” to pin your talks here.
              </AppText>
            </View>
            <Button label="Find me" onPress={() => router.push('/authors')} />
          </Card>
        )}

        <NotesSection />

        {items.length === 0 ? (
          <EmptyState
            icon="star"
            art="hibiscus"
            title="Your schedule is empty"
            body="Tap the star on any session or paper. Your picks appear here by day, with clashes flagged.">
            <Button label="Browse the program" icon="calendar" variant="filled" onPress={() => router.navigate(TAB_HREF.program)} />
          </EmptyState>
        ) : (
          <>
            <View style={styles.viewToggle}>
              <Pill label="List" icon="list" selected={prefs.agendaView !== 'calendar'} onPress={() => prefs.update({ agendaView: 'list' })} />
              <Pill
                label="Calendar"
                icon="calendar"
                selected={prefs.agendaView === 'calendar'}
                onPress={() => prefs.update({ agendaView: 'calendar' })}
              />
            </View>
            {prefs.agendaView === 'calendar' ? (
              <MyCalendar items={items} conflicts={conflicts} now={now} />
            ) : (
              byDay.map(([dayId, list]) => {
                const day = idx.dayById.get(dayId)!;
                return (
                  <View key={dayId} style={{ gap: 10 }}>
                    <SectionHeader overline={`${list.length} pick${list.length === 1 ? '' : 's'}`} title={formatDate(day.date, { weekday: true })} />
                    {list.map((it) => (
                      <View key={`${it.kind}-${it.id}`} style={styles.item}>
                        <View style={styles.timeCol}>
                          <AppText variant="label" style={{ fontVariant: ['tabular-nums'] }}>
                            {formatTime(it.start, prefs.use24h)}
                          </AppText>
                          <View style={[styles.timeLine, { backgroundColor: theme.border }]} />
                        </View>
                        <View style={{ flex: 1, gap: 6 }}>
                          {it.kind === 'session' ? (
                            <SessionCard session={it.session} now={now} compact />
                          ) : (
                            <Group>
                              <PaperRow paper={it.paper} now={now} />
                            </Group>
                          )}
                          {conflicts.has(it.id) && (
                            <View style={styles.conflict}>
                              <Icon name="warning" size={13} color={theme.accent} />
                              <AppText variant="caption" tint={theme.accent}>
                                Overlaps with another pick in {conflicts.get(it.id)}
                              </AppText>
                            </View>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                );
              })
            )}
          </>
        )}
      </Stagger>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  meCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  viewToggle: { flexDirection: 'row', gap: 8 },
  item: { flexDirection: 'row', gap: 10 },
  timeCol: { minWidth: 48, alignItems: 'flex-start', paddingTop: 14, gap: 6 },
  timeLine: { width: StyleSheet.hairlineWidth * 2, flex: 1, marginLeft: 10, borderRadius: 1 },
  conflict: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 4 },
});
