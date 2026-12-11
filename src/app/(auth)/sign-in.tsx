import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Field, Screen, Segmented, Txt, useTokens } from '@/components/ui/kit';
import { STORE_NAME } from '@/constants/store';

export default function SignInScreen() {
  const router = useRouter();
  const t = useTokens();
  const [phone, setPhone] = useState('');

  return (
    <Screen scroll>
      <View style={styles.logoRow}>
        <View style={[styles.logoMark, { backgroundColor: t.primary }]}>
          <Text style={[styles.logoLetter, { color: t.onPrimary }]}>K</Text>
        </View>
        <Txt variant="label">{STORE_NAME}</Txt>
      </View>

      <Txt variant="h1" style={styles.top}>
        Sign in
      </Txt>

      <Segmented<'customer' | 'staff'>
        value="customer"
        options={[
          { label: 'Customer', value: 'customer' },
          { label: 'Staff', value: 'staff' },
        ]}
        onChange={(next) => {
          if (next === 'staff') router.push('/staff-sign-in');
        }}
      />

      <Field
        label="Mobile number"
        prefix="+977"
        placeholder="98XXXXXXXX"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
        maxLength={10}
      />

      <Button
        label="Send code"
        disabled={phone.length < 10}
        onPress={() => router.push({ pathname: '/verify', params: { phone } })}
      />

      <Pressable onPress={() => router.push('/create-account')} style={styles.linkRow}>
        <Txt variant="small" tone="muted">
          New here?{' '}
        </Txt>
        <Txt variant="label" tone="primary">
          Create account
        </Txt>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24 },
  logoMark: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { fontSize: 20, fontWeight: '700' },
  top: { marginTop: 16 },
  linkRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 8 },
});
