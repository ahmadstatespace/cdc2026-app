import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform, Share } from 'react-native';

import type { Indexes } from './indexes';
import type { Program, Session } from './types';

/** Deep link into the official PaperPlaza program for a session or paper anchor. */
export function paperPlazaUrl(program: Program, idx: Indexes, session: Session, anchor?: string): string {
  const dayNumber = idx.days.findIndex((d) => d.id === session.day) + 1;
  return `${program.meta.source}CDC26_ContentListWeb_${dayNumber}.html#${anchor ?? session.id}`;
}

export function openWeb(url: string) {
  if (Platform.OS === 'web') {
    window.open(url, '_blank');
    return;
  }
  WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET }).catch(() =>
    Linking.openURL(url),
  );
}

export function openMaps(name: string, lat: number, lng: number) {
  const q = encodeURIComponent(name);
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?q=${q}&ll=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${q}%20${lat},${lng}`;
  Linking.openURL(url).catch(() => {});
}

export function shareText(message: string, url?: string) {
  Share.share(Platform.OS === 'ios' && url ? { message, url } : { message: url ? `${message}\n${url}` : message }).catch(
    () => {},
  );
}
