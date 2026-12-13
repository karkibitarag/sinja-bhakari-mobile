import { Stack } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

// Admin area: five tabs (Dashboard, Orders, Payments, Products, More) and the screens opened from them.
// Only the admin role can open it (see src/app/_layout.tsx), and only an admin's account gets this data.
export default function AdminLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
