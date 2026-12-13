import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button, Screen, Txt, useTokens } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { payMethodLabel, toPayMethod } from '@/lib/payment';

// Shown while the customer confirms the payment in the wallet app.
// The redirect to the real wallet is added with the payment gateway step.
export default function PaymentRedirectScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { total } = useCart();
  const params = useLocalSearchParams<{ method?: string }>();
  const method = toPayMethod(params.method);
  const app = tl(payMethodLabel[method]);

  useEffect(() => {
    const timer = setTimeout(
      () => router.replace({ pathname: '/payment-verifying', params: { method } }),
      2000,
    );
    return () => clearTimeout(timer);
  }, [router, method]);

  return (
    <Screen>
      <View style={styles.center}>
        <ActivityIndicator size="large" color={t.primaryText} />
        <Txt variant="h1" style={styles.centerText}>
          {tl('Opening {app}', { app })}
        </Txt>
        <Txt variant="small" tone="muted" style={styles.centerText}>
          {tl('Confirm {amount} in the {app} app. Come back here when you are done.', {
            amount: rs(total),
            app,
          })}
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
