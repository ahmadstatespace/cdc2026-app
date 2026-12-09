import { NativeTabs } from 'expo-router/native-tabs';
import { DynamicColorIOS, Platform } from 'react-native';

import { Colors } from '@/constants/theme';
import { usePrefs } from '@/data/prefs';
import { useTheme } from '@/hooks/use-theme';

// DynamicColorIOS throws on Android, so Android takes the tint from the current theme instead.
const iosTint = Platform.OS === 'ios' ? DynamicColorIOS({ light: Colors.light.tint, dark: Colors.dark.tint }) : undefined;

export default function AppTabs() {
  const theme = useTheme();
  const { starredSessions, starredPapers } = usePrefs();
  const starredCount = starredSessions.length + starredPapers.length;

  return (
    <NativeTabs tintColor={iosTint ?? theme.tint} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="(today)">
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.horizon', selected: 'sun.horizon.fill' }} md="wb_twilight" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(program)">
        <NativeTabs.Trigger.Label>Program</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar', selected: 'calendar' }} md="calendar_month" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(agenda)">
        <NativeTabs.Trigger.Label>My CDC</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'star', selected: 'star.fill' }} md="star" />
        {starredCount > 0 && <NativeTabs.Trigger.Badge>{String(starredCount)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(info)">
        <NativeTabs.Trigger.Label>Info & Maps</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'map', selected: 'map.fill' }} md="map" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(search)" role="search" disableAutomaticSearchActivation>
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
