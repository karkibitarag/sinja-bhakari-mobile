import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import {
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_600SemiBold,
} from '@expo-google-fonts/noto-sans-devanagari';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AppearanceProvider, useAppearance } from '@/lib/appearance';
import { CartProvider } from '@/lib/cart';
import { LanguageProvider } from '@/lib/language';
import { ProfileProvider } from '@/lib/profile';
import { SessionProvider, useSession } from '@/lib/session';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  // Keep the splash up until Inter is ready, so no screen renders in a fallback font.
  if (!fontsLoaded) return null;

  return (
    <AppearanceProvider>
      <LanguageProvider>
        <AppTheme>
          <SessionProvider>
            <ProfileProvider>
              <CartProvider>
                <AnimatedSplashOverlay />
                <RootStack />
              </CartProvider>
            </ProfileProvider>
          </SessionProvider>
        </AppTheme>
      </LanguageProvider>
    </AppearanceProvider>
  );
}

// Navigation colours follow the light or dark setting from the Account screen.
function AppTheme({ children }: { children: React.ReactNode }) {
  const { mode } = useAppearance();
  return <ThemeProvider value={mode === 'dark' ? DarkTheme : DefaultTheme}>{children}</ThemeProvider>;
}

// Each group is only reachable for the matching role.
// Signed out: sign-in screens. Customer: shop screens. Staff: packing and delivery screens.
function RootStack() {
  const { role } = useSession();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={role === null}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'customer'}>
        <Stack.Screen name="(customer)" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'staff'}>
        <Stack.Screen name="(staff)" />
      </Stack.Protected>
    </Stack>
  );
}
