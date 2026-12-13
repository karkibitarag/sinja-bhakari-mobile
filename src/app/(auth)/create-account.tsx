import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { GmailField, MethodSwitch, PhoneField, type SignInMethod } from '@/components/sign-in-method';
import { AppBar, Button, Field, Screen, Txt } from '@/components/ui/kit';
import { composeAddress, useProfile } from '@/lib/profile';
import { isGmail, isNepaliMobile } from '@/lib/validate';

// Details are collected once here, so the customer never types them again at checkout.
export default function CreateAccountScreen() {
  const router = useRouter();
  const { saveProfile } = useProfile();
  const { next = '', method: startMethod } = useLocalSearchParams<{ next?: string; method?: SignInMethod }>();
  const [method, setMethod] = useState<SignInMethod>(startMethod === 'gmail' ? 'gmail' : 'phone');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [ward, setWard] = useState('');
  const [tole, setTole] = useState('');
  const [house, setHouse] = useState('');
  const [note, setNote] = useState('');
  const valid =
    name.trim() !== '' &&
    isNepaliMobile(phone) &&
    (method === 'phone' || isGmail(email)) &&
    area.trim() !== '' &&
    ward.trim() !== '' &&
    tole.trim() !== '';

  return (
    <Screen scroll>
      <AppBar title="Create account" />

      <Txt variant="small" tone="muted">
        Enter your details once. We will use them for every order.
      </Txt>

      <View style={styles.method}>
        <Txt variant="label">Sign in with</Txt>
        <MethodSwitch value={method} onChange={setMethod} />
      </View>
      {method === 'gmail' ? <GmailField value={email} onChange={setEmail} /> : null}

      <Field label="Full name" placeholder="Your name" value={name} onChangeText={setName} />
      {/* Always needed: the rider calls this number, even when the customer signs in with Gmail. */}
      <PhoneField value={phone} onChange={setPhone} />
      <Field label="Municipality and district" placeholder="Kohalpur, Banke" value={area} onChangeText={setArea} />
      <Field
        label="Ward number"
        placeholder="10"
        keyboardType="number-pad"
        value={ward}
        onChangeText={(v) => setWard(v.replace(/[^0-9]/g, ''))}
      />
      <Field label="Tole or street" placeholder="Tole name or street" value={tole} onChangeText={setTole} />
      <Field
        label="House number and landmark (optional)"
        placeholder="House number, near the school"
        multiline
        value={house}
        onChangeText={setHouse}
      />
      <Field
        label="Note for rider (optional)"
        placeholder="Gate colour, floor, etc."
        value={note}
        onChangeText={setNote}
      />

      <Button
        label="Create account and send code"
        disabled={!valid}
        onPress={() => {
          const parts = { house, tole, ward, area };
          saveProfile({
            name: name.trim(),
            phone,
            email: method === 'gmail' ? email.trim().toLowerCase() : undefined,
            area: area.trim(),
            ward: ward.trim(),
            tole: tole.trim(),
            house: house.trim(),
            address: composeAddress(parts),
            note: note.trim(),
          });
          router.push({
            pathname: '/verify',
            params: method === 'phone' ? { phone, next } : { email: email.trim().toLowerCase(), next },
          });
        }}
      />

      <Pressable accessibilityRole="link" onPress={() => router.back()} style={styles.center}>
        <Txt variant="small" tone="muted">
          Already have an account?
        </Txt>
        <Txt variant="label" tone="primary">
          Sign in
        </Txt>
      </Pressable>
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  method: { gap: 6 },
});
