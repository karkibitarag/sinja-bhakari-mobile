// Floating pill tab bar shared by the customer, staff and admin areas.
// The open tab shows its icon and name on green; the others show a round icon.
import { Pressable, StyleSheet, View, type ColorValue } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { Icon, type IconName } from '@/components/ui/icon';
import { Txt, useTokens } from '@/components/ui/kit';

export function PillTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const t = useTokens();

  return (
    <View style={[styles.wrap, { backgroundColor: t.background, paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View accessibilityRole="tablist" style={[styles.bar, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = index === state.index;
          const color = focused ? t.onPrimary : t.text;
          const title = options.title ?? route.name;
          const badge = options.tabBarBadge;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={badge ? `${title}, ${badge}` : title}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={({ pressed }) => [
                styles.item,
                focused ? styles.active : styles.round,
                { backgroundColor: focused ? t.primary : t.backgroundSelected, opacity: pressed ? 0.8 : 1 },
              ]}>
              {options.tabBarIcon?.({ focused, color, size: 22 })}
              {focused ? (
                <Txt variant="label" numberOfLines={1} style={[styles.label, { color }]}>
                  {title}
                </Txt>
              ) : null}
              {badge && !focused ? (
                <View style={[styles.badge, { backgroundColor: t.primary }]}>
                  <Txt variant="caption" tone="onPrimary" style={styles.badgeText}>
                    {badge}
                  </Txt>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function tabIcon(name: IconName) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={22} color={color} />;
  };
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 12, paddingTop: 8 },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    padding: 6,
    borderWidth: 1,
    borderRadius: 29,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  item: { height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  active: { flexGrow: 1, flexShrink: 1, paddingHorizontal: 10 },
  round: { width: 44 },
  label: { flexShrink: 1 },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center' },
  badgeText: { fontSize: 11, lineHeight: 18 },
});
