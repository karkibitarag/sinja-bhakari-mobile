import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/lib/session';

export default function VerifyScreen() {
  const theme = useTheme();
  const { signInAs } = useSession();
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const [code, setCode] = useState('');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Text style={[styles.backText, { color: theme.primary }]}>Back</Text>
      </Pressable>

      <Text style={[styles.title, { color: theme.text }]}>Enter the code</Text>
      <Text style={[styles.hint, { color: theme.textSecondary }]}>
        We sent a 6-digit code to {phone ? phone : 'your phone'}.
      </Text>

      <TextInput
        value={code}
        onChangeText={(text) => setCode(text.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        maxLength={6}
        placeholder="000000"
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundElement },
        ]}
      />

      <Pressable
        onPress={() => signInAs('customer')}
        disabled={code.length !== 6}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: code.length === 6 ? theme.primary : theme.border },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.buttonText, { color: code.length === 6 ? theme.onPrimary : theme.textSecondary }]}>
          Verify and continue
        </Text>
      </Pressable>

      <Text style={[styles.hint, { color: theme.textSecondary, marginTop: 16 }]}>
        Didn't get the code? You can ask for a new one in 30 seconds.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  back: { paddingVertical: 8 },
  backText: { fontSize: 16, fontWeight: '600' },
  title: { fontSize: 26, fontWeight: '700' },
  hint: { fontSize: 14, lineHeight: 20 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 12,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
    marginTop: 8,
  },
  button: { borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
