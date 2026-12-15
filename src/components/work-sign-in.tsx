import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LanguageSwitch } from '@/components/language-switch';
import { AppBar, Banner, Button, Field, Screen, Txt } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { DEMO_ADMIN, useSession, type WorkArea } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isLive } from '@/lib/supabase';
import { isEmail } from '@/lib/validate';

const words = {
  staff: {
    title: 'Staff sign in',
    intro: 'For packers and riders. Opens packing, stock, products and deliveries.',
    demo: 'Any email except {email} opens the staff area. Use any password of 6 letters or more.',
  },
  admin: {
    title: 'Admin sign in',
    intro: 'For the store owner and admins. Opens payments, products and reports.',
    demo: 'Only {email} opens the admin area. Use any password of 6 letters or more.',
  },
} as const;

// The form behind both work sign-ins: /staff-sign-in and /admin-sign-in. Each accepts only accounts with its
// own role, which the database checks. Roles are given under More > Employees (see docs/BACKEND.md).
export function WorkSignIn({ area }: { area: WorkArea }) {
  const router = useRouter();
  const { t } = useLanguage();
  const { changed } = useLocalSearchParams<{ changed?: string }>();
  const { signInEmployee } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const valid = isEmail(email) && password.length >= 6;
  const text = words[area];

  const signIn = async () => {
    setChecking(true);
    setError('');
    try {
      // When this works the role changes, and the guards in src/app/_layout.tsx open the right area.
      await signInEmployee(area, email, password);
    } catch (problem) {
      setError(toStoreError(problem).text);
      setChecking(false);
    }
  };

  return (
    <Screen scroll>
      <AppBar title={text.title} />

      <Txt variant="small" tone="muted">
        {text.intro}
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
            router.push({ pathname: '/forgot-password', params: { who: area } });
          }}>
          <Txt variant="label" tone="primary">
            Forgot password?
          </Txt>
        </Pressable>
      </View>

      {isLive ? null : <Banner title="Demo mode">{t(text.demo, { email: DEMO_ADMIN })}</Banner>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
});
