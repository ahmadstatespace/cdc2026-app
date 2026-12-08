import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

type SymbolName = SymbolViewProps['name'];

/** One vocabulary of icons: SF Symbols on iOS, Material Symbols on Android and web. */
const ICONS = {
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  pin: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  star: { ios: 'star', android: 'star', web: 'star' },
  starFill: { ios: 'star.fill', android: 'star', web: 'star' },
  person: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  people: { ios: 'person.2', android: 'group', web: 'group' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  wifi: { ios: 'wifi', android: 'wifi', web: 'wifi' },
  food: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  coffee: { ios: 'cup.and.saucer', android: 'local_cafe', web: 'local_cafe' },
  drink: { ios: 'wineglass', android: 'local_bar', web: 'local_bar' },
  treat: { ios: 'birthday.cake', android: 'icecream', web: 'icecream' },
  cart: { ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' },
  building: { ios: 'building.2', android: 'apartment', web: 'apartment' },
  map: { ios: 'map', android: 'map', web: 'map' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  megaphone: { ios: 'megaphone', android: 'campaign', web: 'campaign' },
  party: { ios: 'party.popper', android: 'celebration', web: 'celebration' },
  plane: { ios: 'airplane', android: 'flight', web: 'flight' },
  sun: { ios: 'sun.max', android: 'sunny', web: 'sunny' },
  heart: { ios: 'heart', android: 'favorite', web: 'favorite' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  external: { ios: 'arrow.up.right', android: 'north_east', web: 'north_east' },
  tag: { ios: 'tag', android: 'sell', web: 'sell' },
  doc: { ios: 'doc.text', android: 'description', web: 'description' },
  mic: { ios: 'mic', android: 'mic', web: 'mic' },
  trophy: { ios: 'trophy', android: 'trophy', web: 'trophy' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  speaker: { ios: 'speaker.wave.2', android: 'volume_up', web: 'volume_up' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' },
  copy: { ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' },
  phone: { ios: 'phone', android: 'call', web: 'call' },
  walk: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  car: { ios: 'car', android: 'directions_car', web: 'directions_car' },
  school: { ios: 'graduationcap', android: 'school', web: 'school' },
  globe: { ios: 'globe', android: 'public', web: 'public' },
  wave: { ios: 'hand.wave', android: 'waving_hand', web: 'waving_hand' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  filter: { ios: 'line.3.horizontal.decrease', android: 'filter_list', web: 'filter_list' },
  abc: { ios: 'textformat.abc', android: 'sort_by_alpha', web: 'sort_by_alpha' },
  beach: { ios: 'beach.umbrella', android: 'beach_access', web: 'beach_access' },
  waves: { ios: 'water.waves', android: 'waves', web: 'waves' },
  badge: { ios: 'person.text.rectangle', android: 'badge', web: 'badge' },
  chat: { ios: 'bubble.left.and.bubble.right', android: 'forum', web: 'forum' },
  sponsor: { ios: 'hands.sparkles', android: 'volunteer_activism', web: 'volunteer_activism' },
  bulb: { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  door: { ios: 'door.left.hand.open', android: 'meeting_room', web: 'meeting_room' },
  play: { ios: 'play.circle', android: 'play_circle', web: 'play_circle' },
  key: { ios: 'key', android: 'key', web: 'key' },
  leaf: { ios: 'leaf', android: 'eco', web: 'eco' },
  time: { ios: 'timer', android: 'timer', web: 'timer' },
  list: { ios: 'list.bullet', android: 'list', web: 'list' },
  pencil: { ios: 'square.and.pencil', android: 'edit_note', web: 'edit_note' },
  grid: { ios: 'square.grid.3x3', android: 'grid_view', web: 'grid_view' },
  zoomIn: { ios: 'plus.magnifyingglass', android: 'zoom_in', web: 'zoom_in' },
  zoomOut: { ios: 'minus.magnifyingglass', android: 'zoom_out', web: 'zoom_out' },
} as const satisfies Record<string, Exclude<SymbolName, string>>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 20,
  color,
  weight,
  style,
}: {
  name: IconName;
  size?: number;
  color: string;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
    />
  );
}
