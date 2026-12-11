import { useState } from 'react';
import { useRouter } from 'expo-router';

import { AppBar, Button, Field, Screen, Txt } from '@/components/ui/kit';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');

  return (
    <Screen scroll>
      <AppBar title="Reset password" />

      <Txt variant="h1">Reset password</Txt>
      <Txt variant="small" tone="muted">
        Enter the email you use to sign in. We will send you a reset link.
      </Txt>

      <Field
        label="Email"
        placeholder="name@store.example"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <Button
        label="Send reset link"
        disabled={!email.includes('@')}
        onPress={() => router.push('/check-email')}
      />
      <Button label="Back to sign in" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
