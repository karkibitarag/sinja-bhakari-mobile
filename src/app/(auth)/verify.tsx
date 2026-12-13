import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { AppBar, Button, Screen, Txt, useTokens } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { useProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isLive } from '@/lib/supabase';

const CODE_LENGTH = 6;

// Step two of customer sign-in: type the code we sent. A right code opens the shop,
// or goes back to where the guest was (`next`, for example checkout).

export default function VerifyScreen() {
  const router = useRouter();
  const t = useTokens();
  const { phone = '', email = '', next = '' } = useLocalSearchParams<{ phone?: string; email?: string; next?: string }>();
  const { t: tr } = useLanguage();
  const { profile, saveProfile } = useProfile();
  const { sendCode, confirmCode } = useSession();
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(30);
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  // Resend countdown, as in the design: "Resend code in 30s".
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const to = email ? { email } : { phone };

  const confirm = async () => {
    setChecking(true);
    setError('');
    try {
      // Demo only: show the number or Gmail that was typed on the account screen. Live, the account has it.
      if (!isLive) await saveProfile({ ...profile, phone: phone || profile.phone, email: email || profile.email });
      await confirmCode(to, code);
      router.replace((next || '/') as Href);
    } catch (problem) {
      setError(toStoreError(problem).text);
      setCode('');
      setChecking(false);
    }
  };

  const resend = async () => {
    setSeconds(30);
    setError('');
    try {
      await sendCode(to);
    } catch (problem) {
      setError(toStoreError(problem).text);
    }
  };

  return (
    <Screen>
      <AppBar title={email ? 'Verify Gmail' : 'Verify number'} />

      <Txt variant="h1">Enter the code</Txt>
      <Txt variant="small" tone="muted">
        {tr('Sent to {to}', { to: email || `+977 ${phone || '98XXXXXXXX'}` })}
      </Txt>

      <Pressable onPress={() => input.current?.focus()} style={styles.boxes}>
        {Array.from({ length: CODE_LENGTH }).map((_, index) => {
          const digit = code[index] ?? '';
          const active = index === code.length;
          return (
            <View
              key={index}
              style={[
                styles.box,
                {
                  borderColor: active ? t.primaryText : t.border,
                  borderWidth: active ? 2 : 1,
                  backgroundColor: t.backgroundElement,
                },
              ]}>
              <Txt variant="h2">{digit}</Txt>
            </View>
          );
        })}
      </Pressable>

      {/* Hidden input that receives the digits. */}
      <TextInput
        ref={input}
        value={code}
        onChangeText={(next) => setCode(next.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        keyboardType="number-pad"
        maxLength={CODE_LENGTH}
        autoFocus
        style={styles.hidden}
      />

      {error ? (
        <Txt variant="small" tone="danger" accessibilityRole="alert">
          {error}
        </Txt>
      ) : null}
      {isLive ? null : (
        <Txt variant="small" tone="muted">
          Demo: no code is sent. Type any 6 digits.
        </Txt>
      )}
      <Button
        label="Verify and continue"
        disabled={code.length !== CODE_LENGTH}
        loading={checking}
        onPress={() => void confirm()}
      />

      <View style={styles.links}>
        <Pressable
          disabled={seconds > 0}
          onPress={() => void resend()}
          accessibilityRole="button">
          <Txt variant="label" tone={seconds > 0 ? 'muted' : 'primary'}>
            {seconds > 0 ? tr('Resend code in {seconds}s', { seconds }) : 'Resend code'}
          </Txt>
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: '/code-not-received', params: { email } })} accessibilityRole="link">
          <Txt variant="label" tone="primary">
            Code not received?
          </Txt>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  links: { alignItems: 'center', gap: 12, marginTop: 8 },
});
