import {
  Fraunces_400Regular,
  Fraunces_500Medium,
  Fraunces_500Medium_Italic,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
  useFonts,
} from '@expo-google-fonts/fraunces';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { LogBox, Platform, useColorScheme } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { OpeningSound } from '@/components/opening-sound';
import { ReminderSync } from '@/components/reminder-sync';
import { SplashOverlay } from '@/components/splash-overlay';
import { Colors } from '@/constants/theme';
import { PrefsProvider } from '@/data/prefs';
import { DataProvider } from '@/data/store';

SplashScreen.preventAutoHideAsync();

// The browser preview renders nested Pressables as nested <button>s; harmless and native-irrelevant.
if (Platform.OS === 'web') LogBox.ignoreLogs([/cannot be a descendant of/, /cannot contain a nested/]);

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_400Regular,
    Fraunces_500Medium,
    Fraunces_500Medium_Italic,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme];
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.tint,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <PrefsProvider>
        <DataProvider>
          <ReminderSync />
          <OpeningSound />
          <AppTabs />
          <SplashOverlay />
        </DataProvider>
      </PrefsProvider>
    </ThemeProvider>
  );
}
