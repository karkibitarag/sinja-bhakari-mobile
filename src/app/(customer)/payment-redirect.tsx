import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Screen, Txt, useTokens } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';

// Shown while the customer confirms the payment in the wallet app.
// The redirect to the real wallet is added with the payment gateway step.
export default function PaymentRedirectScreen() {
  const router = useRouter();
  const t = useTokens();
  const { total } = useCart();

  useEffect(() => {
    const timer = setTimeout(() => router.replace('/payment-verifying'), 2000);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <Screen>
      <View style={styles.center}>
        <ActivityIndicator size="large" color={t.primary} />
        <Txt variant="h1" style={styles.centerText}>
          Opening eSewa
        </Txt>
        <Txt variant="small" tone="muted" style={styles.centerText}>
          Confirm {rs(total)} in the eSewa app. Come back here when you are done.
        </Txt>
        <Txt variant="caption" tone="muted" style={styles.centerText}>
          Do not close this screen until the payment is confirmed.
        </Txt>
      </View>
      <Button label="Cancel payment" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  centerText: { textAlign: 'center' },
});
