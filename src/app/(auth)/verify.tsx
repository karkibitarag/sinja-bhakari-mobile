import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, Button, Screen, Txt, useTokens } from '@/components/ui/kit';
import { useSession } from '@/lib/session';

const CODE_LENGTH = 6;

export default function VerifyScreen() {
  const router = useRouter();
  const t = useTokens();
  const { phone = '' } = useLocalSearchParams<{ phone?: string }>();
  const { signInAs } = useSession();
  const [code, setCode] = useState('');
  const [seconds, setSeconds] = useState(30);
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  // Resend countdown, as in the design: "Resend code in 30s".
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  return (
    <Screen>
      <AppBar title="Verify number" />

      <Txt variant="h1">Enter the code</Txt>
      <Txt variant="small" tone="muted">
        Sent to +977 {phone || '98XXXXXXXX'}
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
                  borderColor: active ? t.primary : t.border,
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

      <Button
        label="Verify and continue"
        disabled={code.length !== CODE_LENGTH}
        onPress={() => signInAs('customer')}
      />

      <View style={styles.links}>
        <Pressable
          disabled={seconds > 0}
          onPress={() => setSeconds(30)}
          accessibilityRole="button">
          <Txt variant="label" tone={seconds > 0 ? 'muted' : 'primary'}>
            {seconds > 0 ? `Resend code in ${seconds}s` : 'Resend code'}
          </Txt>
        </Pressable>
        <Pressable onPress={() => router.push('/code-not-received')} accessibilityRole="link">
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
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  links: { alignItems: 'center', gap: 12, marginTop: 8 },
});
