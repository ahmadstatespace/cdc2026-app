import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ArxivCard, PaperNotes } from '@/components/paper-extras';
import { AuthorRow, SessionCard } from '@/components/program-items';
import { Icon } from '@/components/ui/icon';
import { Button, Card, Chip, Divider, EmptyState, Group, haptic, Screen, SectionHeader, styles as ui } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Display, Radius, Spacing, sessionTypeStyle } from '@/constants/theme';
import { paperPlazaUrl, openWeb, shareText } from '@/data/links';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { formatDate, formatRange, hstToEpoch } from '@/data/time';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

export default function PaperScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const now = useNow();
  const prefs = usePrefs();
  const { idx, program, arxiv } = useData();
  const paper = idx.paperById.get(id);
  const session = paper ? idx.sessionById.get(paper.s) : undefined;

  if (!paper || !session) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <EmptyState icon="doc" title="Paper not found" body="It may have been moved in the latest program update." />
      </Screen>
    );
  }

  const day = idx.dayById.get(session.day)!;
  const type = sessionTypeStyle(session.type);
  const starred = prefs.isPaperStarred(paper.id);
  const live =
    paper.start && paper.end
      ? now >= hstToEpoch(day.date, paper.start) && now < hstToEpoch(day.date, paper.end)
      : false;
  const url = paperPlazaUrl(program, idx, session, paper.id);

  return (
    <Screen automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive">
      <Stack.Screen options={{ title: paper.code }} />

      <View style={{ gap: 12, marginTop: Spacing.two }}>
        <View style={styles.metaRow}>
          <Chip label={type.label} color={type.color} />
          <AppText variant="label" color="textTertiary">
            {paper.code}
          </AppText>
          {live && <Chip label="Presenting now" icon="waves" color={theme.live} solid />}
          {arxiv[paper.id] && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Read the arXiv PDF"
              onPress={() => router.push({ pathname: '/pdf/[id]', params: { id: arxiv[paper.id].id, paper: paper.id } })}>
              <Chip label="arXiv PDF" icon="doc" color="#B31B1B" />
            </Pressable>
          )}
        </View>
        <AppText variant="title" selectable style={{ fontSize: 26, lineHeight: 32 }}>
          {paper.title}
        </AppText>
        <View style={styles.when}>
          <Icon name="clock" size={14} color={theme.tint} />
          <AppText variant="callout" tint={theme.tint} style={{ fontWeight: '600' }}>
            {formatDate(day.date, { weekday: true })} · {formatRange(paper.start, paper.end, prefs.use24h)}
          </AppText>
        </View>
        <View style={styles.when}>
          <Icon name="pin" size={14} color={theme.textSecondary} />
          <AppText variant="callout" color="textSecondary">
            {session.room}
          </AppText>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          label={starred ? 'In My CDC' : 'Add to My CDC'}
          icon={starred ? 'starFill' : 'star'}
          variant={starred ? 'filled' : 'tinted'}
          color={starred ? '#E09612' : theme.tint}
          onPress={() => prefs.togglePaper(paper.id)}
          style={{ flexGrow: 1 }}
        />
        <Button
          label="Share"
          icon="share"
          onPress={() =>
            shareText(
              `${paper.title} (${paper.code})\n${day.name} ${formatRange(paper.start, paper.end, prefs.use24h)} HST · ${session.room}\nCDC 2026, Honolulu`,
              url,
            )
          }
        />
      </View>

      <SectionHeader overline={`${paper.authors.length} author${paper.authors.length === 1 ? '' : 's'}`} title="Authors" />
      <Group>
        {paper.authors.map((a, i) => (
          <View key={`${a.a}-${i}`}>
            <AuthorRow id={a.a} subtitle={a.f} />
            {i < paper.authors.length - 1 && <Divider inset={66} />}
          </View>
        ))}
      </Group>

      {paper.kw.length > 0 && (
        <View style={styles.keywords}>
          {paper.kw.map((k) => (
            <Pressable
              key={k}
              onPress={() => {
                haptic.tap();
                router.push({ pathname: '/keyword/[id]', params: { id: k } });
              }}
              style={({ pressed }) => [
                styles.keyword,
                { backgroundColor: `${theme.tint}14`, borderColor: `${theme.tint}33` },
                pressed && ui.pressed,
              ]}>
              <Icon name="tag" size={12} color={theme.tint} />
              <AppText variant="label" tint={theme.tint}>
                {program.keywords[k] ?? k}
              </AppText>
            </Pressable>
          ))}
        </View>
      )}

      {paper.abs ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="overline" tint={theme.tint}>
            Abstract
          </AppText>
          <AppText selectable style={{ fontFamily: Display.body, fontSize: 17, lineHeight: 27 }}>
            {paper.abs}
          </AppText>
        </Card>
      ) : (
        <Card>
          <AppText variant="callout" color="textSecondary">
            No abstract is listed for this entry in the official program.
          </AppText>
        </Card>
      )}

      <ArxivCard paperId={paper.id} />

      <PaperNotes paperId={paper.id} />

      <SectionHeader overline="Presented in" title="Session" />
      <SessionCard session={session} now={now} showTime />

      <Button label="View in official PaperPlaza program" icon="external" variant="plain" onPress={() => openWeb(url)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  keywords: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  keyword: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
