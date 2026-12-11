import { Tabs } from 'expo-router/js-tabs';

import { useTokens } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';

export default function CustomerTabs() {
  const t = useTokens();
  const { count } = useCart();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.textSecondary,
        tabBarStyle: { backgroundColor: t.backgroundElement, borderTopColor: t.border, height: 72, paddingBottom: 12 },
        tabBarLabelStyle: { fontSize: 12 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="categories" options={{ title: 'Categories' }} />
      <Tabs.Screen
        name="cart"
        options={{ title: 'Cart', tabBarBadge: count > 0 ? count : undefined }}
      />
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
    </Tabs>
  );
}
