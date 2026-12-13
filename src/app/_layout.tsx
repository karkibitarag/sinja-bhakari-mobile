// The frame around the whole app: fonts, shared data, and which area each person may open.
import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import {
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_600SemiBold,
} from '@expo-google-fonts/noto-sans-devanagari';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { NoticeToast } from '@/components/notices';
import { StoreNotice } from '@/components/store-notice';
import { Button, Screen, Txt } from '@/components/ui/kit';
import { AppearanceProvider, useAppearance } from '@/lib/appearance';
import { CartProvider } from '@/lib/cart';
import { LanguageProvider } from '@/lib/language';
import { OperationsProvider } from '@/lib/operations';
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

  // Order matters: each provider can use the ones outside it. For example, the store loads
  // different data for each role, so it sits inside the session.
  return (
    <AppearanceProvider>
      <LanguageProvider>
        <AppTheme>
          <SessionProvider>
            <ProfileProvider>
              <OperationsProvider>
                <CartProvider>
                  <AnimatedSplashOverlay />
                  <RootStack />
                  <NoticeToast />
                  <StoreNotice />
                </CartProvider>
              </OperationsProvider>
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
  return (
    <ThemeProvider value={mode === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeProvider>
  );
}

// Each area opens only for its own role (see src/lib/session.tsx for how a role is given):
//   signed out  (auth)      sign-in screens
//   guest       (customer)  the shop, plus the sign-in screens for checkout
//   customer    (customer)  the shop, own orders, account
//   staff       (staff)     packing, stock, deliveries
//   admin       (admin)     dashboard, orders, payments, bills, products, reports
// Opening a screen of another area, for example from a link, goes to +not-found, which sends people to their own start.
function RootStack() {
  const { role, ready, offline, reloadAccount, signOut } = useSession();

  // The saved sign-in is still being read. Showing the sign-in screen now would make it flash.
  if (!ready) return null;

  if (offline) {
    return (
      <Screen>
        <Txt variant="h1">We could not open your account</Txt>
        <Txt variant="small" tone="muted">
          No connection. Check your internet and try again.
        </Txt>
        <Button label="Try again" onPress={() => void reloadAccount()} />
        <Button label="Sign out" variant="ghost" onPress={signOut} />
      </Screen>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={role === 'customer' || role === 'guest'}>
        <Stack.Screen name="(customer)" />
      </Stack.Protected>
      <Stack.Protected guard={role === null || role === 'guest'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'staff'}>
        <Stack.Screen name="(staff)" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'admin'}>
        <Stack.Screen name="(admin)" />
      </Stack.Protected>
    </Stack>
  );
}
