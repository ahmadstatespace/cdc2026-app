import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { Radius, Spacing, sessionTypeStyle } from '@/constants/theme';
import { displayName, initials } from '@/data/indexes';
import { paperPlazaUrl, shareText } from '@/data/links';
import { PHOTOS } from '@/data/photos';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { formatDate, formatRange, hstToEpoch } from '@/data/time';
import type { ConferenceEvent, Paper, Session } from '@/data/types';
import { useTheme } from '@/hooks/use-theme';

import { PeekLink, type PeekAction } from './peek-link';
import { Icon, type IconName } from './ui/icon';
import { Chip, haptic, LiveDot, StarButton, styles as ui } from './ui/primitives';
import { AppText } from './ui/text';

// Cards contain star buttons; on web a card role would nest <button>s, so only set it natively.
const cardRole = Platform.OS === 'web' ? undefined : ('button' as const);

/** Long-press menu for a session: star, go to its room, share. */
export function useSessionActions(session: Session): PeekAction[] {
  const router = useRouter();
  const prefs = usePrefs();
  const { idx, program } = useData();
  const starred = prefs.isSessionStarred(session.id);
  const day = idx.dayById.get(session.day);
  return [
    {
      key: 'star',
      title: starred ? 'Remove from My CDC' : 'Add to My CDC',
      icon: starred ? 'star.slash' : 'star',
      onPress: () => {
        if (!starred) haptic.success();
        prefs.toggleSession(session.id);
      },
    },
    {
      key: 'room',
      title: 'Go to room',
      subtitle: session.room,
      icon: 'door.left.hand.open',
      onPress: () => router.push({ pathname: '/room/[name]', params: { name: session.room } }),
    },
    {
      key: 'share',
      title: 'Share',
      icon: 'square.and.arrow.up',
      presentsSheet: true,
      onPress: () =>
        shareText(
          `${session.title} (${session.code})\n${day?.name ?? ''} ${formatRange(session.start, session.end, prefs.use24h)} HST · ${session.room}\nCDC 2026, Honolulu`,
          paperPlazaUrl(program, idx, session),
        ),
    },
  ];
}

