import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card, Chip, Screen } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Display, Palette, Radius, Spacing } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { formatDate, formatRange } from '@/data/time';

export default function PlenariesScreen() {
  const router = useRouter();
  const prefs = usePrefs();
  const { info, idx } = useData();

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Plenaries' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">Plenary speakers</AppText>
        <AppText variant="callout" color="textSecondary">
          One each morning, Tuesday to Friday, before the parallel sessions.
        </AppText>
      </View>
      {info.plenaries.map((p) => {
        const s = idx.sessionById.get(p.sessionId);
        if (!s) return null;
        const day = idx.dayById.get(s.day)!;
        const abs = idx.paperById.get(s.papers[0])?.abs;
        return (
          <Card key={p.sessionId} onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })} style={{ padding: 0, overflow: 'hidden' }}>
            {p.photo && <Image source={p.photo} style={styles.photo} contentFit="cover" contentPosition="top" transition={250} />}
            <View style={{ padding: Spacing.three, gap: 8 }}>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Chip label={`${formatDate(day.date, { weekday: true })} · ${formatRange(s.start, s.end, prefs.use24h)}`} color={Palette.hibiscus} icon="calendar" />
                {p.label && <Chip label={p.label} color="#D98A0B" icon="trophy" solid />}
              </View>
              <AppText variant="heading">{s.title}</AppText>
              <View>
                <AppText variant="subheading">{p.name}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {p.affiliation} · {s.room}
                </AppText>
              </View>
              {abs && (
                <AppText variant="callout" color="textSecondary" numberOfLines={4} style={{ fontFamily: Display.body }}>
                  {abs}
                </AppText>
              )}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 240, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg },
});
