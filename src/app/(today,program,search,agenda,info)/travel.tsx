import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Sun } from '@/components/hero';
import { Icon } from '@/components/ui/icon';
import { Card, Divider, Group, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Display, Palette, Spacing } from '@/constants/theme';
import { useData } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';

export default function TravelScreen() {
  const theme = useTheme();
  const { info } = useData();
  const t = info.travel;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Getting here' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">Getting here</AppText>
        <AppText variant="callout" color="textSecondary">
          {t.airport}
        </AppText>
      </View>

      <Group>
        {t.transport.map((m, i) => (
          <View key={m.name}>
            <View style={styles.row}>
              <View style={[styles.icon, { backgroundColor: `${Palette.reef}1C` }]}>
                <Icon name="car" size={18} color={Palette.reef} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="callout" style={{ fontWeight: '600' }}>
                  {m.name}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {m.detail}
                </AppText>
              </View>
              {m.price && (
                <AppText variant="label" tint={theme.tint} style={{ maxWidth: 110, textAlign: 'right' }}>
                  {m.price}
                </AppText>
              )}
            </View>
            {i < t.transport.length - 1 && <Divider inset={62} />}
          </View>
        ))}
      </Group>

      <Card style={styles.weather}>
        <Sun size={64} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subheading">{t.weather.title}</AppText>
          <AppText variant="callout" color="textSecondary">
            {t.weather.body}
          </AppText>
        </View>
      </Card>

      <SectionHeader overline="Be a good guest" title="Local tips" />
      <Group>
        {t.tips.map((tip, i) => (
          <View key={tip.title}>
            <View style={[styles.row, { alignItems: 'flex-start' }]}>
              <View style={[styles.icon, { backgroundColor: `${Palette.lagoon}1C` }]}>
                <Icon name="leaf" size={18} color={Palette.lagoon} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="callout" style={{ fontWeight: '600' }}>
                  {tip.title}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {tip.body}
                </AppText>
              </View>
            </View>
            {i < t.tips.length - 1 && <Divider inset={62} />}
          </View>
        ))}
      </Group>

      <SectionHeader overline="ʻŌlelo Hawaiʻi" title="A few words" />
      <View style={styles.phrases}>
        {t.phrases.map((p) => (
          <Card key={p.word} style={styles.phrase}>
            <AppText style={{ fontFamily: Display.italic, fontSize: 22, lineHeight: 28 }} tint={theme.tint}>
              {p.word}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {p.meaning}
            </AppText>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.three, paddingVertical: 12 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  weather: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  phrases: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  phrase: { flexBasis: '47%', flexGrow: 1, gap: 2, padding: 14 },
});
