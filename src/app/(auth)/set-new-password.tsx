import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, Button, Field, Screen, Txt } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isLive } from '@/lib/supabase';
import { MIN_PASSWORD } from '@/lib/validate';

// Forgotten password, step two: the code we sent and the new password. Then back to the sign-in screen
// the person came from.
export default function SetNewPasswordScreen() {
  const router = useRouter();
  const { email = '', phone = '', who, next = '' } = useLocalSearchParams<{
    email?: string;
    phone?: string;
    who?: string;
    next?: string;
  }>();
  const { t } = useLanguage();
  const { setNewPassword, sendPasswordCode } = useSession();
  const [code, setCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [resent, setResent] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const tooShort = password.length > 0 && password.length < MIN_PASSWORD;
  const mismatch = confirm.length > 0 && confirm !== password;
  const to = email ? { email } : { phone };
  const ready = code.length === 6 && password.length >= MIN_PASSWORD && confirm === password;

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await setNewPassword(to, code, password);
      if (who === 'staff') router.dismissTo({ pathname: '/staff-sign-in', params: { changed: '1' } });
      else if (who === 'admin') router.dismissTo({ pathname: '/admin-sign-in', params: { changed: '1' } });
      else router.dismissTo({ pathname: '/sign-in', params: { next, changed: '1' } });
    } catch (problem) {
      setError(toStoreError(problem).text);
      setSaving(false);
    }
  };

  const resend = async () => {
    setResent(false);
    setError('');
    try {
      await sendPasswordCode(to);
      setCode('');
      setResent(true);
    } catch (problem) {
      setError(toStoreError(problem).text);
    }
  };

  return (
    <Screen scroll>
      <AppBar title="Set new password" />

      <Txt variant="small" tone="muted">
        {t('If {to} has an account, we sent it a 6-digit code. Type it here and choose a new password.', {
          to: email || `+977 ${phone}`,
        })}
      </Txt>
      {isLive ? null : (
        <Txt variant="small" tone="muted">
          Demo: no code is sent. Type any 6 digits.
        </Txt>
      )}

      <Field
        label="Code"
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="one-time-code"
        value={code}
        onChangeText={(next) => setCode(next.replace(/\D/g, ''))}
      />

      <Field
        label="New password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        hint="At least 8 characters"
        error={tooShort ? 'Use at least 8 characters.' : undefined}
      />
      <Field
        label="Confirm password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        value={confirm}
        onChangeText={setConfirm}
        error={mismatch ? 'The passwords do not match.' : undefined}
      />

      <Txt variant="small" tone="muted">
        After you save, you will be signed out of other devices.
      </Txt>

      {error ? (
        <Txt variant="small" tone="danger" accessibilityRole="alert">
          {error}
        </Txt>
      ) : null}
      <Button label="Save password" disabled={!ready} loading={saving} onPress={() => void save()} />
      <Button label={resent ? 'Code sent' : 'Resend code'} variant="ghost" onPress={() => void resend()} />
    </Screen>
  );
}
