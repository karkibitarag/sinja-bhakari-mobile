import { useRouter } from 'expo-router';

import { AppBar, Button, Screen, Txt } from '@/components/ui/kit';

export default function CheckEmailScreen() {
  const router = useRouter();

  return (
    <Screen>
      <AppBar title="Check your email" />

      <Txt variant="h1">Check your email</Txt>
      <Txt variant="small" tone="muted">
        We sent a reset link to name@store.example. The link works once and expires in 1 hour.
      </Txt>

      <Button label="Back to sign in" onPress={() => router.replace('/staff-sign-in')} />
      <Button label="Did not get it? Resend link" variant="ghost" />
      <Txt variant="caption" tone="muted" style={{ textAlign: 'center' }}>
        Check your spam folder too.
      </Txt>
    </Screen>
  );
}
