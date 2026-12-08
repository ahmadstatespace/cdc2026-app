import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Hero } from '@/components/hero';
import { Illustration } from '@/components/illustrations';
import { PeekLink } from '@/components/peek-link';
import { useSessionActions } from '@/components/program-items';
import { TAB_HREF } from '@/components/tab-context';
import { GlassSurface } from '@/components/ui/glass';
import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Card, haptic, Stagger, styles as ui } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, MaxContentWidth, Palette, Radius, Spacing, sessionTypeStyle } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { agoLabel, formatDate, formatRange, formatTime, hstParts, hstToEpoch, minutesOf, PREVIEW_MOMENTS, relativeFromNow } from '@/data/time';
import type { Announcement, Session } from '@/data/types';
import { useNow, useRealNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

const KICKOFF = hstToEpoch('2026-12-14', '08:30');
const WRAP_UP = hstToEpoch('2026-12-18', '20:00');
const LIVE_ROWS = 3;

/**
 * Home. Deliberately calm: the sky header, one focus card (your next pick or the countdown),
 * a compact "now" card, round shortcuts, the next event and the plenary speakers.
 * The full live board lives in the Program tab.
 */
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

  const nextEvent = info.events.find((e) => e.day === today && hstToEpoch(e.day, e.end) > now);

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

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const startPreview = (date: string, time: string) => {
    haptic.success();
    prefs.update({ demo: { target: hstToEpoch(date, time), setAt: Date.now() } });
  };

  const openWifi = async () => {
    if (info.wifi.password) {
      await Clipboard.setStringAsync(info.wifi.password);
      haptic.success();
      if (Platform.OS !== 'web') Alert.alert('Password copied', `Join “${info.wifi.network}” and paste.`);
    } else {
      router.push('/venue');
    }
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
          <AnnouncementBanner key={a.id} announcement={a} />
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
          <Card onPress={myNext.onPress} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="starFill" size={13} color="#D98A0B" />
              <AppText variant="overline" tint="#D98A0B">
                {myNext.at <= now ? 'Yours · live now' : `Your next · ${relativeFromNow(myNext.at, now)}`}
              </AppText>
            </View>
            <AppText variant="heading" numberOfLines={3} style={styles.focusTitle}>
              {myNext.label}
            </AppText>
            <AppText variant="callout" color="textSecondary">
              {myNext.sub}
            </AppText>
          </Card>
        )}

        {phase === 'during' && day && (
          <Card style={styles.nowCard}>
            <View style={styles.nowHead}>
              {live.length > 0 && <View style={[styles.liveDot, { backgroundColor: theme.live }]} />}
              <AppText variant="label" style={{ flex: 1 }}>
                {live.length
                  ? `${live.length} session${live.length === 1 ? '' : 's'} live now`
                  : nextSlot
                    ? 'Between sessions — grab a coffee and enjoy the breeze'
                    : 'Sessions are done for today'}
              </AppText>
              <AppText
                variant="label"
                tint={theme.tint}
                accessibilityRole="button"
                onPress={() => router.navigate(TAB_HREF.program)}>
                Full day
              </AppText>
            </View>
            {live.slice(0, LIVE_ROWS).map((s) => (
              <NowRow key={s.id} session={s} />
            ))}
            {nextSlot && (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.navigate(TAB_HREF.program)}
                style={({ pressed }) => [styles.upNext, { borderTopColor: theme.border }, pressed && ui.pressed]}>
                <AppText variant="caption" color="textSecondary" style={{ flex: 1 }}>
                  Up next {formatRange(nextSlot.start, nextSlot.end, prefs.use24h)} · {nextSlot.sessions.length} session
                  {nextSlot.sessions.length === 1 ? '' : 's'}
                </AppText>
                <Icon name="chevron" size={12} color={theme.textTertiary} />
              </Pressable>
            )}
          </Card>
        )}

        <View style={styles.shortcuts}>
          <Shortcut icon="wifi" color={Palette.reef} label="Wi-Fi" onPress={openWifi} />
          <Shortcut icon="building" color={Palette.lagoon} label="Rooms" onPress={() => router.push('/venue')} />
          <Shortcut icon="food" color={Palette.coral} label="Eat" onPress={() => router.push('/eat')} />
          <Shortcut icon="party" color={Palette.hibiscus} label="Social" onPress={() => router.push('/social')} />
        </View>

        {phase === 'during' && nextEvent && (
          <Pressable onPress={() => router.push('/social')} style={({ pressed }) => [styles.eventLine, pressed && ui.pressed]}>
            <AppText variant="overline" color="textTertiary">
              Later today
            </AppText>
            <AppText variant="callout">
              <AppText variant="callout" style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                {formatTime(nextEvent.start, prefs.use24h)}
              </AppText>
              {'  '}
              {nextEvent.title}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {nextEvent.location}
            </AppText>
          </Pressable>
        )}

        {phase !== 'after' && info.plenaries.length > 0 && (
          <View style={{ gap: 12 }}>
            <AppText
              variant="overline"
              color="textTertiary"
              style={{ paddingHorizontal: 4 }}
              accessibilityRole="button"
              onPress={() => router.push('/plenaries')}>
              Plenary speakers
            </AppText>
            <View style={styles.speakers}>
              {info.plenaries.map((p) => (
                <Pressable
                  key={p.sessionId}
                  accessibilityRole="button"
                  accessibilityLabel={`Plenary: ${p.name}`}
                  onPress={() => router.push({ pathname: '/session/[id]', params: { id: p.sessionId } })}
                  style={({ pressed }) => [styles.speaker, pressed && ui.pressed]}>
                  {p.photo ? (
                    <Image source={p.photo} style={[styles.avatar, { borderColor: theme.backgroundElement }]} contentFit="cover" transition={200} />
                  ) : (
                    <View style={[styles.avatar, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]} />
                  )}
                  <AppText variant="caption" numberOfLines={2} style={{ textAlign: 'center' }}>
                    {p.name}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.signoff}>
          <Illustration name="hibiscus" size={64} />
          <Pressable onPress={() => router.push('/about')} style={styles.footer}>
            <Icon name={sync.state === 'offline' ? 'warning' : 'check'} size={13} color={theme.textTertiary} />
            <AppText variant="caption" color="textTertiary">
              Program updated {program.meta.sourceUpdated ?? '—'}
              {sync.lastChecked ? ` · checked ${agoLabel(sync.lastChecked, realNow)}` : ''}
            </AppText>
          </Pressable>
        </View>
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

/** One slim line; tap to read the whole announcement. */
function AnnouncementBanner({ announcement: a }: { announcement: Announcement }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const color = a.level === 'important' ? theme.accent : theme.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={() => {
        haptic.tap();
        setOpen((o) => !o);
      }}
      style={[styles.banner, { backgroundColor: `${color}14`, borderRadius: open ? Radius.lg : Radius.pill }]}>
      <View style={styles.bannerRow}>
        <Icon name="megaphone" size={15} color={color} />
        <AppText variant="label" tint={color} numberOfLines={open ? undefined : 1} style={{ flex: 1 }}>
          {a.title}
        </AppText>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <Icon name="chevron" size={12} color={color} />
        </View>
      </View>
      {open && (
        <AppText variant="callout" color="textSecondary" style={{ paddingLeft: 23 }}>
          {a.body}
        </AppText>
      )}
    </Pressable>
  );
}

function Countdown({ now, onPreview }: { now: number; onPreview: (date: string, time: string) => void }) {
  const theme = useTheme();
  const [showPreview, setShowPreview] = useState(false);
  const ms = Math.max(0, KICKOFF - now);
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  return (
    <Card style={{ gap: 6, paddingVertical: Spacing.four }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
        <AppText variant="display" tint={theme.tint} style={{ fontSize: 64, lineHeight: 68 }}>
          {days > 0 ? days : hours}
        </AppText>
        <AppText variant="heading" color="textSecondary">
          {days > 0 ? (days === 1 ? 'day' : 'days') : hours === 1 ? 'hour' : 'hours'}
        </AppText>
      </View>
      <AppText variant="callout" color="textSecondary">
        until we gather on Waikīkī. Workshops open Monday, December 14; the main program runs Tuesday to Friday.
      </AppText>
      <AppText
        variant="label"
        tint={theme.tint}
        accessibilityRole="button"
        onPress={() => setShowPreview((v) => !v)}
        style={{ marginTop: 6 }}>
        {showPreview ? 'Hide preview' : 'Preview the week  ›'}
      </AppText>
      {showPreview && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {PREVIEW_MOMENTS.map((m) => (
            <Button key={m.label} label={m.label} icon="play" onPress={() => onPreview(m.date, m.time)} style={{ paddingVertical: 9 }} />
          ))}
        </View>
      )}
    </Card>
  );
}

/** A live session as one line, with the usual long-press preview and menu on iOS. */
function NowRow({ session: s }: { session: Session }) {
  const prefs = usePrefs();
  const actions = useSessionActions(s);
  const t = sessionTypeStyle(s.type);
  const starred = prefs.isSessionStarred(s.id);
  return (
    <PeekLink
      href={{ pathname: '/session/[id]', params: { id: s.id } }}
      actions={actions}
      accessibilityLabel={`${t.label} session ${s.title}, ${s.room}, until ${s.end}`}
      style={styles.nowRow}
      pressedStyle={ui.pressed}>
      <View style={[styles.typeBar, { backgroundColor: t.color }]} />
      <View style={{ flex: 1 }}>
        <AppText variant="callout" numberOfLines={1} style={{ fontWeight: '600' }}>
          {s.title}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {t.label} · {s.room} · until {formatTime(s.end, prefs.use24h)}
        </AppText>
      </View>
      {starred && <Icon name="starFill" size={13} color="#F5A524" />}
    </PeekLink>
  );
}

function Shortcut({ icon, color, label, onPress }: { icon: IconName; color: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.shortcut, pressed && ui.pressed]}>
      <View style={[styles.shortcutIcon, { backgroundColor: `${color}1C` }]}>
        <Icon name={icon} size={22} color={color} />
      </View>
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: Spacing.two },
  heroTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: Radius.pill },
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
    gap: Spacing.four,
    marginTop: -Spacing.two,
  },
  banner: { paddingHorizontal: 14, paddingVertical: 11, gap: 6 },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  focusTitle: { fontFamily: 'Fraunces_600SemiBold', fontSize: 22, lineHeight: 27 },
  nowCard: { paddingVertical: 6, paddingHorizontal: 0 },
  nowHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  nowRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 9 },
  typeBar: { width: 3, alignSelf: 'stretch', borderRadius: 2 },
  upNext: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  shortcuts: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  shortcut: { alignItems: 'center', gap: 6, width: 72 },
  shortcutIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  eventLine: { gap: 3, paddingHorizontal: 4 },
  speakers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  speaker: { width: 78, alignItems: 'center', gap: 6 },
  avatar: { width: 66, height: 66, borderRadius: 33, borderWidth: 2 },
  signoff: { alignItems: 'center', gap: Spacing.two, marginTop: Spacing.three },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: Spacing.two },
});
