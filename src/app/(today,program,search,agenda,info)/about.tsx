import { Stack } from 'expo-router';
import { Platform, Switch, View } from 'react-native';

import { Sun } from '@/components/hero';
import { Button, Card, Group, haptic, ListRow, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { openWeb } from '@/data/links';
import { usePrefs } from '@/data/prefs';
import { DATA_URL } from '@/data/remote';
import { useData } from '@/data/store';
import { agoLabel, formatDate, hstParts, hstToEpoch, PREVIEW_MOMENTS } from '@/data/time';
import { useNow, useRealNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

const SYNC_LABEL = {
  idle: 'Waiting',
  checking: 'Checking…',
  updated: 'Updated just now',
  current: 'Up to date',
  offline: 'Offline — using saved copy',
  disabled: 'Bundled snapshot',
} as const;

export default function AboutScreen() {
  const theme = useTheme();
  const now = useNow();
  const realNow = useRealNow();
  const prefs = usePrefs();
  const { program, info, idx, sync, refresh } = useData();

  return (
    <Screen>
      <Stack.Screen options={{ title: 'About' }} />
      <View style={{ alignItems: 'center', gap: 6, marginTop: Spacing.three }}>
        <Sun size={72} />
        <AppText variant="title">CDC 2026</AppText>
        <AppText variant="callout" color="textSecondary" style={{ textAlign: 'center' }}>
          {info.conference.name}
          {'\n'}
          {info.conference.dates} · {info.conference.city}
        </AppText>
      </View>

      <SectionHeader overline="Always current" title="Program data" />
      <Group>
        <ListRow icon="calendar" title="Program last changed" value={program.meta.sourceUpdated ?? '—'} />
        <ListRow icon="refresh" title="Live sync" value={SYNC_LABEL[sync.state]} subtitle={sync.lastChecked ? `Checked ${agoLabel(sync.lastChecked, realNow)}` : undefined} />
        <ListRow
          icon="doc"
          title="Contents"
          subtitle={`${idx.sessionById.size} sessions · ${idx.paperById.size.toLocaleString()} papers · ${idx.authors.size.toLocaleString()} people · ${idx.keywordsSorted.length} topics`}
          last
        />
      </Group>
      {DATA_URL ? (
        <Button label="Check for updates now" icon="refresh" onPress={refresh} />
      ) : (
        <AppText variant="caption" color="textTertiary">
          Live sync is not configured in this build; the app uses the program snapshot it shipped with.
        </AppText>
      )}

      <SectionHeader overline="Settings" title="Preferences" />
      <Group>
        <ListRow
          icon="clock"
          title="24-hour time"
          subtitle="All times are Honolulu time (HST)"
          trailing={<Switch value={prefs.use24h} onValueChange={(v) => prefs.update({ use24h: v })} trackColor={{ true: theme.tint }} />}
          last={Platform.OS === 'web'}
        />
        {Platform.OS !== 'web' && (
          <ListRow
            icon="speaker"
            title="Opening sound"
            subtitle="A soft ukulele chime when the app starts. Silent when your phone is on silent."
            trailing={
              <Switch value={prefs.openingSound} onValueChange={(v) => prefs.update({ openingSound: v })} trackColor={{ true: theme.tint }} />
            }
            last
          />
        )}
      </Group>

      <SectionHeader overline="For demos" title="Preview mode" />
      <Card style={{ gap: Spacing.two }}>
        <AppText variant="callout" color="textSecondary">
          Jump to a moment during the conference to see live sessions, “up next” and progress bars exactly as attendees will in December.
        </AppText>
        {prefs.demo && (
          <AppText variant="label" tint={theme.accent}>
            Previewing {formatDate(hstParts(now).date, { weekday: true })}, {hstParts(now).hm} HST
          </AppText>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {PREVIEW_MOMENTS.map((m) => (
            <Button
              key={m.label}
              label={m.label}
              icon="play"
              onPress={() => {
                haptic.success();
                prefs.update({ demo: { target: hstToEpoch(m.date, m.time), setAt: Date.now() } });
              }}
            />
          ))}
          {prefs.demo && <Button label="Back to real time" icon="close" variant="filled" color={theme.accent} onPress={() => prefs.update({ demo: null })} />}
        </View>
      </Card>

      <SectionHeader overline="Sources" title="Credits" />
      <Group>
        <ListRow icon="external" title="Official program (PaperPlaza)" onPress={() => openWeb(info.conference.programUrl)} />
        <ListRow icon="globe" title="cdc2026.ieeecss.org" onPress={() => openWeb(info.conference.website)} last />
      </Group>
      <AppText variant="caption" color="textTertiary" style={{ textAlign: 'center' }}>
        An independent app, not affiliated with or endorsed by IEEE or the IEEE Control Systems Society.
        Program content © IEEE Control Systems Society; always check the official program for changes.
        Built with aloha for the CDC 2026 community.
      </AppText>
    </Screen>
  );
}
