import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { TabGroupContext, type TabGroup } from '@/components/tab-context';
import { useTheme } from '@/hooks/use-theme';

const TITLES: Record<TabGroup, string> = {
  '(today)': 'Today',
  '(program)': 'Program',
  '(search)': 'Search',
  '(agenda)': 'My CDC',
  '(info)': 'Info & Maps',
};

/**
 * Every tab gets its own stack rooted at `index`, and detail screens (session,
 * paper, author, …) are shared so navigation stays inside the tab you are in.
 */
export default function SharedStack({ segment }: { segment: string }) {
  const theme = useTheme();
  const group = (segment in TITLES ? segment : '(today)') as TabGroup;
  return (
    <TabGroupContext value={group}>
      <Stack
        screenOptions={{
          headerBackButtonDisplayMode: 'minimal',
          headerTintColor: theme.tint,
          headerTitleStyle: { color: theme.text },
          headerShadowVisible: false,
          headerTransparent: Platform.OS === 'ios',
          headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: theme.background },
          contentStyle: { backgroundColor: theme.background },
        }}>
        {/* Only Search uses the native header (for the system search bar). */}
        <Stack.Screen name="index" options={{ headerShown: group === '(search)', title: TITLES[group] }} />
      </Stack>
    </TabGroupContext>
  );
}
