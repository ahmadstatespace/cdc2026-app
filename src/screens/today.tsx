import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Hero } from '@/components/hero';
import { PeekLink } from '@/components/peek-link';
import { EventRow, SessionCard, useSessionActions } from '@/components/program-items';
import { GlassSurface } from '@/components/ui/glass';
import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Card, Chip, haptic, SectionHeader, Stagger, styles as ui } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, MaxContentWidth, Palette, Radius, Spacing, sessionTypeStyle } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { agoLabel, formatDate, formatRange, formatTime, hstParts, hstToEpoch, minutesOf, PREVIEW_MOMENTS, relativeFromNow } from '@/data/time';
import type { Session } from '@/data/types';
import { useNow, useRealNow } from '@/hooks/use-now';
import { TAB_HREF } from '@/components/tab-context';
import { useTheme } from '@/hooks/use-theme';

const KICKOFF = hstToEpoch('2026-12-14', '08:30');
const WRAP_UP = hstToEpoch('2026-12-18', '20:00');

export default function TodayScreen() {
  const theme = useTheme();
  const router = useRouter();
  const now = useNow();
  const realNow = useRealNow();
  const prefs = usePrefs();
  const { idx, info, program, sync, refresh } = useData();
  const [refreshing, setRefreshing] = useState(false);

  const { date: today, hm } = hstParts(now);
  const day = idx.days.find((d) => d.date === today);
  const phase = now < KICKOFF && !day ? 'before' : now > WRAP_UP ? 'after' : 'during';

  const live = (() => {
    if (!day) return [];
    const list = (idx.sessionsByDay.get(day.id) ?? []).filter((s) => {
      const t = idx.sessionEpoch(s);
      return t && now >= t.start && now < t.end;
    });
    const rank = (s: Session) =>
      (prefs.isSessionStarred(s.id) ? 0 : 10) + (s.type === 'Plenary Session' ? 0 : s.type === 'Tutorial Session' ? 1 : 2);
    return list.sort((a, b) => rank(a) - rank(b));
  })();

  const nextSlot = (() => {
    if (!day) return null;
    const slots = idx.slotsByDay.get(day.id) ?? [];
    return slots.find((s) => s.start && minutesOf(s.start) > minutesOf(hm)) ?? null;
  })();

  const todaysEvents = info.events.filter((e) => e.day === today);
  const upcomingEvents = todaysEvents.filter((e) => hstToEpoch(e.day, e.end) > now);

  const myNext = (() => {
    const items: { at: number; label: string; sub: string; onPress: () => void }[] = [];
    for (const id of prefs.starredSessions) {
      const s = idx.sessionById.get(id);
      const t = s && idx.sessionEpoch(s);
      if (s && t && t.end > now)
        items.push({
          at: t.start,
          label: s.title,
          sub: `${idx.dayById.get(s.day)?.short} ${formatRange(s.start, s.end, prefs.use24h)} · ${s.room}`,
          onPress: () => router.push({ pathname: '/session/[id]', params: { id: s.id } }),
        });
    }
    for (const id of prefs.starredPapers) {
      const p = idx.paperById.get(id);
      const s = p && idx.sessionById.get(p.s);
      const d = s && idx.dayById.get(s.day);
      if (p && s && d && p.start && p.end && hstToEpoch(d.date, p.end) > now)
        items.push({
          at: hstToEpoch(d.date, p.start),
          label: p.title,
          sub: `${d.short} ${formatTime(p.start, prefs.use24h)} · ${p.code} · ${s.room}`,
          onPress: () => router.push({ pathname: '/paper/[id]', params: { id: p.id } }),
        });
    }
    return items.sort((a, b) => a.at - b.at)[0] ?? null;
  })();

  const plenaryToday = day ? info.plenaries.find((p) => idx.sessionById.get(p.sessionId)?.day === day.id) : undefined;

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const startPreview = (date: string, time: string) => {
    haptic.success();
    prefs.update({ demo: { target: hstToEpoch(date, time), setAt: Date.now() } });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.six }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}>
      <Hero>
        <AppText variant="overline" tint="rgba(255,255,255,0.85)">
          IEEE CDC 2026 · Honolulu
        </AppText>
        <AppText variant="display" tint="#fff" style={{ marginTop: Spacing.two }}>
          Aloha
        </AppText>
        <AppText variant="callout" tint="rgba(255,255,255,0.9)" style={{ maxWidth: 250 }}>
          {info.conference.name}
        </AppText>
        <View style={styles.heroMeta}>
          <HeroTag icon="calendar" text={info.conference.dates.replace(', 2026', '')} />
          <HeroTag icon="clock" text={`${formatTime(hm, prefs.use24h)} in Honolulu`} />
          <HeroTag icon="pin" text="Hilton Hawaiian Village" />
        </View>
        {prefs.demo && (
          <Pressable onPress={() => prefs.update({ demo: null })} style={styles.previewBadge}>
            <Icon name="play" size={13} color={Palette.deepOcean} />
            <AppText variant="label" tint={Palette.deepOcean}>
              Preview mode · {formatDate(today, { weekday: true })} — tap to exit
            </AppText>
          </Pressable>
        )}
      </Hero>

      <Stagger style={styles.body}>
        {info.announcements.map((a) => (
          <Card
            key={a.id}
            style={[styles.announcement, a.level === 'important' && { borderColor: `${theme.accent}66` }]}>
            <View style={[styles.annIcon, { backgroundColor: `${a.level === 'important' ? theme.accent : theme.tint}1C` }]}>
              <Icon name="megaphone" size={18} color={a.level === 'important' ? theme.accent : theme.tint} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="subheading">{a.title}</AppText>
              <AppText variant="callout" color="textSecondary">
                {a.body}
              </AppText>
            </View>
          </Card>
        ))}

        {phase === 'before' && <Countdown now={now} onPreview={startPreview} />}

        {phase === 'after' && (
          <Card style={{ gap: 6 }}>
            <AppText variant="heading">Mahalo for joining CDC 2026</AppText>
            <AppText variant="callout" color="textSecondary">
              The full program, abstracts and your starred talks stay available here. A hui hou — until we meet again.
            </AppText>
          </Card>
        )}

        {myNext && (
          <Card onPress={myNext.onPress} style={styles.myNext}>
            <View style={[styles.annIcon, { backgroundColor: '#F5A52422' }]}>
              <Icon name="starFill" size={18} color="#F5A524" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="overline" color="textSecondary">
                {myNext.at <= now ? 'Yours · live now' : `Your next · ${relativeFromNow(myNext.at, now)}`}
              </AppText>
              <AppText variant="subheading" numberOfLines={2}>
                {myNext.label}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {myNext.sub}
              </AppText>
            </View>
            <Icon name="chevron" size={13} color={theme.textTertiary} />
          </Card>
        )}

        {phase === 'during' && day && (
          <>
            <SectionHeader
              overline={formatDate(day.date, { weekday: true })}
              title={live.length ? 'Happening now' : 'Today'}
              action="Full day"
              onAction={() => router.navigate(TAB_HREF.program)}
            />
            {live.length > 0 ? (
              <View style={{ gap: Spacing.two }}>
                {live.slice(0, 6).map((s) => (
                  <SessionCard key={s.id} session={s} now={now} showTime compact />
                ))}
                {live.length > 6 && (
                  <Button label={`All ${live.length} live sessions`} icon="calendar" onPress={() => router.navigate(TAB_HREF.program)} />
                )}
              </View>
            ) : (
              <Card>
                <AppText variant="callout" color="textSecondary">
                  {nextSlot ? 'Between sessions — grab a coffee and enjoy the breeze.' : 'Sessions are done for today.'}
                </AppText>
              </Card>
            )}

            {nextSlot && (
              <>
                <SectionHeader
                  overline={`Up next · ${formatRange(nextSlot.start, nextSlot.end, prefs.use24h)}`}
                  title={`${nextSlot.sessions.length} session${nextSlot.sessions.length === 1 ? '' : 's'}`}
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.bleedContent}>
                  {nextSlot.sessions.map((s) => (
                    <NextCard key={s.id} session={s} />
                  ))}
                </ScrollView>
              </>
            )}
          </>
        )}

        <View style={styles.tiles}>
          <Tile
            icon="wifi"
            color={Palette.reef}
            title="Wi-Fi"
            subtitle={info.wifi.network ?? 'Coming soon'}
            onPress={async () => {
              if (info.wifi.password) {
                await Clipboard.setStringAsync(info.wifi.password);
                haptic.success();
                if (Platform.OS !== 'web') Alert.alert('Password copied', `Join “${info.wifi.network}” and paste.`);
              } else {
                router.push('/venue');
              }
            }}
          />
          <Tile icon="building" color={Palette.lagoon} title="Venue & rooms" subtitle="Hilton Hawaiian Village" onPress={() => router.push('/venue')} />
          <Tile icon="food" color={Palette.coral} title="Eat & drink" subtitle="Local favorites nearby" onPress={() => router.push('/eat')} />
          <Tile icon="party" color={Palette.hibiscus} title="Social" subtitle="Receptions & events" onPress={() => router.push('/social')} />
        </View>

        {phase === 'during' && upcomingEvents.length > 0 && (
          <>
            <SectionHeader overline="Around the conference" title="Events today" />
            <Card style={{ paddingVertical: 4 }}>
              {upcomingEvents.map((e) => (
                <EventRow key={e.id} event={e} now={now} />
              ))}
            </Card>
          </>
        )}

        {plenaryToday ? (
          <>
            <SectionHeader overline="Today’s plenary" title={plenaryToday.label ?? 'Plenary lecture'} />
            <PlenaryCard sessionId={plenaryToday.sessionId} />
          </>
        ) : (
          phase !== 'after' && (
            <>
              <SectionHeader overline="Keynotes" title="Plenary speakers" action="All" onAction={() => router.push('/plenaries')} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.bleedContent}>
                {info.plenaries.map((p) => (
                  <PlenaryMini key={p.sessionId} sessionId={p.sessionId} />
                ))}
              </ScrollView>
            </>
          )
        )}

        <Pressable onPress={() => router.push('/about')} style={styles.footer}>
          <Icon name={sync.state === 'offline' ? 'warning' : 'check'} size={13} color={theme.textTertiary} />
          <AppText variant="caption" color="textTertiary">
            Program updated {program.meta.sourceUpdated ?? '—'}
            {sync.lastChecked ? ` · checked ${agoLabel(sync.lastChecked, realNow)}` : ''}
          </AppText>
        </Pressable>
      </Stagger>
    </ScrollView>
  );
}

