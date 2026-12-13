import { Tabs } from 'expo-router/js-tabs';

import { PillTabBar, tabIcon } from '@/components/tab-bar';
import { useLanguage } from '@/lib/language';

export const unstable_settings = { anchor: 'staff-orders' };

// The staff tabs: orders to pack, stock, the rider's deliveries, and settings.
export default function StaffTabs() {
  const { t: tr } = useLanguage();

  return (
    <Tabs backBehavior="initialRoute" tabBar={(props) => <PillTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="staff-orders" options={{ title: tr('Orders'), tabBarIcon: tabIcon('orders') }} />
      <Tabs.Screen name="stock" options={{ title: tr('Stock'), tabBarIcon: tabIcon('stock') }} />
      <Tabs.Screen name="deliveries" options={{ title: tr('Deliveries'), tabBarIcon: tabIcon('delivery') }} />
      <Tabs.Screen name="settings" options={{ title: tr('Settings'), tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
