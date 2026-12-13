import { Tabs } from 'expo-router/js-tabs';

import { PillTabBar, tabIcon } from '@/components/tab-bar';
import { useLanguage } from '@/lib/language';

export const unstable_settings = { initialRouteName: 'dashboard' };

export default function AdminTabs() {
  const { t: tr } = useLanguage();

  return (
    <Tabs tabBar={(props) => <PillTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="dashboard" options={{ title: tr('Dashboard'), tabBarIcon: tabIcon('dashboard') }} />
      <Tabs.Screen name="all-orders" options={{ title: tr('Orders'), tabBarIcon: tabIcon('orders') }} />
      <Tabs.Screen name="products" options={{ title: tr('Products'), tabBarIcon: tabIcon('stock') }} />
      <Tabs.Screen name="more" options={{ title: tr('More'), tabBarIcon: tabIcon('more') }} />
    </Tabs>
  );
}
