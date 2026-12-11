import { Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: '(tabs)' };

// Staff side: packing orders, stock and deliveries. Shows the same header on every tab.
export default function StaffLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
