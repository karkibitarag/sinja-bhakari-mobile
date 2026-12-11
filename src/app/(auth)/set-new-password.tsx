import { useState } from 'react';
import { useRouter } from 'expo-router';

import { AppBar, Button, Field, Screen, Txt } from '@/components/ui/kit';

export default function SetNewPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;
  const ready = password.length >= 8 && confirm === password;

  return (
    <Screen scroll>
      <AppBar title="Set new password" />

      <Txt variant="h1">Set new password</Txt>
      <Txt variant="small" tone="muted">
        Choose a new password for your staff account.
      </Txt>

      <Field
        label="New password"
        secureTextEntry
        placeholder="At least 8 characters"
        value={password}
        onChangeText={setPassword}
        hint={tooShort ? 'Use at least 8 characters.' : 'At least 8 characters'}
      />
      <Field
        label="Confirm password"
        secureTextEntry
        value={confirm}
        onChangeText={setConfirm}
        hint={mismatch ? 'The passwords do not match.' : undefined}
      />

      <Txt variant="small" tone="muted">
        After you save, you will be signed out of other devices.
      </Txt>

      <Button
        label="Save password"
        disabled={!ready}
        onPress={() => router.replace('/staff-sign-in')}
      />
    </Screen>
  );
}
