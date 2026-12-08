import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useColorScheme, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { GlassSurface, glassStyles } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icon';
import { haptic, Pill } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, Spacing, sessionTypeStyle } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { formatTime, hstParts, minutesOf } from '@/data/time';
import type { DayId, Session } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

const TIME_W = 46;
const COL_W = 128;
const HEADER_H = 38;
const ZOOMS = [1.4, 2.4]; // points per minute
const GRID_TOP = 10;

const trackNumber = (code: string) => Number(/(\d+)$/.exec(code)?.[1] ?? 0);

export default function GlanceScreen() {
  const params = useLocalSearchParams<{ day?: string }>();
  const theme = useTheme();
  const router = useRouter();
  const now = useNow();
  const prefs = usePrefs();
  const { idx, info } = useData();
  const [dayId, setDayId] = useState<DayId>((params.day as DayId) ?? 'tu');
  const [zoom, setZoom] = useState(0);
  const ppm = ZOOMS[zoom];
  const day = idx.dayById.get(dayId)!;

  const scrollX = useSharedValue(0);
  const onScrollX = useAnimatedScrollHandler((e) => {
    scrollX.set(e.contentOffset.x);
  });
  const headerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -scrollX.get() }] }));

  const layout = useMemo(() => {
    const sessions = idx.sessionsByDay.get(dayId) ?? [];
    // Rooms ordered by PaperPlaza track number, so columns match the official glance.
    const roomTrack = new Map<string, number>();
    for (const s of sessions) {
      const t = trackNumber(s.code);
      roomTrack.set(s.room, Math.min(roomTrack.get(s.room) ?? 99, t || 99));
    }
    const rooms = [...roomTrack.keys()].sort((a, b) => roomTrack.get(a)! - roomTrack.get(b)! || a.localeCompare(b));
    const timed = sessions.filter((s) => s.start && s.end);
    const first = Math.min(...timed.map((s) => minutesOf(s.start!)));
    const last = Math.max(...timed.map((s) => minutesOf(s.end!)));
    const startMin = Math.floor(first / 60) * 60;
    const endMin = Math.ceil(last / 60) * 60;
    const date = idx.dayById.get(dayId)?.date;
    const breaks = info.events.filter((e) => e.day === date && e.kind === 'break');
    return { sessions: timed, rooms, startMin, endMin, breaks };
  }, [idx, dayId, info.events]);

  const height = (layout.endMin - layout.startMin) * ppm;
  const width = layout.rooms.length * COL_W;
  const y = (hm: string) => (minutesOf(hm) - layout.startMin) * ppm;
  const hours: number[] = [];
  for (let m = layout.startMin; m <= layout.endMin; m += 60) hours.push(m);

  const { date: today, hm: nowHm } = hstParts(now);
  const showNow =
    today === day.date && minutesOf(nowHm) >= layout.startMin && minutesOf(nowHm) <= layout.endMin;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{ title: 'At a glance', headerTransparent: false, headerStyle: { backgroundColor: theme.background } }}
      />
      <View style={styles.controls}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: Spacing.three }}>
          {idx.days.map((d) => (
            <Pill
              key={d.id}
              label={`${d.short} ${Number(d.date.slice(8))}`}
              selected={d.id === dayId}
              onPress={() => setDayId(d.id)}
            />
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={zoom ? 'Zoom out' : 'Zoom in'}
            onPress={() => {
              haptic.tap();
              setZoom((z) => (z ? 0 : 1));
            }}
            style={({ pressed }) => pressed && { transform: [{ scale: 0.94 }] }}>
            <GlassSurface
              style={styles.zoom}
              glassStyle={glassStyles.noBorder}
              fallbackStyle={{ backgroundColor: theme.backgroundElement, borderColor: theme.border }}>
              <Icon name={zoom ? 'zoomOut' : 'zoomIn'} size={16} color={theme.tint} />
            </GlassSurface>
          </Pressable>
        </ScrollView>
      </View>

      {/* Room headers follow the grid's horizontal scroll. */}
      <View style={[styles.headerRow, { borderBottomColor: theme.border, backgroundColor: theme.background }]}>
        <View style={{ width: TIME_W }} />
        <View style={{ flex: 1, overflow: 'hidden' }}>
          <Animated.View style={[{ flexDirection: 'row', width }, headerStyle]}>
            {layout.rooms.map((r) => (
              <Pressable
                key={r}
                onPress={() => router.push({ pathname: '/room/[name]', params: { name: r } })}
                style={[styles.roomHead, { width: COL_W }]}>
                <AppText variant="label" numberOfLines={2} style={{ textAlign: 'center', fontSize: 12 }}>
                  {r}
                </AppText>
              </Pressable>
            ))}
          </Animated.View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.six }}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: TIME_W, height: height + 16, marginTop: GRID_TOP }}>
            {hours.map((m) => (
              <AppText
                key={m}
                variant="caption"
                color="textTertiary"
                style={[styles.hourLabel, { top: (m - layout.startMin) * ppm - 8 }]}>
                {formatTime(`${String(m / 60).padStart(2, '0')}:00`, prefs.use24h).replace(':00', '')}
              </AppText>
            ))}
            {showNow && (
              <View style={[styles.nowDot, { top: y(nowHm) - 3, backgroundColor: theme.live }]} />
            )}
          </View>

          <Animated.ScrollView horizontal onScroll={onScrollX} scrollEventThrottle={16} showsHorizontalScrollIndicator={false}>
            <View style={{ width, height: height + 16, marginTop: GRID_TOP }}>
              {hours.map((m) => (
                <View
                  key={m}
                  style={[styles.hourLine, { top: (m - layout.startMin) * ppm, width, backgroundColor: theme.border }]}
                />
              ))}
              {layout.rooms.map((r, i) => (
                <View key={r} style={[styles.colLine, { left: i * COL_W, height, backgroundColor: theme.border }]} />
              ))}
              {layout.breaks.map((b) => (
                <View
                  key={b.id}
                  style={[
                    styles.breakBand,
                    { top: y(b.start), height: (minutesOf(b.end) - minutesOf(b.start)) * ppm, width, backgroundColor: `${theme.accent}12` },
                  ]}>
                  <Icon name="coffee" size={12} color={theme.accent} />
                  <AppText variant="caption" tint={theme.accent} style={{ fontSize: 11 }}>
                    {b.title}
                  </AppText>
                </View>
              ))}
              {layout.sessions.map((s) => (
                <Block
                  key={s.id}
                  session={s}
                  top={y(s.start!)}
                  height={(minutesOf(s.end!) - minutesOf(s.start!)) * ppm}
                  left={layout.rooms.indexOf(s.room) * COL_W}
                  now={now}
                />
              ))}
              {showNow && <View style={[styles.nowLine, { top: y(nowHm), width, backgroundColor: theme.live }]} />}
            </View>
          </Animated.ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

