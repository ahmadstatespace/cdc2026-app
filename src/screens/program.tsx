import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkyBackdrop } from '@/components/hero';
import { EventRow, SessionCard } from '@/components/program-items';
import { GLASS, GlassSurface } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { Chip, EmptyState, haptic, LiveDot, Pill } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, MaxContentWidth, Palette, Radius, SESSION_TYPE_ORDER, Spacing, sessionTypeStyle } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { durationLabel, formatTime, hstParts, minutesOf } from '@/data/time';
import type { TimeSlot } from '@/data/indexes';
import type { ConferenceEvent, DayId, Session } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

const NO_SLOTS: TimeSlot[] = [];
const COLLAPSE_DISTANCE = 90;


type Section =
  | { kind: 'slot'; key: string; start: string; end: string; data: Session[] }
  | { kind: 'events'; key: string; start: string; end: string; data: ConferenceEvent[] };

export default function ProgramScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const prefs = usePrefs();
  const { idx, info, refresh } = useData();
  const router = useRouter();
  const listRef = useRef<SectionList<Session | ConferenceEvent, Section>>(null);

  // The band shrinks as you scroll: smaller title, subtitle and weekday labels fade out.
  const scrollY = useSharedValue(0);
  const collapse = useDerivedValue(() =>
    interpolate(scrollY.get(), [0, COLLAPSE_DISTANCE], [0, 1], Extrapolation.CLAMP),
  );
  const titleRowStyle = useAnimatedStyle(() => ({ height: 58 - 24 * collapse.get() }));
  const titleStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.28 * collapse.get() }] }));
  const fadeOutStyle = useAnimatedStyle(() => ({ opacity: 1 - collapse.get() * 1.6, height: 22 * (1 - collapse.get()) }));
  const weekdayStyle = useAnimatedStyle(() => ({ opacity: 1 - collapse.get() * 1.6, height: 17 * (1 - collapse.get()) }));
  const pillStyle = useAnimatedStyle(() => ({ paddingVertical: 7 - 2 * collapse.get() }));

  const { date: today, hm } = hstParts(now);
  const todayId = idx.days.find((d) => d.date === today)?.id;
  // A manual pick sticks until the calendar (or preview mode) moves into a new day.
  const [picked, setPicked] = useState<{ day: DayId; today: DayId | undefined } | null>(null);
  const dayId: DayId = picked && picked.today === todayId ? picked.day : (todayId ?? picked?.day ?? 'mo');
  const setDayId = (day: DayId) => setPicked({ day, today: todayId });
  const [filter, setFilter] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);

  const day = idx.dayById.get(dayId)!;
  const slots = idx.slotsByDay.get(dayId) ?? NO_SLOTS;

  const typesToday = useMemo(() => {
    const present = new Set(slots.flatMap((s) => s.sessions.map((x) => x.type)));
    return SESSION_TYPE_ORDER.filter((t) => present.has(t));
  }, [slots]);

  const sections = useMemo<Section[]>(() => {
    const keep = (s: Session) =>
      filter === 'all' ? true : filter === 'starred' ? sessionHasStar(s) : s.type === filter;
    const sessionHasStar = (s: Session) =>
      prefs.isSessionStarred(s.id) ||
      s.papers.some((p) => prefs.isPaperStarred(p)) ||
      (!!s.linked && prefs.isSessionStarred(s.linked));
    const out: Section[] = [];
    for (const slot of slots) {
      const data = slot.sessions.filter(keep);
      if (data.length) out.push({ kind: 'slot', key: slot.key, start: slot.start, end: slot.end, data });
    }
    if (filter === 'all') {
      for (const e of info.events.filter((ev) => ev.day === day.date)) {
        out.push({ kind: 'events', key: `ev-${e.id}`, start: e.start, end: e.end, data: [e] });
      }
    }
    return out.sort((a, b) => minutesOf(a.start) - minutesOf(b.start) || (a.kind === 'events' ? -1 : 1));
  }, [slots, filter, prefs, info.events, day.date]);

  const isToday = dayId === todayId;
  const liveIndex = isToday
    ? sections.findIndex((s) => s.kind === 'slot' && minutesOf(hm) >= minutesOf(s.start) && minutesOf(hm) < minutesOf(s.end))
    : -1;
  const nextIndex = isToday ? sections.findIndex((s) => minutesOf(s.start) > minutesOf(hm)) : -1;
  const jumpIndex = liveIndex >= 0 ? liveIndex : nextIndex;

  const jumpToNow = () => {
    if (jumpIndex < 0) return;
    haptic.tap();
    listRef.current?.scrollToLocation({ sectionIndex: jumpIndex, itemIndex: 0, viewOffset: 0, animated: true });
  };

  const sessionCount = slots.reduce((n, s) => n + s.sessions.length, 0);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.band, { paddingTop: insets.top + 6 }]}>
        <SkyBackdrop sunSize={120} top={insets.top - 30} right={-60} bodyOpacity={0.5} />
        <View style={styles.bandInner}>
          <Animated.View style={[styles.titleRow, titleRowStyle]}>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Animated.View style={[{ transformOrigin: 'left center' }, titleStyle]}>
                <AppText variant="title" tint="#fff" maxFontSizeMultiplier={1.2}>
                  Program
                </AppText>
              </Animated.View>
              <Animated.View style={[{ overflow: 'hidden' }, fadeOutStyle]}>
                <AppText variant="caption" tint="rgba(255,255,255,0.85)" numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {day.name}, December {Number(day.date.slice(8))} · {sessionCount} sessions
                </AppText>
              </Animated.View>
            </View>
            <Pressable
              onPress={() => {
                haptic.tap();
                router.push({ pathname: '/glance', params: { day: dayId } });
              }}
              style={({ pressed }) => pressed && styles.bandPressed}
              accessibilityRole="button"
              accessibilityLabel="Program at a glance">
              <GlassSurface variant="clear" scheme="dark" capsule style={styles.nowButton} fallbackStyle={styles.bandGlassFallback}>
                <Icon name="grid" size={13} color="#fff" />
                <AppText variant="label" tint="#fff" maxFontSizeMultiplier={1.2}>
                  Grid
                </AppText>
              </GlassSurface>
            </Pressable>
            {jumpIndex >= 0 && (
              <Pressable onPress={jumpToNow} style={({ pressed }) => pressed && styles.bandPressed} accessibilityRole="button">
                <GlassSurface variant="clear" scheme="dark" capsule style={styles.nowButton} fallbackStyle={styles.bandGlassFallback}>
                  {liveIndex >= 0 ? <LiveDot color="#fff" size={7} /> : <Icon name="clock" size={13} color="#fff" />}
                  <AppText variant="label" tint="#fff" maxFontSizeMultiplier={1.2}>
                    {liveIndex >= 0 ? 'Now' : 'Next'}
                  </AppText>
                </GlassSurface>
              </Pressable>
            )}
          </Animated.View>
          <View style={styles.days}>
            {idx.days.map((d) => {
              const selected = d.id === dayId;
              return (
                <Pressable
                  key={d.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${d.name}, December ${Number(d.date.slice(8))}`}
                  onPress={() => {
                    haptic.tap();
                    setDayId(d.id);
                    setFilter('all');
                    listRef.current?.scrollToLocation({ sectionIndex: 0, itemIndex: 0, viewOffset: 200, animated: false });
                  }}
                  style={{ flex: 1 }}>
                  <Animated.View
                    style={[styles.dayPill, selected ? styles.dayPillOn : GLASS ? undefined : styles.dayPillOff, pillStyle]}>
                    {/* Unselected days sit on a clear glass layer over the sky on iOS 26. */}
                    {GLASS && !selected && (
                      <GlassSurface variant="clear" scheme="dark" style={[StyleSheet.absoluteFill, { borderRadius: 16 }]} />
                    )}
                    <Animated.View style={[{ overflow: 'hidden', alignItems: 'center' }, weekdayStyle]}>
                      <AppText
                        variant="overline"
                        tint={selected ? Palette.ocean : 'rgba(255,255,255,0.85)'}
                        style={{ fontSize: 10.5 }}
                        maxFontSizeMultiplier={1.1}>
                        {d.short}
                      </AppText>
                    </Animated.View>
                    <AppText
                      variant="heading"
                      tint={selected ? Palette.ocean : '#fff'}
                      style={{ fontSize: 20, lineHeight: 24, fontVariant: ['tabular-nums'] }}
                      maxFontSizeMultiplier={1.2}>
                      {Number(d.date.slice(8))}
                    </AppText>
                    {d.id === todayId && <View style={[styles.todayDot, { backgroundColor: selected ? theme.live : '#fff' }]} />}
                  </Animated.View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <SectionList
        ref={listRef}
        onScroll={(e) => scrollY.set(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        sections={sections}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="never"
        stickySectionHeadersEnabled
        initialNumToRender={14}
        windowSize={11}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
          />
        }
        onScrollToIndexFailed={() => {}}
        contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.six }}
        ListHeaderComponent={
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            <Pill label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
            <Pill label="Starred" icon="starFill" selected={filter === 'starred'} color="#E09612" onPress={() => setFilter('starred')} />
            {typesToday.map((t) => {
              const st = sessionTypeStyle(t);
              return <Pill key={t} label={st.label} selected={filter === t} color={st.color} onPress={() => setFilter(t)} />;
            })}
          </ScrollView>
        }
        renderSectionHeader={({ section }) =>
          section.kind === 'slot' ? (
            <SlotHeader
              start={section.start}
              end={section.end}
              count={section.data.length}
              live={isToday && minutesOf(hm) >= minutesOf(section.start) && minutesOf(hm) < minutesOf(section.end)}
              use24h={prefs.use24h}
            />
          ) : null
        }
        renderItem={({ item, section }) => (
          <View style={styles.itemWrap}>
            {section.kind === 'slot' ? (
              <SessionCard session={item as Session} now={now} />
            ) : (
              <View style={[styles.eventStrip, { backgroundColor: theme.surfaceMuted }]}>
                <EventRow event={item as ConferenceEvent} now={now} />
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={
          filter === 'starred' ? (
            <EmptyState
              icon="star"
              art="hibiscus"
              title="Nothing starred this day"
              body="Tap the star on any session or paper and it will show up here and in My CDC."
            />
          ) : (
            <EmptyState icon="calendar" art="island" title="No sessions" body="Nothing matches this filter." />
          )
        }
        ListFooterComponent={
          sections.length > 0 ? (
            <AppText variant="caption" color="textTertiary" style={{ textAlign: 'center', marginTop: Spacing.four }}>
              All times are Honolulu time (HST, UTC−10)
            </AppText>
          ) : undefined
        }
      />
    </View>
  );
}

function SlotHeader({ start, end, count, live, use24h }: { start: string; end: string; count: number; live: boolean; use24h: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.slotHeader, { backgroundColor: theme.background }]}>
      <View style={styles.slotInner}>
        <AppText variant="heading" style={{ fontVariant: ['tabular-nums'] }} tint={live ? theme.live : theme.text}>
          {formatTime(start, use24h)}
          <AppText variant="callout" color="textSecondary" style={{ fontVariant: ['tabular-nums'] }}>
            {'  '}– {formatTime(end, use24h)}
          </AppText>
        </AppText>
        {live && <Chip label="Live" icon="waves" color={theme.live} solid />}
        <View style={{ flex: 1 }} />
        <AppText variant="caption" color="textTertiary" numberOfLines={1}>
          {count} session{count === 1 ? '' : 's'} · {durationLabel(start, end)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { overflow: 'hidden', borderBottomLeftRadius: Radius.xl, borderBottomRightRadius: Radius.xl },
  bandInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: 14,
    gap: 12,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, overflow: 'hidden' },
  nowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  bandGlassFallback: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  bandPressed: { transform: [{ scale: 0.95 }] },
  days: { flexDirection: 'row', gap: 8 },
  dayPill: {
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 16,
    gap: 1,
  },
  dayPillOn: { backgroundColor: '#fff', boxShadow: '0 6px 16px rgba(0,0,0,0.18)' },
  dayPillOff: { backgroundColor: 'rgba(255,255,255,0.13)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.25)' },
  todayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 1 },
  filters: { gap: 8, paddingHorizontal: Spacing.three, paddingTop: 14, paddingBottom: 4 },
  slotHeader: { paddingTop: 14, paddingBottom: 8 },
  slotInner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
  },
  itemWrap: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three, paddingBottom: 10 },
  eventStrip: { borderRadius: Radius.md, paddingHorizontal: 12, marginTop: 8 },
});
