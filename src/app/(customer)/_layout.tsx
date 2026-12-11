import { Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: '(tabs)' };

// Customer shop: the five tabs, plus the screens pushed on top of them (product, checkout, payment, orders).
export default function CustomerLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