function Block({ session, top, height, left, now }: { session: Session; top: number; height: number; left: number; now: number }) {
  const theme = useTheme();
  const router = useRouter();
  const { idx } = useData();
  const prefs = usePrefs();
  const dark = useColorScheme() === 'dark';
  const type = sessionTypeStyle(session.type);
  const starred = prefs.isSessionStarred(session.id);
  const t = idx.sessionEpoch(session);
  const live = t != null && now >= t.start && now < t.end;
  const lines = Math.max(1, Math.floor((height - 24) / 14));

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/session/[id]', params: { id: session.id } })}
      style={({ pressed }) => [
        styles.block,
        {
          top: top + 1,
          left: left + 3,
          height: Math.max(height - 2, 20),
          width: COL_W - 6,
          backgroundColor: `${type.color}${dark ? '33' : '1F'}`,
          borderLeftColor: type.color,
          borderColor: starred ? '#F5A524' : live ? theme.live : 'transparent',
        },
        pressed && { opacity: 0.7 },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <AppText variant="label" tint={type.color} style={{ fontSize: 10.5 }} maxFontSizeMultiplier={1.1}>
          {session.code}
        </AppText>
        {starred && <Icon name="starFill" size={10} color="#F5A524" />}
      </View>
      {height > 26 && (
        <AppText variant="caption" numberOfLines={lines} style={{ fontSize: 11, lineHeight: 14 }} maxFontSizeMultiplier={1.1}>
          {session.title}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  controls: { paddingVertical: 8 },
  zoom: {
    width: 38,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRow: { flexDirection: 'row', height: HEADER_H, borderBottomWidth: StyleSheet.hairlineWidth },
  roomHead: { justifyContent: 'center', paddingHorizontal: 6 },
  hourLabel: { position: 'absolute', right: 6, fontSize: 11, fontVariant: ['tabular-nums'] },
  hourLine: { position: 'absolute', left: 0, height: StyleSheet.hairlineWidth },
  colLine: { position: 'absolute', top: 0, width: StyleSheet.hairlineWidth },
  breakBand: { position: 'absolute', left: 0, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 8 },
  block: {
    position: 'absolute',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderWidth: 1.5,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 2,
    overflow: 'hidden',
  },
  nowLine: { position: 'absolute', left: 0, height: 2 },
  nowDot: { position: 'absolute', right: -4, width: 8, height: 8, borderRadius: 4 },
});