function HeroTag({ icon, text }: { icon: IconName; text: string }) {
  return (
    <GlassSurface variant="clear" scheme="dark" capsule style={styles.heroTag} fallbackStyle={styles.heroTagFallback}>
      <Icon name={icon} size={13} color="#fff" />
      <AppText variant="label" tint="#fff">
        {text}
      </AppText>
    </GlassSurface>
  );
}

function Countdown({ now, onPreview }: { now: number; onPreview: (date: string, time: string) => void }) {
  const theme = useTheme();
  const ms = Math.max(0, KICKOFF - now);
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three }}>
        <View>
          <AppText variant="display" tint={theme.tint} style={{ fontSize: 52, lineHeight: 56 }}>
            {days}
          </AppText>
          <AppText variant="overline" color="textSecondary">
            days
          </AppText>
        </View>
        <View>
          <AppText variant="display" tint={theme.accent} style={{ fontSize: 52, lineHeight: 56 }}>
            {hours}
          </AppText>
          <AppText variant="overline" color="textSecondary">
            hours
          </AppText>
        </View>
        <View style={{ flex: 1, paddingBottom: 4 }}>
          <AppText variant="callout" color="textSecondary">
            until workshops open on Monday, December 14. The main program runs Dec 15–18.
          </AppText>
        </View>
      </View>
      <View style={{ gap: Spacing.two }}>
        <AppText variant="label" color="textSecondary">
          Preview a conference moment
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {PREVIEW_MOMENTS.map((m) => (
            <Button key={m.label} label={m.label} icon="play" onPress={() => onPreview(m.date, m.time)} style={{ paddingVertical: 9 }} />
          ))}
        </View>
      </View>
    </Card>
  );
}

