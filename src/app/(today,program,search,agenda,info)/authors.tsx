import { Stack } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Platform, Pressable, SectionList, StyleSheet, TextInput, View } from 'react-native';

import { AuthorRow } from '@/components/program-items';
import { Icon } from '@/components/ui/icon';
import { Divider } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { normalize, type AuthorEntry } from '@/data/indexes';
import { useData } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';

export default function AuthorsScreen() {
  const theme = useTheme();
  const { idx } = useData();
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query);

  const sections = useMemo(() => {
    const tokens = normalize(q.trim()).split(/\s+/).filter(Boolean);
    const list = tokens.length ? idx.authorsSorted.filter((a) => tokens.every((t) => a.norm.includes(t))) : idx.authorsSorted;
    const map = new Map<string, AuthorEntry[]>();
    for (const a of list) {
      const letter = normalize(a.name[0] ?? '#').toUpperCase();
      const key = /[A-Z]/.test(letter) ? letter : '#';
      map.set(key, [...(map.get(key) ?? []), a]);
    }
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [idx, q]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title: 'People',
          headerSearchBarOptions:
            Platform.OS === 'ios'
              ? {
                  placeholder: 'Find a name',
                  autoCapitalize: 'words',
                  hideWhenScrolling: false,
                  tintColor: theme.tint,
                  onChangeText: (e) => setQuery(e.nativeEvent.text),
                  onCancelButtonPress: () => setQuery(''),
                }
              : undefined,
        }}
      />
      <SectionList
        sections={sections}
        keyExtractor={(a) => a.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        initialNumToRender={20}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.six }}
        ListHeaderComponent={
          Platform.OS !== 'ios' ? (
            <View style={[styles.field, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <Icon name="search" size={17} color={theme.textSecondary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Find a name"
                placeholderTextColor={theme.textTertiary}
                style={[styles.input, { color: theme.text }]}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <Icon name="close" size={15} color={theme.textTertiary} />
                </Pressable>
              )}
            </View>
          ) : undefined
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.letterWrap}>
            <AppText variant="heading" tint={theme.tint}>
              {section.title}
            </AppText>
          </View>
        )}
        renderItem={({ item, index, section }) => (
          <View style={[styles.rowWrap, { backgroundColor: theme.backgroundElement }, index === 0 && styles.first, index === section.data.length - 1 && styles.last]}>
            <AuthorRow id={item.id} />
            {index < section.data.length - 1 && <Divider inset={66} />}
          </View>
        )}
        ListEmptyComponent={
          <AppText variant="callout" color="textSecondary" style={{ textAlign: 'center', marginTop: Spacing.five }}>
            No one by that name in the program.
          </AppText>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.three,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    height: 44,
  },
  input: { flex: 1, fontSize: 16, height: 42 },
  letterWrap: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three + 4, paddingTop: Spacing.three, paddingBottom: 6 },
  rowWrap: { width: '100%', maxWidth: MaxContentWidth - Spacing.three * 2, alignSelf: 'center', overflow: 'hidden' },
  first: { borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg },
  last: { borderBottomLeftRadius: Radius.lg, borderBottomRightRadius: Radius.lg },
});
