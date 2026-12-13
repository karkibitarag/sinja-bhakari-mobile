import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GmailField, MethodSwitch, PhoneField, type SignInMethod } from '@/components/sign-in-method';
import { Button, Sheet, Txt } from '@/components/ui/kit';
import { STORE_NAME } from '@/constants/store';
import { Colors } from '@/constants/theme';
import { useSession } from '@/lib/session';
import { isGmail, isNepaliMobile } from '@/lib/validate';

// The header keeps the same deep green in light and dark.
const HEADER = Colors.light.primary;

// The first screen when the app opens: sign in with a Nepali mobile number or Gmail, or look around first.
export default function SignInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { signInAs } = useSession();
  const { next = '' } = useLocalSearchParams<{ next?: string }>();
  const [method, setMethod] = useState<SignInMethod>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const valid = method === 'phone' ? isNepaliMobile(phone) : isGmail(email);

  return (
    <View style={[styles.fill, { backgroundColor: HEADER }]}>
      {/* White status bar icons over the green header, only while this screen is showing. */}
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        bounces={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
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
          <Button
            label="signin.send"
            disabled={!valid}
            onPress={() =>
              router.push({
                pathname: '/verify',
                params: method === 'phone' ? { phone, next } : { email: email.trim().toLowerCase(), next },
              })
            }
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
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => {
                signInAs('guest');
                router.replace('/');
              }}>
              <Txt variant="label" tone="primary">
                Browse the shop first
              </Txt>
            </Pressable>
            <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.push('/staff-sign-in')}>
              <Txt variant="label" tone="muted">
                Staff sign in
              </Txt>
            </Pressable>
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
  headline: { textAlign: 'center', maxWidth: 300 },
  photos: { height: 148, width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  photo: { position: 'absolute', width: 124, height: 124, borderRadius: 24 },
  left: { transform: [{ translateX: -108 }, { translateY: 12 }, { rotate: '-10deg' }] },
  right: { transform: [{ translateX: 108 }, { translateY: 12 }, { rotate: '10deg' }] },
  middle: { width: 148, height: 148, borderRadius: 28, borderWidth: 4 },
  sheet: { flexGrow: 1 },
  linkRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 4 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, marginTop: 'auto', paddingTop: 16 },
});
