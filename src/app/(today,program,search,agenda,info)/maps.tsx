import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { FloorPlan, PoiLegend } from '@/components/floor-plan';
import { Icon } from '@/components/ui/icon';
import { Button, Card, haptic, Pill, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Palette, Spacing } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { formatRange, formatDate, hstToEpoch } from '@/data/time';
import type { ConferenceEvent, Session } from '@/data/types';
import { PLAN_ORDER, PLANS, RESORT_LEGEND, resolveLocation, shapeName, type PlanId } from '@/data/venue-maps';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

/** The exhibits plan is a close-up of the Mid-Pacific center and shares its room ids. */
const usagePlan = (p: PlanId): PlanId => (p === 'exhibits' ? 'midpac' : p);

type Selection = { plan: PlanId; ids: string[]; title: string; rooms: string[]; events: ConferenceEvent[] };

export default function MapsScreen() {
  const params = useLocalSearchParams<{ room?: string; plan?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const now = useNow();
  const { use24h } = usePrefs();
  const { idx, info } = useData();

  // Which plan rooms each program room and event lives in.
  const usage = useMemo(() => {
    const rooms = idx.rooms.map((r) => ({ name: r.name, sessions: r.sessions, at: resolveLocation(r.name) }));
    const events = info.events.map((e) => ({ event: e, at: resolveLocation(e.location) }));
    return { rooms, events };
  }, [idx, info.events]);

  const lookup = (plan: PlanId, id: string): Selection => {
    const p = usagePlan(plan);
    const rooms = usage.rooms.filter((r) => r.at.some((g) => g.plan === p && g.ids.includes(id)));
    const events = usage.events.filter((e) => e.at.some((g) => g.plan === p && g.ids.includes(id))).map((e) => e.event);
    const ids = new Set<string>([id]);
    for (const r of rooms) for (const g of r.at) if (g.plan === p) g.ids.forEach((x) => ids.add(x));
    const title = rooms.length === 1 ? rooms[0].name : (shapeName(plan, id) ?? id);
    return { plan, ids: [...ids], title, rooms: rooms.map((r) => r.name), events };
  };

  const initial = useMemo<{ plan: PlanId; sel: Selection | null }>(() => {
    if (params.room) {
      const hit = resolveLocation(params.room)[0];
      if (hit) {
        const sel = lookup(hit.plan, hit.ids[0]);
        const exact = usage.rooms.find((r) => r.name === params.room);
        return {
          plan: hit.plan,
          sel: { ...sel, ids: [...new Set([...hit.ids, ...sel.ids])], title: params.room, rooms: exact ? [exact.name] : sel.rooms },
        };
      }
    }
    const p = params.plan && params.plan in PLANS ? (params.plan as PlanId) : 'midpac';
    return { plan: p, sel: null };
    // Only on first render: later taps drive the selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [planId, setPlanId] = useState<PlanId>(initial.plan);
  const [selection, setSelection] = useState<Selection | null>(initial.sel);
  const plan = PLANS[planId];

  const usedIds = useMemo(() => {
    const p = usagePlan(planId);
    const set = new Set<string>();
    for (const r of usage.rooms) for (const g of r.at) if (g.plan === p) g.ids.forEach((x) => set.add(x));
    for (const e of usage.events) for (const g of e.at) if (g.plan === p) g.ids.forEach((x) => set.add(x));
    return set;
  }, [usage, planId]);

  const liveIds = useMemo(() => {
    const p = usagePlan(planId);
    const set = new Set<string>();
    for (const r of usage.rooms) {
      const live = r.sessions.some((s) => {
        const t = idx.sessionEpoch(s);
        return t && now >= t.start && now < t.end;
      });
      if (live) for (const g of r.at) if (g.plan === p) g.ids.forEach((x) => set.add(x));
    }
    return set;
  }, [usage, planId, idx, now]);

  const planRooms = useMemo(() => {
    const p = usagePlan(planId);
    const onPlan = new Set(plan.shapes.flatMap((s) => (s.t === 'room' ? [s.id] : [])));
    return usage.rooms
      .filter((r) => r.at.some((g) => g.plan === p && g.ids.some((id) => onPlan.has(id))))
      .map((r) => r.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [usage, planId, plan]);

  const choosePlan = (p: PlanId) => {
    setPlanId(p);
    if (selection && usagePlan(selection.plan) !== usagePlan(p)) setSelection(null);
  };

  const onPressShape = (id: string) => {
    const shape = plan.shapes.find((s) => 'id' in s && s.id === id);
    if (shape?.t === 'building' && shape.to) {
      haptic.tap();
      choosePlan(shape.to);
      return;
    }
    haptic.tap();
    if (selection?.plan === planId && selection.ids.includes(id)) {
      setSelection(null);
      return;
    }
    setSelection(lookup(planId, id));
  };

  const selectRoom = (name: string) => {
    const groups = resolveLocation(name);
    const hit = groups.find((g) => g.plan === usagePlan(planId)) ?? groups[0];
    if (!hit) return;
    // Stay on the exhibits close-up when the room is drawn there too.
    const target = hit.plan === usagePlan(planId) ? planId : hit.plan;
    setPlanId(target);
    setSelection({ ...lookup(target, hit.ids[0]), ids: hit.ids, title: name, rooms: [name] });
  };

  const highlight = selection && usagePlan(selection.plan) === usagePlan(planId) ? selection.ids : [];

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Maps' }} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills} style={styles.pillScroller}>
        {PLAN_ORDER.map((p) => (
          <Pill key={p} label={PLANS[p].short} selected={p === planId} onPress={() => choosePlan(p)} />
        ))}
      </ScrollView>

      <View style={{ gap: 2 }}>
        <AppText variant="heading">{plan.title}</AppText>
        <AppText variant="callout" tint={theme.tint}>
          {plan.where}
        </AppText>
      </View>

      {selection && <SelectionCard selection={selection} now={now} use24h={use24h} onClose={() => setSelection(null)} />}

      <Card style={styles.mapCard}>
        <FloorPlan
          plan={plan}
          highlight={highlight}
          usedIds={planId === 'resort' ? undefined : usedIds}
          liveIds={liveIds}
          onPressShape={onPressShape}
          onPressLink={choosePlan}
        />
      </Card>

      <PoiLegend plan={plan} />

      <View style={styles.how}>
        <Icon name="walk" size={16} color={theme.textSecondary} />
        <AppText variant="callout" color="textSecondary" style={{ flex: 1 }}>
          {plan.how}
        </AppText>
      </View>

      {planId === 'resort' ? (
        <Card style={{ paddingVertical: 4 }}>
          {RESORT_LEGEND.map((l, i) => (
            <Pressable
              key={l.pin}
              onPress={() => (l.to ? choosePlan(l.to) : onPressShape(l.id))}
              style={({ pressed }) => [styles.legendRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }, pressed && { opacity: 0.6 }]}>
              <View style={styles.pin}>
                <AppText variant="label" tint="#fff">
                  {l.pin}
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="subheading">{l.title}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {l.detail}
                </AppText>
              </View>
              {l.to && <Icon name="chevron" size={12} color={theme.textTertiary} weight="semibold" />}
            </Pressable>
          ))}
        </Card>
      ) : (
        planRooms.length > 0 && (
          <>
            <SectionHeader overline="Tap to find" title="CDC rooms here" />
            <View style={styles.roomPills}>
              {planRooms.map((r) => (
                <Pill key={r} label={r} selected={selection?.rooms.length === 1 && selection.rooms[0] === r} onPress={() => selectRoom(r)} />
              ))}
            </View>
          </>
        )
      )}

      <AppText variant="caption" color="textTertiary">
        Redrawn from the hotel floor plans; sizes are approximate. Tap a room to see what's on.
      </AppText>
      {planId !== 'resort' && (
        <Button label="Whole resort map" icon="map" onPress={() => choosePlan('resort')} />
      )}
      {planId === 'resort' && (
        <Button label="Room schedules by building" icon="door" onPress={() => router.push('/venue')} />
      )}
    </Screen>
  );
}

function SelectionCard({
  selection,
  now,
  use24h,
  onClose,
}: {
  selection: Selection;
  now: number;
  use24h: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const router = useRouter();
  const { idx } = useData();

  const sessions: Session[] = selection.rooms
    .flatMap((r) => idx.rooms.find((x) => x.name === r)?.sessions ?? [])
    .filter((s) => (idx.sessionEpoch(s)?.end ?? 0) > now)
    .sort((a, b) => (idx.sessionEpoch(a)?.start ?? 0) - (idx.sessionEpoch(b)?.start ?? 0));
  const events = selection.events
    .filter((e) => hstToEpoch(e.day, e.end) > now)
    .sort((a, b) => hstToEpoch(a.day, a.start) - hstToEpoch(b.day, b.start));

  const current = sessions.find((s) => (idx.sessionEpoch(s)?.start ?? Infinity) <= now);
  const next = sessions.find((s) => s !== current);
  const nextEvent = events[0];
  const plan = PLANS[selection.plan];

  const line = (label: string, title: string, when: string, onPress?: () => void, live = false) => (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.line, pressed && { opacity: 0.6 }]}>
      <AppText variant="overline" tint={live ? theme.live : theme.textSecondary}>
        {label} · {when}
      </AppText>
      <AppText variant="callout" numberOfLines={2}>
        {title}
      </AppText>
    </Pressable>
  );

  const sessionWhen = (s: Session) => {
    const day = idx.dayById.get(s.day as never);
    return `${day ? formatDate(day.date, { weekday: true }) : ''} ${formatRange(s.start, s.end, use24h)}`.trim();
  };

  return (
    <Card style={[styles.selection, { borderColor: `${Palette.coral}66` }]}>
      <View style={styles.selectionHead}>
        <View style={[styles.selPin, { backgroundColor: Palette.coral }]}>
          <Icon name="pin" size={16} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="subheading">{selection.title}</AppText>
          <AppText variant="caption" color="textSecondary">
            {plan.id === 'resort' ? plan.title : `${plan.title} · ${plan.where}`}
          </AppText>
        </View>
        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Clear selection">
          <Icon name="close" size={14} color={theme.textTertiary} />
        </Pressable>
      </View>
      {current && line('Now', current.title, formatRange(current.start, current.end, use24h), () => router.push({ pathname: '/session/[id]', params: { id: current.id } }), true)}
      {next && line('Next', next.title, sessionWhen(next), () => router.push({ pathname: '/session/[id]', params: { id: next.id } }))}
      {nextEvent &&
        line(
          'Event',
          nextEvent.title,
          `${formatDate(nextEvent.day, { weekday: true })} ${formatRange(nextEvent.start, nextEvent.end, use24h)}`,
        )}
      {!current && !next && !nextEvent && (
        <AppText variant="callout" color="textSecondary">
          Nothing else is scheduled here.
        </AppText>
      )}
      {selection.rooms.length > 0 && (
        <View style={styles.selActions}>
          {selection.rooms.map((r) => (
            <Button key={r} label={`${r} schedule`} icon="calendar" onPress={() => router.push({ pathname: '/room/[name]', params: { name: r } })} style={{ flexGrow: 1 }} />
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  pillScroller: { marginHorizontal: -Spacing.three, marginTop: Spacing.two },
  pills: { gap: 8, paddingHorizontal: Spacing.three },
  mapCard: { padding: 8 },
  how: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  roomPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  pin: { width: 24, height: 24, borderRadius: 12, backgroundColor: Palette.coral, alignItems: 'center', justifyContent: 'center' },
  selection: { gap: 10, borderWidth: 1.5 },
  selectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  selPin: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  line: { gap: 2 },
  selActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
