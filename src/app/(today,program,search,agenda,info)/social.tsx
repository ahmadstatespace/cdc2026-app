import { Stack, useLocalSearchParams } from 'expo-router';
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
  const params = useLocalSearchParams<{ show?: string }>();
  const [show, setShow] = useState<'social' | 'special' | 'all'>(params.show === 'special' ? 'special' : 'social');

  const events = info.events.filter((e) =>
    show === 'all' ? true : show === 'special' ? e.kind === 'special' : e.kind !== 'break' && e.kind !== 'special',
  );
  const days = [...new Set(events.map((e) => e.day))].sort();

  return (
    <Screen>
      <Stack.Screen options={{ title: show === 'special' ? 'Special sessions' : 'Social program' }} />
      <View style={{ gap: 4, marginTop: Spacing.two }}>
        <AppText variant="title">{show === 'special' ? 'Special sessions' : 'Social program'}</AppText>
        <AppText variant="callout" color="textSecondary">
          {show === 'special'
            ? 'Sponsor sessions, NSF sessions and panels. Tap one for details. All times Honolulu time.'
            : 'Receptions, outreach and the conference banquet. All times Honolulu time.'}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Pill label="Social" icon="party" selected={show === 'social'} onPress={() => setShow('social')} />
        <Pill label="Special sessions" icon="mic" selected={show === 'special'} onPress={() => setShow('special')} />
        <Pill label="Everything" icon="coffee" selected={show === 'all'} onPress={() => setShow('all')} />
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
