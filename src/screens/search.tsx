import { Stack, useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AuthorRow, PaperRow, SessionCard } from '@/components/program-items';
import { Icon } from '@/components/ui/icon';
import { Button, Divider, EmptyState, Group, haptic, ListRow, Pill, SectionHeader, styles as ui } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { EMPTY_RESULTS, search } from '@/data/search';
import { useData } from '@/data/store';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

type Scope = 'all' | 'people' | 'papers' | 'sessions' | 'topics';

const PREVIEW = { people: 5, papers: 8, sessions: 4 };
const PAGE = 40;

export default function SearchScreen() {
  const theme = useTheme();
  const router = useRouter();
  const now = useNow();
  const prefs = usePrefs();
  const { idx } = useData();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [limit, setLimit] = useState(PAGE);
  const deferred = useDeferredValue(query);

  const results = useMemo(() => (deferred.trim().length >= 2 ? search(deferred, idx) : EMPTY_RESULTS), [deferred, idx]);
  const popular = useMemo(() => [...idx.keywordsSorted].sort((a, b) => b.count - a.count).slice(0, 18), [idx]);

  const onChange = (text: string) => {
    setQuery(text);
    setLimit(PAGE);
  };

  const commit = () => prefs.addRecentSearch(query);

  const searching = deferred.trim().length >= 2;
  const show = (s: Exclude<Scope, 'all'>) => scope === 'all' || scope === s;
  const cap = (n: number, key: keyof typeof PREVIEW) => (scope === 'all' ? PREVIEW[key] : limit) ?? n;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Search',
          headerLargeTitleEnabled: true,
          headerSearchBarOptions:
            Platform.OS === 'ios'
              ? {
                  placeholder: 'Papers, people, topics, rooms',
                  autoCapitalize: 'none',
                  hideWhenScrolling: false,
                  tintColor: theme.tint,
                  onChangeText: (e) => onChange(e.nativeEvent.text),
                  onSearchButtonPress: commit,
                  onCancelButtonPress: () => onChange(''),
                }
              : undefined,
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: theme.background }}
        contentContainerStyle={styles.content}>
        {Platform.OS !== 'ios' && (
          <View style={[styles.field, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <Icon name="search" size={18} color={theme.textSecondary} />
            <TextInput
              value={query}
              onChangeText={onChange}
              onSubmitEditing={commit}
              placeholder="Papers, people, topics, rooms"
              placeholderTextColor={theme.textTertiary}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, { color: theme.text }]}
            />
            {query.length > 0 && (
              <Pressable onPress={() => onChange('')} hitSlop={10}>
                <Icon name="close" size={16} color={theme.textTertiary} />
              </Pressable>
            )}
          </View>
        )}

        {!searching ? (
          <View style={{ gap: Spacing.three }}>
            {prefs.recentSearches.length > 0 && (
              <View style={{ gap: Spacing.two }}>
                <View style={styles.rowBetween}>
                  <AppText variant="overline" color="textSecondary">
                    Recent
                  </AppText>
                  <Pressable onPress={() => prefs.update({ recentSearches: [] })} hitSlop={8}>
                    <AppText variant="label" tint={theme.tint}>
                      Clear
                    </AppText>
                  </Pressable>
                </View>
                <View style={styles.wrap}>
                  {prefs.recentSearches.map((r) => (
                    <Pill key={r} label={r} icon="history" selected={false} onPress={() => onChange(r)} />
                  ))}
                </View>
              </View>
            )}

            <Group>
              <ListRow
                icon="people"
                title="People A–Z"
                subtitle={`${idx.authorsSorted.length.toLocaleString()} authors, chairs and organizers`}
                onPress={() => router.push('/authors')}
              />
              <ListRow
                icon="tag"
                iconColor="#8C5FD0"
                title="Topics"
                subtitle={`${idx.keywordsSorted.length} keywords across ${idx.paperSearch.length.toLocaleString()} papers`}
                onPress={() => router.push('/keywords')}
              />
              <ListRow
                icon="door"
                iconColor="#2F6FA3"
                title="Rooms"
                subtitle={`${idx.rooms.length} rooms at Hilton Hawaiian Village`}
                onPress={() => router.push('/venue')}
                last
              />
            </Group>

            <SectionHeader overline="Most papers" title="Popular topics" />
            <View style={styles.wrap}>
              {popular.map((k) => (
                <Pressable
                  key={k.id}
                  onPress={() => {
                    haptic.tap();
                    router.push({ pathname: '/keyword/[id]', params: { id: k.id } });
                  }}
                  style={({ pressed }) => [
                    styles.topic,
                    { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                    pressed && ui.pressed,
                  ]}>
                  <AppText variant="label">{k.label}</AppText>
                  <AppText variant="caption" color="textTertiary">
                    {k.count}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : results.total === 0 ? (
          <EmptyState icon="search" art="turtle" title="No matches" body={`Nothing in the program matches “${deferred.trim()}”. Try a surname, a keyword or a room.`} />
        ) : (
          <View style={{ gap: Spacing.three }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Pill label={`All ${results.total}`} selected={scope === 'all'} onPress={() => setScope('all')} />
              {results.authors.length > 0 && (
                <Pill label={`People ${results.authors.length}`} selected={scope === 'people'} onPress={() => setScope('people')} />
              )}
              {results.papers.length > 0 && (
                <Pill label={`Papers ${results.papers.length}`} selected={scope === 'papers'} onPress={() => setScope('papers')} />
              )}
              {results.sessions.length > 0 && (
                <Pill label={`Sessions ${results.sessions.length}`} selected={scope === 'sessions'} onPress={() => setScope('sessions')} />
              )}
              {results.keywords.length + results.rooms.length > 0 && (
                <Pill
                  label={`Topics & rooms ${results.keywords.length + results.rooms.length}`}
                  selected={scope === 'topics'}
                  onPress={() => setScope('topics')}
                />
              )}
            </ScrollView>

            {show('topics') && results.keywords.length + results.rooms.length > 0 && (
              <Group>
                {results.keywords.map((k, i) => (
                  <ListRow
                    key={k.id}
                    icon="tag"
                    iconColor="#8C5FD0"
                    title={k.label}
                    value={`${k.count}`}
                    onPress={() => router.push({ pathname: '/keyword/[id]', params: { id: k.id } })}
                    last={i === results.keywords.length - 1 && results.rooms.length === 0}
                  />
                ))}
                {results.rooms.map((r, i) => (
                  <ListRow
                    key={r.name}
                    icon="door"
                    iconColor="#2F6FA3"
                    title={r.name}
                    value={`${r.count} sessions`}
                    onPress={() => router.push({ pathname: '/room/[name]', params: { name: r.name } })}
                    last={i === results.rooms.length - 1}
                  />
                ))}
              </Group>
            )}

            {show('people') && results.authors.length > 0 && (
              <ResultSection
                title="People"
                count={results.authors.length}
                shown={cap(results.authors.length, 'people')}
                onMore={() => (scope === 'all' ? setScope('people') : setLimit((l) => l + PAGE))}>
                <Group>
                  {results.authors.slice(0, cap(0, 'people')).map((a, i, arr) => (
                    <View key={a.id}>
                      <AuthorRow id={a.id} />
                      {i < arr.length - 1 && <Divider inset={66} />}
                    </View>
                  ))}
                </Group>
              </ResultSection>
            )}

            {show('papers') && results.papers.length > 0 && (
              <ResultSection
                title="Papers"
                count={results.papers.length}
                shown={cap(results.papers.length, 'papers')}
                onMore={() => (scope === 'all' ? setScope('papers') : setLimit((l) => l + PAGE))}>
                <Group>
                  {results.papers.slice(0, cap(0, 'papers')).map((p, i, arr) => (
                    <View key={p.id}>
                      <PaperRow paper={p} showSession now={now} />
                      {i < arr.length - 1 && <Divider inset={72} />}
                    </View>
                  ))}
                </Group>
              </ResultSection>
            )}

            {show('sessions') && results.sessions.length > 0 && (
              <ResultSection
                title="Sessions"
                count={results.sessions.length}
                shown={cap(results.sessions.length, 'sessions')}
                onMore={() => (scope === 'all' ? setScope('sessions') : setLimit((l) => l + PAGE))}>
                <View style={{ gap: 10 }}>
                  {results.sessions.slice(0, cap(0, 'sessions')).map((s) => (
                    <SessionCard key={s.id} session={s} now={now} showDay showTime compact />
                  ))}
                </View>
              </ResultSection>
            )}
          </View>
        )}
      </ScrollView>
    </>
  );
}

function ResultSection({
  title,
  count,
  shown,
  onMore,
  children,
}: {
  title: string;
  count: number;
  shown: number;
  onMore: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: Spacing.two }}>
      <SectionHeader overline={`${count} match${count === 1 ? '' : 'es'}`} title={title} />
      {children}
      {count > shown && <Button label={`Show ${Math.min(PAGE, count - shown)} more`} variant="plain" onPress={onMore} />}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: BottomTabInset + Spacing.six,
    gap: Spacing.three,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    height: 46,
  },
  input: { flex: 1, fontSize: 16, height: 44 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
