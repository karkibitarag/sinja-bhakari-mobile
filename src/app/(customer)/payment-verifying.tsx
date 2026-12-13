import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Screen, Txt, useTokens } from '@/components/ui/kit';
import { toPayMethod } from '@/lib/payment';

export default function PaymentVerifyingScreen() {
  const router = useRouter();
  const t = useTokens();
  const params = useLocalSearchParams<{ method?: string }>();
  const method = toPayMethod(params.method);

  // The payment check is simulated for now. The real result comes from the gateway later.
  useEffect(() => {
    const timer = setTimeout(
      () => router.replace({ pathname: '/payment-success', params: { method } }),
      2000,
    );
    return () => clearTimeout(timer);
  }, [router, method]);

  return (
    <Screen>
      <View style={styles.center}>
        <ActivityIndicator size="large" color={t.primaryText} />
        <Txt variant="h1" style={styles.centerText}>
          Confirming your payment
        </Txt>
        <Txt variant="small" tone="muted" style={styles.centerText}>
          This usually takes a few seconds. Your order is not placed until the payment is confirmed.
        </Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  centerText: { textAlign: 'center' },
});
