import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Button, Card, Group, haptic, ListRow, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Palette, Radius, Spacing } from '@/constants/theme';
import { openMaps, openWeb } from '@/data/links';
import { useData } from '@/data/store';
import { roomBuilding } from '@/data/venue';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

export default function VenueScreen() {
  const theme = useTheme();
  const router = useRouter();
  const now = useNow();
  const { info, idx } = useData();
  const [copied, setCopied] = useState(false);
  const { venue, wifi } = info;

  const groups = useMemo(() => {
    const map = new Map<string, { name: string; nowTitle: string | null; count: number }[]>();
    for (const r of idx.rooms) {
      const building = roomBuilding(venue.rooms, r.name)?.building ?? 'Meeting rooms';
      const current = r.sessions.find((s) => {
        const t = idx.sessionEpoch(s);
        return t && now >= t.start && now < t.end;
      });
      const list = map.get(building) ?? [];
      list.push({ name: r.name, nowTitle: current?.title ?? null, count: r.sessions.length });
      map.set(building, list);
    }
    return [...map.entries()];
  }, [idx, venue.rooms, now]);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Venue' }} />

      {venue.image && (
        <Image source={venue.image} style={styles.photo} contentFit="cover" transition={250} />
      )}
      <View style={{ gap: 4 }}>
        <AppText variant="title">{venue.name}</AppText>
        <AppText variant="callout" color="textSecondary" selectable>
          {venue.address}
        </AppText>
      </View>
      <AppText variant="body" color="textSecondary">
        {venue.blurb}
      </AppText>
      <View style={styles.actions}>
        <Button label="Directions" icon="map" variant="filled" onPress={() => openMaps(venue.name, venue.lat, venue.lng)} style={{ flex: 1 }} />
        <Button label="Call" icon="phone" onPress={() => Linking.openURL(`tel:${venue.phone.replace(/\s/g, '')}`)} style={{ flex: 1 }} />
      </View>
      {venue.mapUrl ? <Button label="Official hotel map" icon="map" onPress={() => openWeb(venue.mapUrl!)} /> : null}

      <Card style={styles.wifi}>
        <View style={[styles.wifiIcon, { backgroundColor: `${Palette.reef}1C` }]}>
          <Icon name="wifi" size={22} color={Palette.reef} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="overline" color="textSecondary">
            Conference Wi-Fi
          </AppText>
          {wifi.network ? (
            <>
              <AppText variant="subheading" selectable>
                {wifi.network}
              </AppText>
              {wifi.password && (
                <AppText variant="callout" color="textSecondary" selectable style={{ fontFamily: 'Menlo' }}>
                  {wifi.password}
                </AppText>
              )}
            </>
          ) : (
            <AppText variant="callout" color="textSecondary">
              {wifi.note}
            </AppText>
          )}
        </View>
        {wifi.password && (
          <Button
            label={copied ? 'Copied' : 'Copy'}
            icon={copied ? 'check' : 'copy'}
            onPress={async () => {
              await Clipboard.setStringAsync(wifi.password!);
              haptic.success();
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          />
        )}
      </Card>

      {groups.map(([building, rooms]) => (
        <View key={building} style={{ gap: Spacing.two }}>
          <SectionHeader overline={`${rooms.length} rooms`} title={building} />
          <Group>
            {rooms.map((r, i) => (
              <ListRow
                key={r.name}
                icon="door"
                iconColor={r.nowTitle ? theme.live : theme.tint}
                title={r.name}
                subtitle={r.nowTitle ? `Now: ${r.nowTitle}` : `${r.count} session${r.count === 1 ? '' : 's'}`}
                onPress={() => router.push({ pathname: '/room/[name]', params: { name: r.name } })}
                last={i === rooms.length - 1}
              />
            ))}
          </Group>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { height: 200, borderRadius: Radius.xl, marginTop: Spacing.two },
  actions: { flexDirection: 'row', gap: 8 },
  wifi: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wifiIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
