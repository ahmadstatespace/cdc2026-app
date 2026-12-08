import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { openWeb } from '@/data/links';
import { useData } from '@/data/store';

export default function SponsorsScreen() {
  const { info } = useData();
  const tiers = [...new Set(info.sponsors.map((s) => s.tier))];

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Sponsors' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">Sponsors & exhibitors</AppText>
        <AppText variant="callout" color="textSecondary">
          Mahalo to the organizations that make CDC 2026 possible.
        </AppText>
      </View>
      {tiers.map((tier) => (
        <View key={tier} style={{ gap: Spacing.two }}>
          <SectionHeader overline="Sponsor" title={tier} />
          {info.sponsors
            .filter((s) => s.tier === tier)
            .map((s) => (
              <Card key={s.name} style={{ gap: 12 }}>
                {s.logo && (
                  <View style={styles.logoWrap}>
                    <Image source={s.logo} style={styles.logo} contentFit="contain" transition={200} />
                  </View>
                )}
                <AppText variant="subheading">{s.name}</AppText>
                <AppText variant="callout" color="textSecondary">
                  {s.blurb}
                </AppText>
                {s.url && <Button label="Visit website" icon="external" onPress={() => openWeb(s.url!)} style={{ alignSelf: 'flex-start' }} />}
              </Card>
            ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoWrap: { backgroundColor: '#fff', borderRadius: Radius.md, padding: 14, alignItems: 'center' },
  logo: { width: '100%', height: 64 },
});
