import { Tabs } from 'expo-router/js-tabs';

import { PillTabBar, tabIcon } from '@/components/tab-bar';
import { useCart } from '@/lib/cart';
import { useLanguage } from '@/lib/language';

// The customer's five tabs. The Cart tab shows how many items are in the cart.
export default function CustomerTabs() {
  const { count } = useCart();
  const { t: tr } = useLanguage();

  return (
    <Tabs tabBar={(props) => <PillTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: tr('tab.home'), tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="categories" options={{ title: tr('tab.categories'), tabBarIcon: tabIcon('categories') }} />
      <Tabs.Screen
        name="cart"
        options={{ title: tr('tab.cart'), tabBarIcon: tabIcon('cart'), tabBarBadge: count > 0 ? count : undefined }}
      />
      <Tabs.Screen name="orders" options={{ title: tr('tab.orders'), tabBarIcon: tabIcon('orders') }} />
      <Tabs.Screen name="account" options={{ title: tr('tab.account'), tabBarIcon: tabIcon('account') }} />
    </Tabs>
  );
}
