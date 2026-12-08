import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Group, ListRow, Pill, Screen } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Palette, Spacing } from '@/constants/theme';
import { useData } from '@/data/store';

export default function KeywordsScreen() {
  const router = useRouter();
  const { idx } = useData();
  const [sort, setSort] = useState<'popular' | 'az'>('popular');

  const list = useMemo(
    () => (sort === 'az' ? idx.keywordsSorted : [...idx.keywordsSorted].sort((a, b) => b.count - a.count)),
    [idx, sort],
  );
  const max = Math.max(...idx.keywordsSorted.map((k) => k.count), 1);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Topics' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">Topics</AppText>
        <AppText variant="callout" color="textSecondary">
          {idx.keywordsSorted.length} keywords authors chose for their papers.
        </AppText>
      </View>
      <View style={styles.sort}>
        <Pill label="Most papers" selected={sort === 'popular'} onPress={() => setSort('popular')} />
        <Pill label="A–Z" icon="abc" selected={sort === 'az'} onPress={() => setSort('az')} />
      </View>
      <Group>
        {list.map((k, i) => (
          <View key={k.id}>
            <ListRow
              title={k.label}
              value={String(k.count)}
              onPress={() => router.push({ pathname: '/keyword/[id]', params: { id: k.id } })}
              last={i === list.length - 1}
            />
            <View pointerEvents="none" style={[styles.bar, { width: `${(k.count / max) * 100}%` }]} />
          </View>
        ))}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sort: { flexDirection: 'row', gap: 8 },
  bar: { position: 'absolute', left: 0, bottom: 0, height: 2, backgroundColor: `${Palette.lagoon}55` },
});
