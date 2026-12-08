import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useColorScheme, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { haptic, Pill } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { sessionTypeStyle } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { formatRange, formatTime, hstParts, minutesOf } from '@/data/time';
import type { DayId, Paper, Session } from '@/data/types';
import { useTheme } from '@/hooks/use-theme';

/** A starred session or talk with its resolved day, time and room. */
export type AgendaItem =
  | {
      kind: 'session';
      id: string;
      day: DayId;
      start: string;
      end: string;
      room: string;
      session: Session;
    }
  | {
      kind: 'paper';
      id: string;
      day: DayId;
      start: string;
      end: string;
      room: string;
      paper: Paper;
      sessionId: string;
    };

const PPM = 2; // points per minute: a 20-minute talk is 40 pt tall
const TIME_W = 44;
const MIN_BLOCK = 26;

type Placed = { item: AgendaItem; lane: number; lanes: number };

/**
 * Side-by-side layout for overlapping picks, like a calendar day view: items that overlap
 * (directly or through a chain) form a cluster, and each gets the first free lane in it.
 */
function placeItems(items: AgendaItem[]): Placed[] {
  const sorted = [...items].sort((a, b) => minutesOf(a.start) - minutesOf(b.start) || minutesOf(b.end) - minutesOf(a.end));
  const placed: Placed[] = [];
  let cluster: Placed[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const p of cluster) p.lanes = laneEnds.length;
    placed.push(...cluster);
    cluster = [];
    laneEnds = [];
  };
  for (const item of sorted) {
    const start = minutesOf(item.start);
    // Lay out by drawn height: short talks (RI talks are 3 minutes) get a minimum block
    // height, so they must not be stacked on top of the next talk.
    const end = Math.max(minutesOf(item.end), start + (MIN_BLOCK + 2) / PPM);
    if (start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((e) => e <= start);
    if (lane < 0) lane = laneEnds.push(end) - 1;
    else laneEnds[lane] = end;
    cluster.push({ item, lane, lanes: 0 });
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return placed;
}

/** Calendar day view of the user's picks: one day at a time, blocks sized by duration. */
export function MyCalendar({ items, conflicts, now }: { items: AgendaItem[]; conflicts: Map<string, string>; now: number }) {
  const theme = useTheme();
  const prefs = usePrefs();
  const { idx, info } = useData();
  const { date: today, hm: nowHm } = hstParts(now);

  const days = useMemo(() => idx.days.filter((d) => items.some((it) => it.day === d.id)), [idx.days, items]);
  const defaultDay = (days.find((d) => d.date === today) ?? days.find((d) => d.date > today) ?? days[0])?.id;
  const [picked, setPicked] = useState<DayId | undefined>(undefined);
  // Fall back if the picked day has no picks left (e.g. everything on it was unstarred).
  const dayId = picked && days.some((d) => d.id === picked) ? picked : defaultDay;
  const day = dayId ? idx.dayById.get(dayId) : undefined;

  const layout = useMemo(() => {
    const list = items.filter((it) => it.day === dayId);
    if (!list.length || !day) return null;
    const startMin = Math.floor(Math.min(...list.map((it) => minutesOf(it.start))) / 60) * 60;
    const endMin = Math.max(startMin + 120, Math.ceil(Math.max(...list.map((it) => minutesOf(it.end))) / 60) * 60);
    const breaks = info.events.filter(
      (e) =>
        e.day === day.date &&
        (e.kind === 'break' || e.kind === 'meal') &&
        minutesOf(e.end) > startMin &&
        minutesOf(e.start) < endMin,
    );
    return { placed: placeItems(list), startMin, endMin, breaks };
  }, [items, dayId, day, info.events]);

  if (!layout || !day) return null;

  const y = (hm: string) => (Math.min(Math.max(minutesOf(hm), layout.startMin), layout.endMin) - layout.startMin) * PPM;
  const height = (layout.endMin - layout.startMin) * PPM;
  const hours: number[] = [];
  for (let m = layout.startMin; m <= layout.endMin; m += 60) hours.push(m);
  const showNow = today === day.date && minutesOf(nowHm) >= layout.startMin && minutesOf(nowHm) <= layout.endMin;

  return (
    <View style={{ gap: 12 }}>
      {days.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {days.map((d) => (
            <Pill
              key={d.id}
              label={`${d.short} ${Number(d.date.slice(8))} · ${items.filter((it) => it.day === d.id).length}`}
              selected={d.id === dayId}
              onPress={() => setPicked(d.id)}
            />
          ))}
        </ScrollView>
      )}

      <View style={{ flexDirection: 'row', height: height + 12, paddingTop: 6 }}>
        <View style={{ width: TIME_W }}>
          {hours.map((m) => (
            <AppText
              key={m}
              variant="caption"
              color="textTertiary"
              maxFontSizeMultiplier={1.2}
              style={[styles.hourLabel, { top: (m - layout.startMin) * PPM - 8 }]}>
              {formatTime(`${String(m / 60).padStart(2, '0')}:00`, prefs.use24h).replace(':00', '')}
            </AppText>
          ))}
        </View>

        <View style={{ flex: 1 }}>
          {hours.map((m) => (
            <View
              key={m}
              style={[
                styles.hourLine,
                {
                  top: (m - layout.startMin) * PPM,
                  backgroundColor: theme.border,
                },
              ]}
            />
          ))}
          {layout.breaks.map((b) => (
            <View
              key={b.id}
              style={[
                styles.breakBand,
                {
                  top: y(b.start),
                  height: y(b.end) - y(b.start),
                  backgroundColor: `${theme.accent}10`,
                },
              ]}>
              <Icon name="coffee" size={11} color={theme.accent} />
              <AppText
                variant="caption"
                tint={theme.accent}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                style={{ fontSize: 11 }}>
                {b.title}
              </AppText>
            </View>
          ))}
          {layout.placed.map((p) => (
            <Block
              key={`${p.item.kind}-${p.item.id}`}
              placed={p}
              top={y(p.item.start)}
              height={y(p.item.end) - y(p.item.start)}
              clashRoom={conflicts.get(p.item.id)}
              now={now}
              date={day.date}
            />
          ))}
          {showNow && (
            <>
              <View style={[styles.nowLine, { top: y(nowHm), backgroundColor: theme.live }]} />
              <View style={[styles.nowDot, { top: y(nowHm) - 4, backgroundColor: theme.live }]} />
            </>
          )}
        </View>
      </View>
    </View>
  );
}

