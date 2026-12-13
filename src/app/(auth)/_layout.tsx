import { Stack } from 'expo-router';

export const unstable_settings = { anchor: 'sign-in' };

// The sign-in screens. They open when nobody is signed in, or when a guest has to sign in to check out.
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
