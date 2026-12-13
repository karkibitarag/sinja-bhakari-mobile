import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LanguageSwitch } from '@/components/language-switch';
import { AppBar, Banner, Button, Field, Screen, Txt } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { DEMO_ADMIN, useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isLive } from '@/lib/supabase';
import { isEmail } from '@/lib/validate';

// The one sign-in screen for everyone who works at the store. The account's role decides what opens:
//   admin -> dashboard, payments and bills      staff -> packing, stock and deliveries
// Customer accounts are refused here. Roles are given in the database (see docs/BACKEND.md).
export default function EmployeeSignInScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { changed } = useLocalSearchParams<{ changed?: string }>();
  const { signInEmployee } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const valid = isEmail(email) && password.length >= 6;

  const signIn = async () => {
    setChecking(true);
    setError('');
    try {
      // When this works the role changes, and the guards in src/app/_layout.tsx open the right area.
      await signInEmployee(email, password);
    } catch (problem) {
      setError(toStoreError(problem).text);
      setChecking(false);
    }
  };

  return (
    <Screen scroll>
      <AppBar title="Store employee sign in" />

      <Txt variant="small" tone="muted">
        For admins, packers and riders. Your account opens the area for your job.
      </Txt>
      <LanguageSwitch />

      <Field
        label="Email"
        placeholder="name@store.example"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <Field label="Password" secureTextEntry value={password} onChangeText={setPassword} />

      {changed ? <Banner>Your password was changed. Sign in with the new one.</Banner> : null}
      {error ? (
        <Txt variant="small" tone="danger" accessibilityRole="alert">
          {error}
        </Txt>
      ) : null}
      <Button label="Sign in" disabled={!valid} loading={checking} onPress={() => void signIn()} />

      <View style={styles.center}>
        <Pressable
          accessibilityRole="link"
          onPress={() => {
            setPassword('');
            setError('');
            router.push({ pathname: '/forgot-password', params: { who: 'employee' } });
          }}>
          <Txt variant="label" tone="primary">
            Forgot password?
          </Txt>
        </Pressable>
      </View>

      {isLive ? null : (
        <Banner title="Demo mode">
          {t('{email} opens the admin area. Any other email opens the staff area. Use any password of 6 letters or more.', {
            email: DEMO_ADMIN,
          })}
        </Banner>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
});
