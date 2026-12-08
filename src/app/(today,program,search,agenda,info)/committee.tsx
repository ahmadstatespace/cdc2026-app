import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/program-items';
import { Divider, Group, Pill, Screen } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useData } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';

export default function CommitteeScreen() {
  const theme = useTheme();
  const { info } = useData();
  const [tab, setTab] = useState<'organizing' | 'program'>('organizing');

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Committees' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">The people behind CDC 2026</AppText>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pill label="Organizing" selected={tab === 'organizing'} onPress={() => setTab('organizing')} />
        <Pill label={`Program committee · ${info.programCommittee.length}`} selected={tab === 'program'} onPress={() => setTab('program')} />
      </View>

      {tab === 'organizing' ? (
        <View style={styles.grid}>
          {info.committee.map((m) => (
            <View key={`${m.role}-${m.name}`} style={[styles.person, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              {m.photo ? (
                <Image source={m.photo} style={styles.photo} contentFit="cover" contentPosition="top" transition={200} />
              ) : (
                <Avatar name={m.name} size={72} />
              )}
              <AppText variant="overline" tint={theme.tint} style={{ textAlign: 'center' }} numberOfLines={2}>
                {m.role}
              </AppText>
              <AppText variant="callout" style={{ fontWeight: '700', textAlign: 'center' }}>
                {m.name}
              </AppText>
              <AppText variant="caption" color="textSecondary" style={{ textAlign: 'center' }} numberOfLines={2}>
                {m.affiliation}
              </AppText>
            </View>
          ))}
        </View>
      ) : (
        <Group>
          {[...info.programCommittee]
            .sort((a, b) => a.name.split(' ').pop()!.localeCompare(b.name.split(' ').pop()!))
            .map((m, i, arr) => (
              <View key={m.name}>
                <View style={styles.row}>
                  <Avatar name={m.name} size={34} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="callout" style={{ fontWeight: '600' }}>
                      {m.name}
                    </AppText>
                    <AppText variant="caption" color="textSecondary">
                      {m.affiliation}
                    </AppText>
                  </View>
                </View>
                {i < arr.length - 1 && <Divider inset={62} />}
              </View>
            ))}
        </Group>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  person: {
    flexBasis: '47%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 4,
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  photo: { width: 76, height: 76, borderRadius: 38, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.three, paddingVertical: 10 },
});
