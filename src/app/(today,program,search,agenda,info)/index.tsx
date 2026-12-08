import { useTabGroup } from '@/components/tab-context';
import AgendaScreen from '@/screens/agenda';
import InfoScreen from '@/screens/info';
import ProgramScreen from '@/screens/program';
import SearchScreen from '@/screens/search';
import TodayScreen from '@/screens/today';

/** Root screen of every tab; the tab's group decides which page it is. */
export default function TabRoot() {
  switch (useTabGroup()) {
    case '(program)':
      return <ProgramScreen />;
    case '(search)':
      return <SearchScreen />;
    case '(agenda)':
      return <AgendaScreen />;
    case '(info)':
      return <InfoScreen />;
    default:
      return <TodayScreen />;
  }
}
