import { Tabs } from 'expo-router/js-tabs';
import { Pressable, Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/lib/session';

function SignOutButton() {
  const theme = useTheme();
  const { signOut } = useSession();
  return (
    <Pressable onPress={signOut} style={{ marginRight: 16 }}>
      <Text style={{ color: theme.danger, fontSize: 15, fontWeight: '600' }}>Sign out</Text>
    </Pressable>
  );
}

export default function StaffLayout() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.backgroundElement },
        headerTitleStyle: { color: theme.text },
        headerRight: () => <SignOutButton />,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.backgroundElement, borderTopColor: theme.border },
      }}>
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="stock" options={{ title: 'Stock' }} />
      <Tabs.Screen name="deliveries" options={{ title: 'Deliveries' }} />
    </Tabs>
  );
}
