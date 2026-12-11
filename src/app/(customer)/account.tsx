import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STORE_NAME } from '@/constants/store';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/lib/session';

export default function AccountScreen() {
  const theme = useTheme();
  const { signOut } = useSession();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>Account</Text>

      <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Name</Text>
        <Text style={[styles.value, { color: theme.text }]}>Customer name (sample)</Text>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Mobile</Text>
        <Text style={[styles.value, { color: theme.text }]}>98XXXXXXXX</Text>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Delivery address</Text>
        <Text style={[styles.value, { color: theme.text }]}>Sample address, Kathmandu</Text>
      </View>

      <Text style={[styles.store, { color: theme.textSecondary }]}>{STORE_NAME}</Text>

      <Pressable
        onPress={signOut}
        style={({ pressed }) => [styles.signOut, { borderColor: theme.danger }, pressed && styles.pressed]}>
        <Text style={[styles.signOutText, { color: theme.danger }]}>Sign out</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 14 },
  title: { fontSize: 24, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 4 },
  label: { fontSize: 13, marginTop: 8 },
  value: { fontSize: 16, fontWeight: '600' },
  store: { fontSize: 13, textAlign: 'center' },
  signOut: { borderWidth: 1, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  signOutText: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
