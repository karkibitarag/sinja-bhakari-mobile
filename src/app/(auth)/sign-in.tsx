import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STORE_NAME } from '@/constants/store';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/lib/session';

export default function SignInScreen() {
  const theme = useTheme();
  const { signInAs } = useSession();
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.store, { color: theme.primary }]}>{STORE_NAME}</Text>
        <Text style={[styles.title, { color: theme.text }]}>Sign in</Text>

        {/* Customer: phone number and a one-time code */}
        <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Customer</Text>
          <Text style={[styles.hint, { color: theme.textSecondary }]}>
            We send a 6-digit code to your phone. No password needed.
          </Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Mobile number</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="98XXXXXXXX"
            placeholderTextColor={theme.textSecondary}
            keyboardType="phone-pad"
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <Pressable
            onPress={() => router.push({ pathname: '/verify', params: { phone } })}
            style={({ pressed }) => [styles.button, { backgroundColor: theme.primary }, pressed && styles.pressed]}>
            <Text style={[styles.buttonText, { color: theme.onPrimary }]}>Send code</Text>
          </Pressable>
        </View>

        {/* Staff and admin: email and password */}
        <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Staff</Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="name@store.example"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <Text style={[styles.label, { color: theme.textSecondary }]}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <Pressable
            onPress={() => signInAs('staff')}
            style={({ pressed }) => [styles.button, { backgroundColor: theme.primary }, pressed && styles.pressed]}>
            <Text style={[styles.buttonText, { color: theme.onPrimary }]}>Sign in as staff</Text>
          </Pressable>
        </View>

        {/* Testing shortcut: remove before release */}
        <Pressable onPress={() => signInAs('customer')} style={styles.testLink}>
          <Text style={[styles.testText, { color: theme.textSecondary }]}>
            Test: continue as customer
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
  store: { fontSize: 14, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '700' },
  card: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 8 },
  cardTitle: { fontSize: 18, fontWeight: '700' },
  hint: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.8 },
  testLink: { alignItems: 'center', paddingVertical: 8 },
  testText: { fontSize: 13, textDecorationLine: 'underline' },
});
