import type { Href } from 'expo-router';
import { createContext, use } from 'react';

export type TabGroup = '(today)' | '(program)' | '(search)' | '(agenda)' | '(info)';

/** Which tab's stack a screen is rendered in (set by the shared tab layout). */
export const TabGroupContext = createContext<TabGroup>('(today)');

export function useTabGroup(): TabGroup {
  return use(TabGroupContext);
}

/** Switch tabs from code: each tab's root is its group's index route. */
export const TAB_HREF = {
  today: '/(today)' as Href,
  program: '/(program)' as Href,
  search: '/(search)' as Href,
  agenda: '/(agenda)' as Href,
  info: '/(info)' as Href,
};
