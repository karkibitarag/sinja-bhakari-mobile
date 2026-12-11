import { Tabs } from 'expo-router/js-tabs';

import { useTokens } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { useLanguage } from '@/lib/language';

export default function CustomerTabs() {
  const t = useTokens();
  const { count } = useCart();
  const { t: tr } = useLanguage();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarIcon: () => null,
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.textSecondary,
        tabBarStyle: { backgroundColor: t.backgroundElement, borderTopColor: t.border, height: 64, paddingTop: 12, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 12, fontFamily: 'Inter_400Regular' },
      }}>
      <Tabs.Screen name="index" options={{ title: tr('tab.home') }} />
      <Tabs.Screen name="categories" options={{ title: tr('tab.categories') }} />
      <Tabs.Screen
        name="cart"
        options={{ title: tr('tab.cart'), tabBarBadge: count > 0 ? count : undefined }}
      />
      <Tabs.Screen name="orders" options={{ title: tr('tab.orders') }} />
      <Tabs.Screen name="account" options={{ title: tr('tab.account') }} />
    </Tabs>
  );
}
