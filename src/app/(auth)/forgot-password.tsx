import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { GmailField, MethodSwitch, PhoneField, type SignInMethod } from '@/components/sign-in-method';
import { AppBar, Button, Field, Screen, Txt } from '@/components/ui/kit';
import { useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isEmail, isGmail, isNepaliMobile } from '@/lib/validate';

// Forgotten password, step one: send a code. Step two is set-new-password.
//   Customers get it by SMS or Gmail, whichever they sign in with.
//   Employees (who=staff or who=admin, the sign-in they came from) get it on their work email.
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { who, next = '', method: startMethod } = useLocalSearchParams<{ who?: string; next?: string; method?: string }>();
  const employee = who === 'staff' || who === 'admin';
  const { sendPasswordCode } = useSession();
  const [method, setMethod] = useState<SignInMethod>(startMethod === 'gmail' ? 'gmail' : 'phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const byPhone = !employee && method === 'phone';
  const valid = employee ? isEmail(email) : byPhone ? isNepaliMobile(phone) : isGmail(email);

  const send = async () => {
    const to = byPhone ? { phone } : { email: email.trim().toLowerCase() };
    setSending(true);
    setError('');
    try {
      await sendPasswordCode(to);
      router.push({ pathname: '/set-new-password', params: { ...to, who: employee ? who : 'customer', next } });
    } catch (problem) {
      setError(toStoreError(problem).text);
    }
    setSending(false);
  };

  return (
    <Screen scroll>
      <AppBar title="Reset password" />

      <Txt variant="small" tone="muted">
        {employee
          ? 'Enter the email you use to sign in. We will send you a 6-digit code.'
          : 'Enter the number or Gmail you sign in with. We will send you a 6-digit code.'}
      </Txt>

      {employee ? (
        <Field
          label="Email"
          placeholder="name@store.example"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />
      ) : (
        <>
          <MethodSwitch value={method} onChange={setMethod} />
          {byPhone ? <PhoneField value={phone} onChange={setPhone} /> : <GmailField value={email} onChange={setEmail} />}
        </>
      )}

      {error ? (
        <Txt variant="small" tone="danger" accessibilityRole="alert">
          {error}
        </Txt>
      ) : null}
      <Button label="signin.send" disabled={!valid} loading={sending} onPress={() => void send()} />
      <Button label="Back to sign in" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
