import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LanguageSwitch } from '@/components/language-switch';
import { GmailField, MethodSwitch, PhoneField, type SignInMethod } from '@/components/sign-in-method';
import { Banner, Button, Field, Sheet, Txt } from '@/components/ui/kit';
import { STORE_NAME } from '@/constants/store';
import { Colors } from '@/constants/theme';
import { useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isGmail, isNepaliMobile } from '@/lib/validate';

// The header keeps the same deep green in light and dark.
const HEADER = Colors.light.primary;

// The first screen when the app opens. Top to bottom:
//   1. English or Nepali
//   2. customer sign-in, with a code sent to a Nepali mobile number or Gmail -> the shop
//   3. create an account, or look around first
//   4. staff and admins each go to their own sign-in
export default function SignInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { sendCode, signInCustomer, browseAsGuest } = useSession();
  const { next = '', changed } = useLocalSearchParams<{ next?: string; changed?: string }>();
  const [method, setMethod] = useState<SignInMethod>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'password' | 'code' | null>(null);
  const [error, setError] = useState('');
  const valid = method === 'phone' ? isNepaliMobile(phone) : isGmail(email);

  const to = method === 'phone' ? { phone } : { email: email.trim().toLowerCase() };

  const signIn = async () => {
    setBusy('password');
    setError('');
    try {
      await signInCustomer(to, password);
      router.replace((next || '/') as Href); // back to checkout, when that is where the guest came from
    } catch (problem) {
      setError(toStoreError(problem).text);
      setBusy(null);
    }
  };

  const send = async () => {
    setBusy('code');
    setError('');
    try {
      await sendCode(to);
      router.push({ pathname: '/verify', params: { ...to, next } });
    } catch (problem) {
      setError(toStoreError(problem).text);
    }
    setBusy(null);
  };

  return (
    <View style={[styles.fill, { backgroundColor: HEADER }]}>
      {/* White status bar icons over the green header, only while this screen is showing. */}
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        bounces={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          <View style={styles.language}>
            <LanguageSwitch />
          </View>
          <Txt variant="label" tone="onPrimary">
            {STORE_NAME}
          </Txt>
          <Txt variant="h1" tone="onPrimary" accessibilityRole="header" style={styles.headline}>
            Fresh groceries, delivered in Kohalpur
          </Txt>
          <View style={styles.photos}>
            <Image source={require('@/assets/images/bread.jpg')} style={[styles.photo, styles.left]} />
            <Image source={require('@/assets/images/rice.jpg')} style={[styles.photo, styles.right]} />
            <Image
              source={require('@/assets/images/apple.jpg')}
              style={[styles.photo, styles.middle, { borderColor: HEADER }]}
            />
          </View>
        </View>

        <Sheet style={styles.sheet}>
          <Txt variant="h2" accessibilityRole="header">
            signin.title
          </Txt>
          <MethodSwitch value={method} onChange={setMethod} />
          {method === 'phone' ? (
            <PhoneField value={phone} onChange={setPhone} />
          ) : (
            <GmailField value={email} onChange={setEmail} />
          )}
          <Field
            label="Password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
          />
          <Pressable
            accessibilityRole="link"
            hitSlop={10}
            onPress={() => {
              setPassword('');
              setError('');
              router.push({ pathname: '/forgot-password', params: { method, next } });
            }}
            style={styles.forgot}>
            <Txt variant="label" tone="primary">
              Forgot password?
            </Txt>
          </Pressable>
          {changed ? <Banner>Your password was changed. Sign in with the new one.</Banner> : null}
          {error ? (
            <Txt variant="small" tone="danger" accessibilityRole="alert">
              {error}
            </Txt>
          ) : null}
          <Button
            label="Sign in"
            disabled={!valid || password === '' || busy === 'code'}
            loading={busy === 'password'}
            onPress={() => void signIn()}
          />
          <Button
            label="Sign in with a code"
            variant="secondary"
            disabled={!valid || busy === 'password'}
            loading={busy === 'code'}
            onPress={() => void send()}
          />

          <Pressable
            accessibilityRole="link"
            hitSlop={10}
            onPress={() => router.push({ pathname: '/create-account', params: { next, method } })}
            style={styles.linkRow}>
            <Txt variant="small" tone="muted">
              signin.newHere
            </Txt>
            <Txt variant="label" tone="primary">
              signin.createAccount
            </Txt>
          </Pressable>

          <View style={styles.footer}>
            <Button
              label="Browse the shop first"
              variant="ghost"
              onPress={() => {
                browseAsGuest();
                router.replace('/');
              }}
            />
            <View style={styles.work}>
              <View style={styles.fill}>
                <Button label="Staff sign in" variant="secondary" onPress={() => router.push('/staff-sign-in')} />
              </View>
              <View style={styles.fill}>
                <Button label="Admin sign in" variant="secondary" onPress={() => router.push('/admin-sign-in')} />
              </View>
            </View>
          </View>
        </Sheet>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1 },
  hero: { alignItems: 'center', paddingHorizontal: 24, gap: 8, paddingBottom: 28, overflow: 'hidden' },
  language: { width: 200, marginBottom: 8 },
  headline: { textAlign: 'center', maxWidth: 300 },
  photos: { height: 148, width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  photo: { position: 'absolute', width: 124, height: 124, borderRadius: 24 },
  left: { transform: [{ translateX: -108 }, { translateY: 12 }, { rotate: '-10deg' }] },
  right: { transform: [{ translateX: 108 }, { translateY: 12 }, { rotate: '10deg' }] },
  middle: { width: 148, height: 148, borderRadius: 28, borderWidth: 4 },
  sheet: { flexGrow: 1 },
  forgot: { alignSelf: 'flex-end' },
  linkRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 4 },
  work: { flexDirection: 'row', gap: 8 },
  footer: { gap: 4, marginTop: 'auto', paddingTop: 8 },
});
