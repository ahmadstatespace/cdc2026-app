import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Hero } from '@/components/hero';
import { Group, ListRow, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { BottomTabInset, MaxContentWidth, Palette, Radius, Spacing } from '@/constants/theme';
import { openWeb } from '@/data/links';
import { useData } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';

export default function InfoScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { info, idx } = useData();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: BottomTabInset + Spacing.six }}>
      <Hero compact>
        <AppText variant="overline" tint="rgba(255,255,255,0.85)">
          {info.conference.city}
        </AppText>
        <AppText variant="title" tint="#fff">
          Info
        </AppText>
        <AppText variant="callout" tint="rgba(255,255,255,0.9)">
          Venue, food, people and everything in between.
        </AppText>
      </Hero>

      <View style={styles.body}>
        {info.venue.image && (
          <View style={styles.venueCard}>
            <Image source={info.venue.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
            <View style={styles.venueShade} />
            <View style={styles.venueText}>
              <AppText variant="overline" tint="rgba(255,255,255,0.9)">
                Conference venue
              </AppText>
              <AppText variant="heading" tint="#fff">
                {info.venue.name}
              </AppText>
            </View>
          </View>
        )}

        <Group>
          <ListRow
            icon="wifi"
            iconColor={Palette.reef}
            title="Wi-Fi"
            value={info.wifi.network ?? 'Soon'}
            onPress={() => router.push('/venue')}
          />
          <ListRow
            icon="building"
            iconColor={Palette.lagoon}
            title="Venue & rooms"
            subtitle={`${idx.rooms.length} meeting rooms · live room schedules`}
            onPress={() => router.push('/venue')}
          />
          <ListRow
            icon="party"
            iconColor={Palette.hibiscus}
            title="Social program"
            subtitle="Receptions, banquet, coffee breaks, outreach"
            onPress={() => router.push('/social')}
          />
          <ListRow
            icon="mic"
            iconColor={Palette.coral}
            title="Plenary speakers"
            subtitle="Including the 2026 Bode Lecture"
            onPress={() => router.push('/plenaries')}
            last
          />
        </Group>

        <SectionHeader overline="Hawaiʻi" title="Around Honolulu" />
        <Group>
          <ListRow
            icon="food"
            iconColor={Palette.coral}
            title="Eat & drink"
            subtitle="Coffee, poke, plate lunch, sunset drinks"
            onPress={() => router.push('/eat')}
          />
          <ListRow
            icon="beach"
            iconColor={Palette.lagoon}
            title="Explore Honolulu"
            subtitle="Diamond Head, Hanauma Bay, Mānoa Falls…"
            onPress={() => router.push('/explore')}
          />
          <ListRow
            icon="plane"
            iconColor={Palette.reef}
            title="Getting here & local tips"
            subtitle="Airport transfers, weather, a little Hawaiian"
            onPress={() => router.push('/travel')}
            last
          />
        </Group>

        <SectionHeader overline="CDC 2026" title="The conference" />
        <Group>
          <ListRow
            icon="people"
            iconColor={Palette.orchid}
            title="Organizing committee"
            onPress={() => router.push('/committee')}
          />
          <ListRow icon="sponsor" iconColor="#D98A0B" title="Sponsors & exhibitors" onPress={() => router.push('/sponsors')} />
          <ListRow
            icon="globe"
            iconColor={Palette.reef}
            title="Conference website"
            subtitle="cdc2026.ieeecss.org"
            onPress={() => openWeb(info.conference.website)}
            last
          />
        </Group>

        <Group>
          <ListRow icon="info" iconColor={theme.textSecondary} title="About this app" subtitle="Live updates, preview mode, settings" onPress={() => router.push('/about')} last />
        </Group>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  venueCard: {
    height: 170,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    boxShadow: '0 10px 26px rgba(6,42,51,0.18)',
  },
  venueShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(3,20,26,0.35)' },
  venueText: { padding: Spacing.three, gap: 2 },
});
