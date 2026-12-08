import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { Avatar, PaperRow, SessionCard, usePhoto } from '@/components/program-items';
import { Button, Chip, Divider, EmptyState, Group, haptic, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import photoSources from '@/assets/data/photo-sources.json';
import { openWeb } from '@/data/links';
import { usePrefs } from '@/data/prefs';
import { sortPapers, sortSessions } from '@/data/sort';
import { useData } from '@/data/store';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

export default function AuthorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const now = useNow();
  const prefs = usePrefs();
  const { idx, info } = useData();
  const author = idx.authors.get(id);
  const photo = usePhoto(id);
  const source = (photoSources as Record<string, { page?: string; institution?: string }>)[id];

  if (!author) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <EmptyState icon="person" title="Person not found" body="They may no longer appear in the latest program." />
      </Screen>
    );
  }

  const papers = sortPapers(idx, author.papers);
  const chaired = sortSessions(idx, [...new Set(author.roles.map((r) => r.session))]);
  const isMe = prefs.myAuthorId === author.id;
  const allStarred = papers.length > 0 && papers.every((p) => prefs.isPaperStarred(p.id));

  return (
    <Screen>
      <Stack.Screen options={{ title: '' }} />

      <View style={styles.header}>
        <Avatar name={author.name} size={96} authorId={author.id} />
        <AppText variant="title" style={{ textAlign: 'center' }} selectable>
          {author.display}
        </AppText>
        {author.affiliations.map((f) => (
          <AppText key={f} variant="callout" color="textSecondary" style={{ textAlign: 'center' }}>
            {f}
          </AppText>
        ))}
        <View style={styles.chips}>
          {papers.length > 0 && <Chip label={`${papers.length} paper${papers.length === 1 ? '' : 's'}`} color={theme.tint} icon="doc" />}
          {chaired.length > 0 && <Chip label={`${chaired.length} session role${chaired.length === 1 ? '' : 's'}`} color={theme.accent} icon="mic" />}
          {isMe && <Chip label="This is you" color="#E09612" icon="starFill" solid />}
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          label={isMe ? 'Not me' : 'This is me'}
          icon="badge"
          variant={isMe ? 'tinted' : 'filled'}
          onPress={() => {
            haptic.success();
            prefs.update({ myAuthorId: isMe ? null : author.id });
          }}
          style={{ flexGrow: 1 }}
        />
        {papers.length > 0 && (
          <Button
            label={allStarred ? 'All starred' : 'Star all talks'}
            icon={allStarred ? 'starFill' : 'star'}
            color="#E09612"
            onPress={() => {
              const ids = new Set(prefs.starredPapers);
              for (const p of papers) {
                if (allStarred) ids.delete(p.id);
                else ids.add(p.id);
              }
              prefs.update({ starredPapers: [...ids] });
            }}
            style={{ flexGrow: 1 }}
          />
        )}
      </View>

      {photo && source?.page && (
        <AppText variant="caption" color="textTertiary" style={{ textAlign: 'center' }}>
          Photo from{' '}
          <AppText variant="caption" tint={theme.tint} onPress={() => openWeb(source.page!)}>
            {source.institution ?? 'their institution'}’s profile page
          </AppText>
          . Prefer it removed?{' '}
          {info.photoRemovalContact ? (
            <>
              Email{' '}
              <AppText
                variant="caption"
                tint={theme.tint}
                onPress={() =>
                  Linking.openURL(
                    `mailto:${info.photoRemovalContact}?subject=${encodeURIComponent(`CDC 2026 app: remove photo of ${author.display}`)}`,
                  )
                }>
                {info.photoRemovalContact}
              </AppText>
            </>
          ) : (
            'Let the registration desk know'
          )}{' '}
          and it disappears from the app within minutes.
        </AppText>
      )}

      {papers.length > 0 && (
        <>
          <SectionHeader overline="Presenting" title="Papers" />
          <Group>
            {papers.map((p, i) => (
              <View key={p.id}>
                <PaperRow paper={p} showSession now={now} />
                {i < papers.length - 1 && <Divider inset={72} />}
              </View>
            ))}
          </Group>
        </>
      )}

      {chaired.length > 0 && (
        <>
          <SectionHeader
            overline="Chairing & organizing"
            title={chaired.length === 1 ? 'Session' : 'Sessions'}
          />
          <View style={{ gap: 10 }}>
            {chaired.map((s) => (
              <SessionCard key={s.id} session={s} now={now} showDay showTime compact />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: 6, marginTop: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