function Tile({
  icon,
  color,
  title,
  subtitle,
  onPress,
}: {
  icon: IconName;
  color: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        pressed && ui.pressed,
      ]}>
      <View style={[styles.tileIcon, { backgroundColor: `${color}1F` }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <AppText variant="subheading">{title}</AppText>
      <AppText variant="caption" color="textSecondary" numberOfLines={1}>
        {subtitle}
      </AppText>
    </Pressable>
  );
}

function NextCard({ session }: { session: Session }) {
  const theme = useTheme();
  const t = sessionTypeStyle(session.type);
  const prefs = usePrefs();
  const actions = useSessionActions(session);
  const starred = prefs.isSessionStarred(session.id);
  return (
    <PeekLink
      href={{ pathname: '/session/[id]', params: { id: session.id } }}
      actions={actions}
      zoom
      accessibilityLabel={`${t.label} session ${session.title}, ${session.room}`}
      style={[
        styles.nextCard,
        { backgroundColor: theme.backgroundElement, borderColor: starred ? '#F5A52488' : theme.border },
      ]}
      pressedStyle={ui.pressed}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Chip label={t.label} color={t.color} />
        {starred && <Icon name="starFill" size={14} color="#F5A524" />}
      </View>
      <AppText variant="callout" style={{ fontWeight: '600' }} numberOfLines={3}>
        {session.title}
      </AppText>
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon name="pin" size={12} color={theme.textSecondary} />
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {session.room}
        </AppText>
      </View>
    </PeekLink>
  );
}

