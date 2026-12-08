import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ZoomTarget } from '@/components/peek-link';
import { AuthorRow, PaperRow, SessionCard } from '@/components/program-items';
import { GlassSurface } from '@/components/ui/glass';
import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Card, Divider, EmptyState, Group, LiveDot, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing, sessionTypeStyle } from '@/constants/theme';
import { paperPlazaUrl, openWeb, shareText } from '@/data/links';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { durationLabel, formatDate, formatRange } from '@/data/time';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const now = useNow(15_000);
  const prefs = usePrefs();
  const { idx, program, info } = useData();
  const session = idx.sessionById.get(id);

  if (!session) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <EmptyState icon="calendar" title="Session not found" body="It may have been moved or renamed in the latest program update." />
      </Screen>
    );
  }

  const type = sessionTypeStyle(session.type);
  const day = idx.dayById.get(session.day)!;
  const linked = session.linked ? idx.sessionById.get(session.linked) : undefined;
  const paperIds = session.papers.length ? session.papers : linked?.papers ?? [];
  const borrowed = session.papers.length === 0 && paperIds.length > 0;
  const starred = prefs.isSessionStarred(session.id);
  const epoch = idx.sessionEpoch(session);
  const live = epoch != null && now >= epoch.start && now < epoch.end;
  const progress = live && epoch ? (now - epoch.start) / (epoch.end - epoch.start) : 0;
  const plenary = info.plenaries.find((p) => p.sessionId === session.id);
  const url = paperPlazaUrl(program, idx, session);
  const note = info.sessionTypeNotes?.[session.type];

  return (
    <Screen>
      <Stack.Screen options={{ title: session.code }} />

      {/* A session card zooms into this hero on iOS 18+. */}
      <ZoomTarget>
        <View style={styles.hero}>
          <LinearGradient colors={type.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={styles.heroTop}>
            <GlassSurface variant="clear" scheme="dark" capsule style={styles.typeBadge} fallbackStyle={styles.typeBadgeFallback}>
              <AppText variant="overline" tint="#fff">
                {plenary?.label ?? session.type}
              </AppText>
            </GlassSurface>
            <AppText variant="label" tint="rgba(255,255,255,0.85)">
              {session.code}
            </AppText>
          </View>
          <AppText variant="title" tint="#fff" selectable>
            {session.title}
          </AppText>
          <View style={styles.facts}>
            <Fact icon="calendar" text={formatDate(day.date, { weekday: true })} />
            <Fact icon="clock" text={`${formatRange(session.start, session.end, prefs.use24h)} · ${durationLabel(session.start, session.end)}`} />
            <Fact icon="pin" text={session.room} />
          </View>
          {live && (
            <View style={styles.liveBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <LiveDot color="#fff" />
                <AppText variant="label" tint="#fff">
                  Happening now · {Math.round(progress * 100)}%
                </AppText>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
            </View>
          )}
        </View>
      </ZoomTarget>

      <View style={styles.actions}>
        <Button
          label={starred ? 'In My CDC' : 'Add to My CDC'}
          icon={starred ? 'starFill' : 'star'}
          variant={starred ? 'filled' : 'tinted'}
          color={starred ? '#E09612' : theme.tint}
          onPress={() => prefs.toggleSession(session.id)}
          style={{ flexGrow: 1 }}
        />
        <Button
          label="Room"
          icon="door"
          onPress={() => router.push({ pathname: '/room/[name]', params: { name: session.room } })}
        />
        <Button
          label="Share"
          icon="share"
          onPress={() =>
            shareText(
              `${session.title} (${session.code})\n${day.name} ${formatRange(session.start, session.end, prefs.use24h)} HST · ${session.room}\nCDC 2026, Honolulu`,
              url,
            )
          }
        />
      </View>

      {note ? (
        <Card>
          <AppText variant="callout" color="textSecondary">
            {note}
          </AppText>
        </Card>
      ) : null}

      {session.people.length > 0 && (
        <Group>
          {session.people.map((p, i) => (
            <View key={`${p.r}-${p.a}`}>
              <AuthorRow id={p.a} subtitle={`${p.r} · ${p.f}`} />
              {i < session.people.length - 1 && <Divider inset={66} />}
            </View>
          ))}
        </Group>
      )}

      {linked && (
        <>
          <SectionHeader
            overline={session.papers.length ? 'Continues in' : 'Interactive block for'}
            title={session.papers.length ? 'Interactive session' : 'Rapid-interaction talks'}
          />
          <SessionCard session={linked} now={now} showTime compact />
        </>
      )}

      {paperIds.length > 0 ? (
        <>
          <SectionHeader
            overline={borrowed ? `Papers from ${linked?.code}` : `${paperIds.length} paper${paperIds.length === 1 ? '' : 's'}`}
            title={session.type === 'Workshop' ? 'Workshop' : session.type === 'Plenary Session' ? 'Lecture' : 'Talks'}
          />
          <Group>
            {paperIds.map((pid, i) => {
              const paper = idx.paperById.get(pid);
              if (!paper) return null;
              return (
                <View key={pid}>
                  <PaperRow paper={paper} now={borrowed ? undefined : now} />
                  {i < paperIds.length - 1 && <Divider inset={72} />}
                </View>
              );
            })}
          </Group>
        </>
      ) : null}

      <Button label="View in official PaperPlaza program" icon="external" variant="plain" onPress={() => openWeb(url)} />
    </Screen>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  return (
    <GlassSurface variant="clear" scheme="dark" capsule style={styles.fact} fallbackStyle={styles.factFallback}>
      <Icon name={icon} size={13} color="#fff" />
      <AppText variant="label" tint="#fff">
        {text}
      </AppText>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    padding: Spacing.four - 4,
    gap: 12,
    marginTop: Spacing.two,
    boxShadow: '0 12px 28px rgba(6,42,51,0.18)',
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  typeBadgeFallback: { backgroundColor: 'rgba(255,255,255,0.22)' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  factFallback: { backgroundColor: 'rgba(0,0,0,0.14)' },
  liveBox: { gap: 8, marginTop: 2 },
  track: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: '#fff' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