/** Session card: colored type rail, title, room, chair, live progress. */
export function SessionCard({
  session,
  now,
  showDay = false,
  showTime = false,
  compact = false,
}: {
  session: Session;
  now?: number;
  showDay?: boolean;
  showTime?: boolean;
  compact?: boolean;
}) {
  const theme = useTheme();
  const { idx, program } = useData();
  const prefs = usePrefs();
  const actions = useSessionActions(session);
  const type = sessionTypeStyle(session.type);
  const starred = prefs.isSessionStarred(session.id);
  const chair = session.people.find((p) => p.r === 'Chair' || p.r === 'Organizer');
  const chairName = chair ? displayName(program.authors[chair.a]?.n ?? '') : null;
  const epoch = idx.sessionEpoch(session);
  const live = now != null && epoch != null && now >= epoch.start && now < epoch.end;
  const progress = live && epoch ? (now! - epoch.start) / (epoch.end - epoch.start) : 0;
  const paperCount = session.papers.length || (session.linked ? idx.sessionById.get(session.linked)?.papers.length ?? 0 : 0);
  const day = idx.dayById.get(session.day);

  return (
    <PeekLink
      href={{ pathname: '/session/[id]', params: { id: session.id } }}
      actions={actions}
      zoom
      accessibilityRole={cardRole}
      accessibilityLabel={`${type.label} session ${session.title}, ${session.room}`}
      style={[
        styles.sessionCard,
        { backgroundColor: theme.backgroundElement, borderColor: live ? `${theme.live}66` : theme.border },
      ]}
      pressedStyle={ui.pressed}>
      <View style={[styles.rail, { backgroundColor: type.color }]} />
      <View style={styles.sessionBody}>
        <View style={styles.metaRow}>
          <Chip label={type.label} color={type.color} />
          <AppText variant="caption" color="textTertiary" style={{ fontVariant: ['tabular-nums'] }}>
            {session.code}
          </AppText>
          {live && (
            <View style={styles.livePill}>
              <LiveDot size={6} />
              <AppText variant="overline" tint={theme.live} style={{ fontSize: 10 }}>
                Live
              </AppText>
            </View>
          )}
          <View style={{ flex: 1 }} />
          <StarButton starred={starred} onToggle={() => prefs.toggleSession(session.id)} size={20} label={session.title} />
        </View>
        <AppText variant="subheading" numberOfLines={compact ? 2 : 3}>
          {session.title}
        </AppText>
        <View style={styles.detailRow}>
          {(showDay || showTime) && (
            <Detail
              icon="clock"
              text={`${showDay && day ? `${day.short} ` : ''}${formatRange(session.start, session.end, prefs.use24h)}`}
            />
          )}
          <Detail icon="pin" text={session.room} />
          {!compact && paperCount > 1 && <Detail icon="doc" text={`${paperCount} papers`} />}
        </View>
        {!compact && chairName && (
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            {chair?.r === 'Organizer' ? 'Organizer' : 'Chair'}: {chairName}
          </AppText>
        )}
        {live && (
          <View style={[styles.progressTrack, { backgroundColor: `${theme.live}22` }]}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%`, backgroundColor: theme.live }]} />
          </View>
        )}
      </View>
    </PeekLink>
  );
}

function Detail({ icon, text }: { icon: IconName; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.detail}>
      <Icon name={icon} size={13} color={theme.textSecondary} />
      <AppText variant="caption" color="textSecondary" numberOfLines={1}>
        {text}
      </AppText>
    </View>
  );
}

/** Paper row: time, title, authors. */
export function PaperRow({
  paper,
  showSession = false,
  now,
}: {
  paper: Paper;
  showSession?: boolean;
  now?: number;
}) {
  const theme = useTheme();
  const router = useRouter();
  const { idx, program, arxiv } = useData();
  const prefs = usePrefs();
  const session = idx.sessionById.get(paper.s);
  const hasPdf = !!arxiv[paper.id];
  const note = !!prefs.notes[paper.id];
  const day = session ? idx.dayById.get(session.day) : undefined;
  const starred = prefs.isPaperStarred(paper.id);
  const names = paper.authors.map((a) => displayName(program.authors[a.a]?.n ?? '')).join(', ');
  const live =
    now != null && day && paper.start && paper.end
      ? now >= hstToEpoch(day.date, paper.start) && now < hstToEpoch(day.date, paper.end)
      : false;

  const actions: PeekAction[] = [
    {
      key: 'star',
      title: starred ? 'Remove from My CDC' : 'Add to My CDC',
      icon: starred ? 'star.slash' : 'star',
      onPress: () => {
        if (!starred) haptic.success();
        prefs.togglePaper(paper.id);
      },
    },
  ];
  if (session) {
    // Rows inside a session page leave out "Go to session" (it would reopen the same page).
    if (showSession)
      actions.push({
        key: 'session',
        title: 'Go to session',
        subtitle: session.code,
        icon: 'rectangle.stack',
        onPress: () => router.push({ pathname: '/session/[id]', params: { id: session.id } }),
      });
    actions.push(
      {
        key: 'room',
        title: 'Go to room',
        subtitle: session.room,
        icon: 'door.left.hand.open',
        onPress: () => router.push({ pathname: '/room/[name]', params: { name: session.room } }),
      },
      {
        key: 'share',
        title: 'Share',
        icon: 'square.and.arrow.up',
        presentsSheet: true,
        onPress: () =>
          shareText(
            `${paper.title} (${paper.code})\n${day?.name ?? ''} ${formatRange(paper.start, paper.end, prefs.use24h)} HST · ${session.room}\nCDC 2026, Honolulu`,
            paperPlazaUrl(program, idx, session, paper.id),
          ),
      },
    );
  }

  return (
    <PeekLink
      href={{ pathname: '/paper/[id]', params: { id: paper.id } }}
      actions={actions}
      accessibilityRole={cardRole}
      style={styles.paperRow}
      pressedStyle={{ backgroundColor: theme.backgroundSelected }}>
      <View style={styles.paperTime}>
        <AppText variant="label" style={{ fontVariant: ['tabular-nums'] }} tint={live ? theme.live : theme.text}>
          {showSession && day ? day.short : prefs.use24h ? paper.start : formatRange(paper.start, null, false)}
        </AppText>
        <AppText variant="caption" color="textTertiary" style={{ fontSize: 11 }}>
          {showSession ? formatRange(paper.start, null, prefs.use24h) : paper.code.split('.').pop()}
        </AppText>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        {live && (
          <View style={styles.livePill}>
            <LiveDot size={6} />
            <AppText variant="overline" tint={theme.live} style={{ fontSize: 10 }}>
              Presenting now
            </AppText>
          </View>
        )}
        <AppText variant="callout" style={{ fontWeight: '600' }} numberOfLines={3}>
          {paper.title}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={2}>
          {names}
        </AppText>
        {showSession && session && (
          <AppText variant="caption" color="textTertiary" numberOfLines={1}>
            {paper.code} · {session.room}
          </AppText>
        )}
        {(hasPdf || note) && (
          <View style={styles.badges}>
            {hasPdf && <Chip label="arXiv PDF" icon="doc" color="#B31B1B" />}
            {note && <Chip label="Note" icon="pencil" color="#C27C0E" />}
          </View>
        )}
      </View>
      <StarButton starred={starred} onToggle={() => prefs.togglePaper(paper.id)} size={19} label={paper.title} />
    </PeekLink>
  );
}

const AVATAR_TINTS = ['#12A19C', '#FF6F59', '#8C5FD0', '#2F6FA3', '#E2466D', '#D98A0B', '#2E8B5E'];

/** Photo for a person, unless they have none or opted out. */
export function usePhoto(authorId?: string): number | undefined {
  const { info } = useData();
  if (!authorId || info.photoOptOut?.includes(authorId)) return undefined;
  return PHOTOS[authorId];
}

export function Avatar({ name, size = 40, authorId }: { name: string; size?: number; authorId?: string }) {
  const photo = usePhoto(authorId);
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  const color = AVATAR_TINTS[h % AVATAR_TINTS.length];
  if (photo) {
    return (
      <Image
        source={photo}
        accessibilityLabel={`Photo of ${displayName(name)}`}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}22` }}
        contentFit="cover"
        transition={150}
      />
    );
  }
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}22` }]}>
      <AppText variant="label" tint={color} style={{ fontSize: size * 0.36 }}>
        {initials(name)}
      </AppText>
    </View>
  );
}

export function AuthorRow({ id, subtitle }: { id: string; subtitle?: string }) {
  const theme = useTheme();
  const prefs = usePrefs();
  const { idx } = useData();
  const a = idx.authors.get(id);
  if (!a) return null;
  const isMe = prefs.myAuthorId === id;
  const affiliation = a.affiliations[0];
  const actions: PeekAction[] = [
    {
      key: 'me',
      title: 'This is me',
      subtitle: 'Show my talks in My CDC',
      icon: 'person.crop.circle.badge.checkmark',
      isOn: isMe,
      onPress: () => {
        haptic.tap();
        prefs.update({ myAuthorId: isMe ? null : id });
      },
    },
    {
      key: 'share',
      title: 'Share',
      icon: 'square.and.arrow.up',
      presentsSheet: true,
      onPress: () =>
        shareText(
          `${a.display}${affiliation ? `, ${affiliation}` : ''}\n${a.papers.length} paper${a.papers.length === 1 ? '' : 's'} at CDC 2026, Honolulu`,
        ),
    },
  ];
  return (
    <PeekLink
      href={{ pathname: '/author/[id]', params: { id } }}
      actions={actions}
      onPress={haptic.tap}
      accessibilityRole="button"
      style={styles.authorRow}
      pressedStyle={{ backgroundColor: theme.backgroundSelected }}>
      <Avatar name={a.name} size={38} authorId={id} />
      <View style={{ flex: 1 }}>
        <AppText variant="callout" style={{ fontWeight: '600' }}>
          {a.display}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {subtitle ?? a.affiliations[0] ?? ''}
        </AppText>
      </View>
      <AppText variant="caption" color="textTertiary">
        {a.papers.length > 0 ? `${a.papers.length} paper${a.papers.length === 1 ? '' : 's'}` : 'Chair'}
      </AppText>
      <Icon name="chevron" size={12} color={theme.textTertiary} weight="semibold" />
    </PeekLink>
  );
}

const EVENT_STYLE: Record<ConferenceEvent['kind'], { icon: IconName; color: string }> = {
  social: { icon: 'party', color: '#E2466D' },
  break: { icon: 'coffee', color: '#B07A3B' },
  meal: { icon: 'food', color: '#D98A0B' },
  outreach: { icon: 'people', color: '#12A19C' },
  ceremony: { icon: 'trophy', color: '#D98A0B' },
  special: { icon: 'mic', color: '#2F6FA3' },
};

export function eventStyle(kind: ConferenceEvent['kind']) {
  return EVENT_STYLE[kind] ?? EVENT_STYLE.social;
}

export function EventRow({ event, now, showDate = false }: { event: ConferenceEvent; now?: number; showDate?: boolean }) {
  const theme = useTheme();
  const prefs = usePrefs();
  const s = eventStyle(event.kind);
  const start = hstToEpoch(event.day, event.start);
  const end = hstToEpoch(event.day, event.end);
  const live = now != null && now >= start && now < end;
  return (
    <View style={styles.eventRow}>
      <View style={[styles.eventIcon, { backgroundColor: `${s.color}1C` }]}>
        <Icon name={s.icon} size={17} color={s.color} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {live && <LiveDot size={6} />}
          <AppText variant="callout" style={{ fontWeight: '600', flexShrink: 1 }}>
            {event.title}
          </AppText>
        </View>
        <AppText variant="caption" color="textSecondary">
          {showDate ? `${formatDate(event.day, { weekday: true })} · ` : ''}
          {formatRange(event.start, event.end, prefs.use24h)} · {event.location}
        </AppText>
        {event.note && (
          <AppText variant="caption" color="textTertiary">
            {event.note}
          </AppText>
        )}
      </View>
      {live && <Chip label="Now" color={theme.live} solid />}
    </View>
  );
}

const styles = StyleSheet.create({
  sessionCard: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    boxShadow: '0 4px 14px rgba(6, 42, 51, 0.05)',
  },
  rail: { width: 4 },
  sessionBody: { flex: 1, padding: 14, gap: 7 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  detail: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  progressTrack: { height: 3, borderRadius: 2, overflow: 'hidden', marginTop: 2 },
  progressFill: { height: 3, borderRadius: 2 },
  paperRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    alignItems: 'flex-start',
  },
  paperTime: { minWidth: 44, alignItems: 'flex-start', paddingTop: 1 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', gap: 6, marginTop: 3 },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
  },
  eventRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 10 },
  eventIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
