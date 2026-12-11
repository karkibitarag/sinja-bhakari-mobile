import { Tabs } from 'expo-router/js-tabs';

import { useTokens } from '@/components/ui/kit';

export const unstable_settings = { initialRouteName: 'staff-orders' };

export default function StaffTabs() {
  const t = useTokens();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarIcon: () => null,
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.textSecondary,
        tabBarStyle: { backgroundColor: t.backgroundElement, borderTopColor: t.border, height: 64, paddingTop: 12, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 12 },
      }}>
      <Tabs.Screen name="staff-orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="stock" options={{ title: 'Stock' }} />
      <Tabs.Screen name="deliveries" options={{ title: 'Deliveries' }} />
    </Tabs>
  );
}
