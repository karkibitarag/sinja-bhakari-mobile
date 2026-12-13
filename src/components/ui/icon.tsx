// One icon set for the whole app: SF Symbols on iOS, Material Symbols on Android and web.
import { View, type ColorValue } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

type PlatformNames = Exclude<SymbolViewProps['name'], string>;
type IosName = NonNullable<PlatformNames['ios']>;
type MaterialName = NonNullable<PlatformNames['android']>;

const icons = {
  home: ['house', 'home'],
  categories: ['square.grid.2x2', 'grid_view'],
  cart: ['cart', 'shopping_cart'],
  orders: ['list.clipboard', 'receipt_long'],
  account: ['person', 'person'],
  search: ['magnifyingglass', 'search'],
  back: ['chevron.left', 'arrow_back'],
  chevron: ['chevron.right', 'chevron_right'],
  expand: ['chevron.down', 'keyboard_arrow_down'],
  add: ['plus', 'add'],
  remove: ['minus', 'remove'],
  check: ['checkmark', 'check'],
  close: ['xmark', 'close'],
  stock: ['shippingbox', 'inventory_2'],
  delivery: ['bicycle', 'local_shipping'],
  settings: ['gearshape', 'settings'],
  dashboard: ['chart.bar', 'dashboard'],
  more: ['ellipsis', 'more_horiz'],
  photo: ['photo', 'image'],
  map: ['map', 'map'],
  info: ['info.circle', 'info'],
  warning: ['exclamationmark.triangle', 'warning'],
  reports: ['chart.line.uptrend.xyaxis', 'trending_up'],
  customers: ['person.2', 'group'],
  purchases: ['arrow.down.circle', 'move_to_inbox'],
  coupons: ['tag', 'sell'],
  bulk: ['bag', 'shopping_bag'],
  bell: ['bell', 'notifications'],
  phone: ['phone', 'call'],
  mail: ['envelope', 'mail'],
  trash: ['trash', 'delete'],
  pin: ['mappin.and.ellipse', 'location_on'],
  payment: ['banknote', 'payments'],
  all: ['square.grid.2x2', 'apps'],
  local: ['leaf', 'eco'],
  grocery: ['basket', 'shopping_basket'],
  produce: ['carrot', 'nutrition'],
  dairy: ['cup.and.saucer', 'egg'],
  bakery: ['birthday.cake', 'bakery_dining'],
  drinks: ['waterbottle', 'local_drink'],
  cleaning: ['bubbles.and.sparkles', 'cleaning_services'],
  care: ['comb', 'spa'],
  health: ['cross.case', 'medical_services'],
  electronics: ['iphone', 'smartphone'],
  fashion: ['tshirt', 'checkroom'],
  furniture: ['sofa', 'chair'],
  hardware: ['hammer', 'construction'],
  stationery: ['pencil', 'edit'],
  toys: ['soccerball', 'sports_soccer'],
} as const satisfies Record<string, readonly [IosName, MaterialName]>;

export type IconName = keyof typeof icons;

// Decorative: the button or row around the icon carries the spoken label.
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: ColorValue }) {
  const [ios, material] = icons[name];
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width: size, height: size }}>
      <SymbolView name={{ ios, android: material, web: material }} size={size} tintColor={color} />
    </View>
  );
}
