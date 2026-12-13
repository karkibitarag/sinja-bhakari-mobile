import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, ResultMark, Screen, Txt } from '@/components/ui/kit';

// Shown when the wallet reports a failed or cancelled payment. No money is taken.
export default function PaymentFailedScreen() {
  const router = useRouter();

  return (
    <Screen>
      <View style={styles.center}>
        <ResultMark ok={false} />
        <Txt variant="h1" style={styles.centerText}>
          {"Payment didn't go through"}
        </Txt>
        <Txt variant="small" tone="muted" style={styles.centerText}>
          No money was taken. Your cart is saved. You can try again or pay on delivery.
        </Txt>
      </View>

      <Button label="Try again" onPress={() => router.back()} />
      <Button label="Choose another method" variant="secondary" onPress={() => router.back()} />
      <Button label="Cash on delivery instead" variant="ghost" onPress={() => router.replace('/checkout')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  centerText: { textAlign: 'center' },
});
