import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { EventRow } from '@/components/program-items';
import { Card, Pill, Screen, SectionHeader } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { openWeb } from '@/data/links';
import { useData } from '@/data/store';
import { formatDate } from '@/data/time';
import { useNow } from '@/hooks/use-now';

export default function SocialScreen() {
  const now = useNow();
  const { info } = useData();
  const [showBreaks, setShowBreaks] = useState(false);

  const events = info.events.filter((e) => showBreaks || e.kind !== 'break');
  const days = [...new Set(events.map((e) => e.day))].sort();

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Social program' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">Social program</AppText>
        <AppText variant="callout" color="textSecondary">
          Receptions, outreach and the conference banquet. All times Honolulu time.
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pill label="Highlights" selected={!showBreaks} onPress={() => setShowBreaks(false)} />
        <Pill label="Include coffee breaks" icon="coffee" selected={showBreaks} onPress={() => setShowBreaks(true)} />
      </View>
      {days.map((d) => (
        <View key={d} style={{ gap: Spacing.two }}>
          <SectionHeader title={formatDate(d, { weekday: true })} />
          <Card style={{ paddingVertical: 4 }}>
            {events
              .filter((e) => e.day === d)
              .map((e) =>
                e.url ? (
                  <Pressable key={e.id} onPress={() => openWeb(e.url!)}>
                    <EventRow event={e} now={now} />
                  </Pressable>
                ) : (
                  <EventRow key={e.id} event={e} now={now} />
                ),
              )}
          </Card>
        </View>
      ))}
    </Screen>
  );
}
