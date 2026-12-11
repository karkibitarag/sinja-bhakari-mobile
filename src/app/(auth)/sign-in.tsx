import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Field, Screen, Segmented, Txt, useTokens } from '@/components/ui/kit';
import { STORE_NAME } from '@/constants/store';
import { useLanguage } from '@/lib/language';
import { isNepaliMobile } from '@/lib/validate';

export default function SignInScreen() {
  const router = useRouter();
  const t = useTokens();
  const [phone, setPhone] = useState('');
  const { t: tr } = useLanguage();
  const valid = isNepaliMobile(phone);

  return (
    <Screen scroll bg={t.backgroundElement}>
      <View style={styles.logoRow}>
        <View style={[styles.logoMark, { backgroundColor: t.primary }]}>
          <Text style={[styles.logoLetter, { color: t.onPrimary }]}>K</Text>
        </View>
        <Txt variant="h2">{STORE_NAME}</Txt>
      </View>

      <Txt variant="h1" style={styles.top}>
        {tr('signin.title')}
      </Txt>

      <Segmented<'customer' | 'staff'>
        value="customer"
        options={[
          { label: tr('signin.customer'), value: 'customer' },
          { label: tr('signin.staff'), value: 'staff' },
        ]}
        onChange={(next) => {
          if (next === 'staff') router.push('/staff-sign-in');
        }}
      />

      <Field
        label={tr('signin.mobile')}
        prefix="+977"
        placeholder="98XXXXXXXX"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
        maxLength={10}
        hint={phone.length > 0 && !valid ? 'Enter 10 digits, starting with 96, 97 or 98' : undefined}
      />

      <Button
        label={tr('signin.send')}
        disabled={!valid}
        onPress={() => router.push({ pathname: '/verify', params: { phone } })}
      />

      <Pressable onPress={() => router.push('/create-account')} style={styles.linkRow}>
        <Txt variant="small" tone="muted">
          {tr('signin.newHere')}{' '}
        </Txt>
        <Txt variant="label" tone="primary">
          {tr('signin.createAccount')}
        </Txt>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 40 },
  logoMark: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { fontFamily: 'Inter_600SemiBold', fontSize: 20, lineHeight: 28 },
  top: { marginTop: 36 },
  linkRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 8 },
});