function Block({
  placed,
  top,
  height,
  clashRoom,
  now,
  date,
}: {
  placed: Placed;
  top: number;
  height: number;
  clashRoom?: string;
  now: number;
  date: string;
}) {
  const theme = useTheme();
  const router = useRouter();
  const prefs = usePrefs();
  const { idx } = useData();
  const dark = useColorScheme() === 'dark';
  const { item, lane, lanes } = placed;

  const session = item.kind === 'session' ? item.session : idx.sessionById.get(item.sessionId);
  const type = sessionTypeStyle(session?.type ?? '');
  const title = item.kind === 'session' ? item.session.title : item.paper.title;
  const code = item.kind === 'session' ? item.session.code : item.paper.code || session?.code;
  const { date: today, hm } = hstParts(now);
  const live = today === date && minutesOf(hm) >= minutesOf(item.start) && minutesOf(hm) < minutesOf(item.end);
  const past = today > date || (today === date && minutesOf(hm) >= minutesOf(item.end));
  const h = Math.max(height - 2, MIN_BLOCK);
  const roomy = h >= 64;
  const titleLines = Math.max(1, Math.floor((h - (roomy ? 40 : 22)) / 15));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatRange(item.start, item.end, prefs.use24h)}, ${title}, ${item.room}${clashRoom ? `, overlaps with a pick in ${clashRoom}` : ''}`}
      onPress={() => {
        haptic.tap();
        if (item.kind === 'session') router.push({ pathname: '/session/[id]', params: { id: item.id } });
        else router.push({ pathname: '/paper/[id]', params: { id: item.id } });
      }}
      style={({ pressed }) => [
        styles.block,
        {
          top: top + 1,
          height: h,
          left: `${(lane / lanes) * 100}%`,
          width: `${100 / lanes}%`,
          // Opaque base so hour lines don't show through; the type tint sits on top.
          backgroundColor: theme.background,
          borderLeftColor: type.color,
          borderColor: clashRoom ? theme.accent : live ? theme.live : 'transparent',
        },
        pressed && { opacity: 0.7 },
      ]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? `${type.color}38` : `${type.color}1F` }]} />
      <View style={{ gap: 2, opacity: past ? 0.55 : 1 }}>
        <View style={styles.blockTop}>
          <AppText
            variant="label"
            tint={type.color}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={{ fontSize: 11, flexShrink: 1 }}>
            {h > 34
              ? item.kind === 'paper'
                ? `Talk · ${code}`
                : `${type.label} · ${code}`
              : // Too short for a title line: put the title next to the code.
                `${code} · ${title}`}
          </AppText>
          {clashRoom && <Icon name="warning" size={11} color={theme.accent} />}
        </View>
        {h > 34 && (
          <AppText
            variant="caption"
            numberOfLines={titleLines}
            maxFontSizeMultiplier={1.2}
            style={{ fontSize: 12, lineHeight: 15, fontWeight: '600' }}>
            {title}
          </AppText>
        )}
        {roomy && (
          <AppText variant="caption" color="textSecondary" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 11 }}>
            {formatRange(item.start, item.end, prefs.use24h)} · {item.room}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hourLabel: {
    position: 'absolute',
    right: 8,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  hourLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  breakBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 6,
    borderRadius: 6,
  },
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
  blockTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2 },
  nowDot: {
    position: 'absolute',
    left: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
