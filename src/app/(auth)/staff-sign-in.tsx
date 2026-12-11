import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Button, Field, Screen, Segmented, Txt } from '@/components/ui/kit';
import { useSession } from '@/lib/session';
import { isEmail } from '@/lib/validate';

export default function StaffSignInScreen() {
  const router = useRouter();
  const { signInAs } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const valid = isEmail(email) && password.length >= 6;

  return (
    <Screen scroll>
      <AppBar title="Staff sign in" />

      <Txt variant="h1">Staff sign in</Txt>
      <Txt variant="small" tone="muted">
        For store and delivery staff. Use the email your manager gave you.
      </Txt>

      <Segmented<'customer' | 'staff'>
        value="staff"
        options={[
          { label: 'Customer', value: 'customer' },
          { label: 'Staff', value: 'staff' },
        ]}
        onChange={(next) => {
          if (next === 'customer') router.replace('/sign-in');
        }}
      />

      <Field
        label="Email"
        placeholder="name@store.example"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        label="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Button label="Sign in" disabled={!valid} onPress={() => signInAs('staff')} />

      <View style={styles.center}>
        <Pressable onPress={() => router.push('/forgot-password')} accessibilityRole="link">
          <Txt variant="label" tone="primary">
            Forgot password?
          </Txt>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
});
