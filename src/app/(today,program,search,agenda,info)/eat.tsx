import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Card, Chip, EmptyState, Pill, Screen } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Palette, Spacing } from '@/constants/theme';
import { openMaps } from '@/data/links';
import { useData } from '@/data/store';
import type { Place } from '@/data/types';
import { useTheme } from '@/hooks/use-theme';

const CATEGORIES: { id: Place['category'] | 'all'; label: string; icon: IconName; color: string }[] = [
  { id: 'all', label: 'All', icon: 'sparkles', color: Palette.lagoon },
  { id: 'cafe', label: 'Coffee & breakfast', icon: 'coffee', color: '#B07A3B' },
  { id: 'restaurant', label: 'Eat', icon: 'food', color: Palette.coral },
  { id: 'bar', label: 'Sunset drinks', icon: 'drink', color: Palette.orchid },
  { id: 'treat', label: 'Sweet treats', icon: 'treat', color: Palette.hibiscus },
  { id: 'essentials', label: 'Essentials', icon: 'cart', color: Palette.reef },
];

export default function EatScreen() {
  const theme = useTheme();
  const { info } = useData();
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]['id']>('all');
  const [walkable, setWalkable] = useState(false);

  const places = useMemo(
    () =>
      info.places
        .filter((p) => (cat === 'all' || p.category === cat) && (!walkable || (p.walkMin != null && p.walkMin <= 15)))
        .sort((a, b) => (a.walkMin ?? 999) - (b.walkMin ?? 999)),
    [info.places, cat, walkable],
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Eat & drink' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">ʻOno eats nearby</AppText>
        <AppText variant="callout" color="textSecondary">
          Hand-picked spots around Hilton Hawaiian Village, sorted by walking time.
        </AppText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -Spacing.three }}>
        <View style={{ width: Spacing.three - 8 }} />
        {CATEGORIES.map((c) => (
          <Pill key={c.id} label={c.label} icon={c.icon} color={c.color} selected={cat === c.id} onPress={() => setCat(c.id)} />
        ))}
        <View style={{ width: Spacing.three - 8 }} />
      </ScrollView>
      <Pill label="≤ 15 min walk" icon="walk" selected={walkable} onPress={() => setWalkable((w) => !w)} />

      {places.length === 0 && (
        <EmptyState icon="food" art="island" title="Recommendations coming soon" body="The local arrangements team is finalizing the list." />
      )}

      {places.map((p) => {
        const c = CATEGORIES.find((x) => x.id === p.category) ?? CATEGORIES[0];
        return (
          <Card key={p.id} style={{ gap: 10 }}>
            <View style={styles.top}>
              <View style={[styles.icon, { backgroundColor: `${c.color}1C` }]}>
                <Icon name={c.icon} size={20} color={c.color} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="subheading">{p.name}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {p.cuisine} · {p.neighborhood}
                </AppText>
              </View>
              <AppText variant="label" color="textSecondary">
                {p.price}
              </AppText>
            </View>
            <AppText variant="callout">{p.blurb}</AppText>
            {p.tip && (
              <View style={[styles.tip, { backgroundColor: `${Palette.mango}1A` }]}>
                <Icon name="bulb" size={14} color="#C27C0E" />
                <AppText variant="caption" style={{ flex: 1 }} tint={theme.text}>
                  {p.tip}
                </AppText>
              </View>
            )}
            <View style={styles.bottom}>
              <Chip
                label={p.walkMin != null ? `${p.walkMin} min walk` : 'Short ride'}
                icon={p.walkMin != null ? 'walk' : 'car'}
                color={theme.tint}
              />
              {p.reservations && <Chip label="Reserve ahead" icon="calendar" color={theme.accent} />}
              <View style={{ flex: 1 }} />
              <Button label="Directions" icon="map" onPress={() => openMaps(p.name, p.lat, p.lng)} style={{ paddingVertical: 8 }} />
            </View>
          </Card>
        );
      })}
      {places.length > 0 && (
        <AppText variant="caption" color="textTertiary" style={{ textAlign: 'center' }}>
          Hours change — check before you go. Suggestions welcome at the registration desk.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tip: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, alignItems: 'flex-start' },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
});
