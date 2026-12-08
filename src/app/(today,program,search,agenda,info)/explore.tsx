import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card, Screen } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Palette, Radius, Spacing } from '@/constants/theme';
import { useData } from '@/data/store';

export default function ExploreScreen() {
  const { info } = useData();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Explore' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">Explore Honolulu</AppText>
        <AppText variant="callout" color="textSecondary">
          The gateway to the Pacific — craters, reefs, rainforest and royal history, all within reach of Waikīkī.
        </AppText>
      </View>
      {info.explore.map((e) =>
        e.image ? (
          <View key={e.name} style={styles.photoCard}>
            <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
            <LinearGradient colors={['transparent', 'rgba(3,20,26,0.85)']} style={StyleSheet.absoluteFill} />
            <View style={styles.photoText}>
              <AppText variant="heading" tint="#fff">
                {e.name}
              </AppText>
              <AppText variant="callout" tint="rgba(255,255,255,0.9)">
                {e.blurb}
              </AppText>
            </View>
          </View>
        ) : (
          <Card key={e.name} style={{ gap: 4, borderLeftWidth: 4, borderLeftColor: Palette.lagoon }}>
            <AppText variant="heading">{e.name}</AppText>
            <AppText variant="callout" color="textSecondary">
              {e.blurb}
            </AppText>
          </Card>
        ),
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoCard: { height: 230, borderRadius: Radius.xl, overflow: 'hidden', justifyContent: 'flex-end' },
  photoText: { padding: Spacing.three, gap: 4 },
});
