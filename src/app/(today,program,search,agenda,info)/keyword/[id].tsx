import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { PaperRow } from '@/components/program-items';
import { Divider, EmptyState, Group, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { sortPapers } from '@/data/sort';
import { useData } from '@/data/store';
import { formatDate } from '@/data/time';
import type { Paper } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

export default function KeywordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const now = useNow();
  const { idx, program } = useData();
  const label = program.keywords[id];

  const byDay = useMemo(() => {
    const groups = new Map<string, Paper[]>();
    for (const p of sortPapers(idx, idx.keywordPapers.get(id) ?? [])) {
      const day = idx.sessionById.get(p.s)!.day;
      groups.set(day, [...(groups.get(day) ?? []), p]);
    }
    return [...groups.entries()];
  }, [idx, id]);

  if (!label) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <EmptyState icon="tag" title="Topic not found" body="This keyword is not used in the current program." />
      </Screen>
    );
  }

  const total = byDay.reduce((n, [, list]) => n + list.length, 0);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Topic' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="overline" tint={theme.tint}>
          Keyword · {total} paper{total === 1 ? '' : 's'}
        </AppText>
        <AppText variant="title">{label}</AppText>
      </View>
      {byDay.map(([dayId, papers]) => {
        const day = idx.dayById.get(dayId as never)!;
        return (
          <View key={dayId} style={{ gap: Spacing.two }}>
            <SectionHeader overline={`${papers.length} paper${papers.length === 1 ? '' : 's'}`} title={formatDate(day.date, { weekday: true })} />
            <Group>
              {papers.map((p, i) => (
                <View key={p.id}>
                  <PaperRow paper={p} showSession now={now} />
                  {i < papers.length - 1 && <Divider inset={72} />}
                </View>
              ))}
            </Group>
          </View>
        );
      })}
    </Screen>
  );
}
