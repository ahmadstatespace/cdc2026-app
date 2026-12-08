import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EventRow, SessionCard } from '@/components/program-items';
import { Icon } from '@/components/ui/icon';
import { Button, Card, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { openMaps, openWeb } from '@/data/links';
import { sortSessions } from '@/data/sort';
import { useData } from '@/data/store';
import { roomBuilding } from '@/data/venue';
import { formatDate, hstToEpoch } from '@/data/time';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

export default function RoomScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const theme = useTheme();
  const now = useNow();
  const { idx, info } = useData();
  const room = idx.rooms.find((r) => r.name === name);
  const sessions = sortSessions(idx, room?.sessions.map((s) => s.id) ?? []);
  const where = roomBuilding(info.venue.rooms, name);
  const events = info.events.filter((e) => e.location.toLowerCase().includes(name.toLowerCase()));

  const current = sessions.find((s) => {
    const t = idx.sessionEpoch(s);
    return t && now >= t.start && now < t.end;
  });
  const upcoming = sessions.filter((s) => (idx.sessionEpoch(s)?.end ?? 0) > now);

  const byDay = new Map<string, typeof sessions>();
  for (const s of upcoming) byDay.set(s.day, [...(byDay.get(s.day) ?? []), s]);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Room' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="overline" tint={theme.tint}>
          {info.venue.name}
        </AppText>
        <AppText variant="title">{name}</AppText>
        {where && (
          <View style={styles.where}>
            <Icon name="building" size={14} color={theme.textSecondary} />
            <AppText variant="callout" color="textSecondary">
              {where.building}
              {where.floor ? ` · ${where.floor}` : ''}
            </AppText>
          </View>
        )}
        {where?.note && (
          <AppText variant="caption" color="textTertiary">
            {where.note}
          </AppText>
        )}
      </View>

      <View style={styles.actions}>
        {info.venue.mapUrl ? (
          <Button label="Hotel map" icon="map" onPress={() => openWeb(info.venue.mapUrl!)} style={{ flex: 1 }} />
        ) : null}
        <Button
          label="Directions to hotel"
          icon="walk"
          onPress={() => openMaps(info.venue.name, info.venue.lat, info.venue.lng)}
          style={{ flex: 1 }}
        />
      </View>

      {current && (
        <>
          <SectionHeader overline="In this room" title="Right now" />
          <SessionCard session={current} now={now} showTime />
        </>
      )}

      {[...byDay.entries()].map(([dayId, list]) => {
        const day = idx.dayById.get(dayId as never)!;
        return (
          <View key={dayId} style={{ gap: 10 }}>
            <SectionHeader overline={`${list.length} session${list.length === 1 ? '' : 's'}`} title={formatDate(day.date, { weekday: true })} />
            {list.map((s) => (
              <SessionCard key={s.id} session={s} now={now} showTime compact />
            ))}
          </View>
        );
      })}

      {events.filter((e) => hstToEpoch(e.day, e.end) > now).length > 0 && (
        <>
          <SectionHeader overline="Also here" title="Events" />
          <Card style={{ paddingVertical: 4 }}>
            {events
              .filter((e) => hstToEpoch(e.day, e.end) > now)
              .map((e) => (
                <EventRow key={e.id} event={e} now={now} showDate />
              ))}
          </Card>
        </>
      )}

      {upcoming.length === 0 && events.length === 0 && (
        <Card>
          <AppText variant="callout" color="textSecondary">
            Nothing else is scheduled in this room.
          </AppText>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  where: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8 },
});