function usePlenary(sessionId: string) {
  const { info, idx } = useData();
  const p = info.plenaries.find((x) => x.sessionId === sessionId);
  const s = idx.sessionById.get(sessionId);
  return { p, s, day: s ? idx.dayById.get(s.day) : undefined };
}

function PlenaryCard({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const prefs = usePrefs();
  const { p, s, day } = usePlenary(sessionId);
  if (!p || !s) return null;
  return (
    <Card onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })} style={styles.plenary}>
      {p.photo && <Image source={p.photo} style={styles.plenaryPhoto} contentFit="cover" transition={200} />}
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="subheading" numberOfLines={3} style={{ fontFamily: 'Fraunces_600SemiBold', fontSize: 18 }}>
          {s.title}
        </AppText>
        <AppText variant="callout" style={{ fontWeight: '600' }}>
          {p.name}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {day?.short} {formatRange(s.start, s.end, prefs.use24h)} · {s.room}
        </AppText>
      </View>
    </Card>
  );
}

function PlenaryMini({ sessionId }: { sessionId: string }) {
  const { p, s, day } = usePlenary(sessionId);
  if (!p || !s) return null;
  return <PlenaryMiniCard plenary={p} session={s} dayName={day?.name} />;
}

type Plenary = NonNullable<ReturnType<typeof usePlenary>['p']>;

// Split out so the menu hook always runs with a session in hand.
function PlenaryMiniCard({ plenary: p, session: s, dayName }: { plenary: Plenary; session: Session; dayName?: string }) {
  const theme = useTheme();
  const actions = useSessionActions(s);
  return (
    <PeekLink
      href={{ pathname: '/session/[id]', params: { id: s.id } }}
      actions={actions}
      zoom
      accessibilityLabel={`Plenary: ${p.name}, ${s.title}`}
      style={[styles.plenaryMini, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}
      pressedStyle={ui.pressed}>
      {p.photo && <Image source={p.photo} style={styles.plenaryMiniPhoto} contentFit="cover" transition={200} />}
      <View style={{ padding: 12, gap: 3 }}>
        <AppText variant="overline" tint={theme.tint}>
          {dayName} {p.label ? `· ${p.label}` : ''}
        </AppText>
        <AppText variant="callout" style={{ fontWeight: '700' }}>
          {p.name}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={2}>
          {s.title}
        </AppText>
      </View>
    </PeekLink>
  );
}


const styles = StyleSheet.create({
  heroMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: Spacing.two },
  bleed: { marginHorizontal: -Spacing.three },
  bleedContent: { gap: 12, paddingHorizontal: Spacing.three },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  heroTagFallback: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: Spacing.two,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Palette.sunGold,
  },
  body: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
    marginTop: -Spacing.two,
  },
  announcement: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  annIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  myNext: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 4,
    boxShadow: '0 4px 14px rgba(6, 42, 51, 0.05)',
  },
  tileIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  nextCard: {
    width: 220,
    minHeight: 136,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 8,
  },
  plenary: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  plenaryPhoto: { width: 84, height: 104, borderRadius: Radius.sm },
  plenaryMini: {
    width: 200,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  plenaryMiniPhoto: { width: '100%', height: 150 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: Spacing.three },
});
