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

const PPM = 2; // day view: points per minute, so a 20-minute talk is 40 pt tall
const PPM_WEEK = 1.4; // week view is denser
const TIME_W = 44;
const MIN_BLOCK = 26;

type Placed = { item: AgendaItem; lane: number; lanes: number };

/**
 * Side-by-side layout for overlapping picks, like a calendar day view: items that overlap
 * (directly or through a chain) form a cluster, and each gets the first free lane in it.
 */
function placeItems(items: AgendaItem[], ppm: number): Placed[] {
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
    const end = Math.max(minutesOf(item.end), start + (MIN_BLOCK + 2) / ppm);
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
/**
 * Calendar of the user's picks. Opens on the whole conference week (one column per day);
 * tapping a day's header zooms into that day, and "Week" goes back.
 */
export function MyCalendar({ items, conflicts, now }: { items: AgendaItem[]; conflicts: Map<string, string>; now: number }) {
  const { idx } = useData();
  const [view, setView] = useState<'week' | DayId>('week');
  const pickDays = useMemo(() => idx.days.filter((d) => items.some((it) => it.day === d.id)), [idx.days, items]);
  // Fall back to the week if the zoomed day has no picks left.
  const dayView = view !== 'week' && pickDays.some((d) => d.id === view) ? view : null;

  return (
    <View style={{ gap: 12 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        <Pill label="Week" icon="calendar" selected={!dayView} onPress={() => setView('week')} />
        {pickDays.map((d) => (
          <Pill
            key={d.id}
            label={`${d.short} ${Number(d.date.slice(8))} · ${items.filter((it) => it.day === d.id).length}`}
            selected={d.id === dayView}
            onPress={() => setView(d.id)}
          />
        ))}
      </ScrollView>
      {dayView ? (
        <DayGrid items={items} conflicts={conflicts} now={now} dayId={dayView} />
      ) : (
        <WeekGrid items={items} conflicts={conflicts} now={now} onOpenDay={(id) => setView(id)} />
      )}
    </View>
  );
}

function hourMarks(startMin: number, endMin: number) {
  const hours: number[] = [];
  for (let m = startMin; m <= endMin; m += 60) hours.push(m);
  return hours;
}

function HourLabels({ startMin, endMin, ppm }: { startMin: number; endMin: number; ppm: number }) {
  const prefs = usePrefs();
  return (
    <View style={{ width: TIME_W }}>
      {hourMarks(startMin, endMin).map((m) => (
        <AppText
          key={m}
          variant="caption"
          color="textTertiary"
          maxFontSizeMultiplier={1.2}
          style={[styles.hourLabel, { top: (m - startMin) * ppm - 8 }]}>
          {formatTime(`${String(m / 60).padStart(2, '0')}:00`, prefs.use24h).replace(':00', '')}
        </AppText>
      ))}
    </View>
  );
}

function HourLines({ startMin, endMin, ppm }: { startMin: number; endMin: number; ppm: number }) {
  const theme = useTheme();
  return (
    <>
      {hourMarks(startMin, endMin).map((m) => (
        <View key={m} style={[styles.hourLine, { top: (m - startMin) * ppm, backgroundColor: theme.border }]} />
      ))}
    </>
  );
}

/** Hour range covering all the given picks, on whole hours, at least two hours tall. */
function timeRange(list: AgendaItem[]) {
  const startMin = Math.floor(Math.min(...list.map((it) => minutesOf(it.start))) / 60) * 60;
  const endMin = Math.max(startMin + 120, Math.ceil(Math.max(...list.map((it) => minutesOf(it.end))) / 60) * 60);
  return { startMin, endMin };
}

/** The whole conference: one column per day, Monday to Friday, on a shared time scale. */
function WeekGrid({
  items,
  conflicts,
  now,
  onOpenDay,
}: {
  items: AgendaItem[];
  conflicts: Map<string, string>;
  now: number;
  onOpenDay: (id: DayId) => void;
}) {
  const theme = useTheme();
  const { idx } = useData();
  const { date: today, hm: nowHm } = hstParts(now);

  const layout = useMemo(() => {
    if (!items.length) return null;
    const { startMin, endMin } = timeRange(items);
    const columns = idx.days.map((d) => ({
      day: d,
      placed: placeItems(
        items.filter((it) => it.day === d.id),
        PPM_WEEK,
      ),
    }));
    return { startMin, endMin, columns };
  }, [items, idx.days]);
  if (!layout) return null;

  const { startMin, endMin } = layout;
  const y = (hm: string) => (Math.min(Math.max(minutesOf(hm), startMin), endMin) - startMin) * PPM_WEEK;
  const height = (endMin - startMin) * PPM_WEEK;
  const nowIn = minutesOf(nowHm) >= startMin && minutesOf(nowHm) <= endMin;

  return (
    <View>
      <View style={[styles.weekHead, { borderBottomColor: theme.border }]}>
        <View style={{ width: TIME_W }} />
        {layout.columns.map(({ day, placed }) => {
          const isToday = day.date === today;
          return (
            <Pressable
              key={day.id}
              accessibilityRole="button"
              accessibilityLabel={`${day.name}, ${placed.length} pick${placed.length === 1 ? '' : 's'}. Open day view.`}
              disabled={!placed.length}
              onPress={() => {
                haptic.tap();
                onOpenDay(day.id);
              }}
              style={({ pressed }) => [styles.weekDay, pressed && { opacity: 0.6 }]}>
              <AppText
                variant="label"
                tint={isToday ? theme.live : undefined}
                color={isToday ? undefined : 'textSecondary'}
                maxFontSizeMultiplier={1.2}
                style={{ fontSize: 12 }}>
                {day.short}
              </AppText>
              <View style={[styles.weekDate, isToday && { backgroundColor: theme.live }]}>
                <AppText variant="label" tint={isToday ? '#fff' : undefined} maxFontSizeMultiplier={1.2} style={{ fontSize: 15 }}>
                  {Number(day.date.slice(8))}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', height: height + 12, paddingTop: 6 }}>
        <HourLabels startMin={startMin} endMin={endMin} ppm={PPM_WEEK} />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <HourLines startMin={startMin} endMin={endMin} ppm={PPM_WEEK} />
          </View>
          {layout.columns.map(({ day, placed }, i) => (
            <View
              key={day.id}
              style={[
                styles.weekCol,
                i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: theme.border },
                day.date === today && { backgroundColor: `${theme.live}08` },
              ]}>
              {placed.map((p) => (
                <Block
                  key={`${p.item.kind}-${p.item.id}`}
                  placed={p}
                  top={y(p.item.start)}
                  height={y(p.item.end) - y(p.item.start)}
                  clashRoom={conflicts.get(p.item.id)}
                  now={now}
                  date={day.date}
                  compact
                />
              ))}
              {day.date === today && nowIn && <View style={[styles.nowLine, { top: y(nowHm), backgroundColor: theme.live }]} />}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** One day in detail: wider blocks with times and rooms, plus coffee breaks. */
function DayGrid({
  items,
  conflicts,
  now,
  dayId,
}: {
  items: AgendaItem[];
  conflicts: Map<string, string>;
  now: number;
  dayId: DayId;
}) {
  const theme = useTheme();
  const { idx, info } = useData();
  const { date: today, hm: nowHm } = hstParts(now);
  const day = idx.dayById.get(dayId);

  const layout = useMemo(() => {
    const list = items.filter((it) => it.day === dayId);
    if (!list.length || !day) return null;
    const { startMin, endMin } = timeRange(list);
    const breaks = info.events.filter(
      (e) =>
        e.day === day.date &&
        (e.kind === 'break' || e.kind === 'meal') &&
        minutesOf(e.end) > startMin &&
        minutesOf(e.start) < endMin,
    );
    return { placed: placeItems(list, PPM), startMin, endMin, breaks };
  }, [items, dayId, day, info.events]);

  if (!layout || !day) return null;

  const y = (hm: string) => (Math.min(Math.max(minutesOf(hm), layout.startMin), layout.endMin) - layout.startMin) * PPM;
  const height = (layout.endMin - layout.startMin) * PPM;
  const showNow = today === day.date && minutesOf(nowHm) >= layout.startMin && minutesOf(nowHm) <= layout.endMin;

  return (
    <View style={{ flexDirection: 'row', height: height + 12, paddingTop: 6 }}>
      <HourLabels startMin={layout.startMin} endMin={layout.endMin} ppm={PPM} />
      <View style={{ flex: 1 }}>
        <HourLines startMin={layout.startMin} endMin={layout.endMin} ppm={PPM} />
        {layout.breaks.map((b) => (
          <View
            key={b.id}
            style={[styles.breakBand, { top: y(b.start), height: y(b.end) - y(b.start), backgroundColor: `${theme.accent}10` }]}>
            <Icon name="coffee" size={11} color={theme.accent} />
            <AppText variant="caption" tint={theme.accent} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 11 }}>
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
  );
}

function Block({
  placed,
  top,
  height,
  clashRoom,
  now,
  date,
  compact = false,
}: {
  placed: Placed;
  top: number;
  height: number;
  clashRoom?: string;
  now: number;
  date: string;
  /** Week view: narrow columns, so just the code and as much title as fits. */
  compact?: boolean;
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
  const roomy = !compact && h >= 64;
  const titleLines = compact ? Math.max(1, Math.floor((h - 16) / 11)) : Math.max(1, Math.floor((h - (roomy ? 40 : 22)) / 15));
  const showTitle = compact ? h > 28 : h > 34;
  // Week view with overlapping picks: the column is split too thin for words, so just color
  // (and the clash mark). The day view shows the details.
  const tiny = compact && lanes > 1;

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
        compact && styles.blockCompact,
        pressed && { opacity: 0.7 },
      ]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? `${type.color}38` : `${type.color}1F` }]} />
      {tiny ? (
        clashRoom && (
          <View style={styles.tinyMark}>
            <Icon name="warning" size={10} color={theme.accent} />
          </View>
        )
      ) : (
        <View style={{ gap: 2, opacity: past ? 0.55 : 1 }}>
          <View style={styles.blockTop}>
            <AppText
              variant="label"
              tint={type.color}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={{ fontSize: compact ? 9.5 : 11, flexShrink: 1 }}>
              {compact
                ? code
                : h > 34
                  ? item.kind === 'paper'
                    ? `Talk · ${code}`
                    : `${type.label} · ${code}`
                  : // Too short for a title line: put the title next to the code.
                    `${code} · ${title}`}
            </AppText>
            {clashRoom && <Icon name="warning" size={compact ? 9 : 11} color={theme.accent} />}
          </View>
          {showTitle && (
            <AppText
              variant="caption"
              numberOfLines={titleLines}
              maxFontSizeMultiplier={1.2}
              style={
                compact
                  ? { fontSize: 9, lineHeight: 11, fontWeight: '600', letterSpacing: -0.1 }
                  : { fontSize: 12, lineHeight: 15, fontWeight: '600' }
              }>
              {title}
            </AppText>
          )}
          {roomy && (
            <AppText
              variant="caption"
              color="textSecondary"
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={{ fontSize: 11 }}>
              {formatRange(item.start, item.end, prefs.use24h)} · {item.room}
            </AppText>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  weekHead: { flexDirection: 'row', paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  weekDay: { flex: 1, alignItems: 'center', gap: 2 },
  weekDate: { minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  weekCol: { flex: 1 },
  tinyMark: { alignItems: 'center', paddingTop: 2 },
  blockCompact: { paddingHorizontal: 3, paddingVertical: 2, borderRadius: 5, borderLeftWidth: 2.5, borderWidth: 1 },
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
