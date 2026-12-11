import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Banner, BottomBar, Button, RadioRow, Row, Screen, Txt } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { type PayMethod } from '@/lib/payment';

// Online payment only. Cash on delivery is chosen on the checkout screen.
const methods: { value: PayMethod; label: string; description: string }[] = [
  { value: 'esewa', label: 'eSewa wallet', description: 'Pay from your eSewa balance' },
  { value: 'khalti', label: 'Khalti wallet', description: 'Pay from your Khalti balance' },
  { value: 'banking', label: 'Mobile banking or QR', description: 'Pay from your bank app' },
];

export default function PaymentScreen() {
  const router = useRouter();
  const { total } = useCart();
  const { t } = useLanguage();
  const [method, setMethod] = useState<PayMethod>('esewa');

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Pay online" />

        <Txt variant="label">Pay with</Txt>
        {methods.map((m) => (
          <RadioRow
            key={m.value}
            label={m.label}
            description={m.description}
            selected={method === m.value}
            onPress={() => setMethod(m.value)}
          />
        ))}

        <Pressable onPress={() => router.push('/link-wallet')} accessibilityRole="link">
          <Txt variant="label" tone="primary">
            Link my eSewa number
          </Txt>
        </Pressable>

        <Banner>Your payment is secure. We never see your wallet PIN or bank password.</Banner>
      </Screen>

      <BottomBar>
        <Row>
          <View>
            <Txt variant="caption" tone="muted">
              Total
            </Txt>
            <Txt variant="h2" tone="primary">
              {rs(total)}
            </Txt>
          </View>
          <Button
            label={`${t('Pay')} ${rs(total)}`}
            style={styles.pay}
            onPress={() => router.push({ pathname: '/payment-redirect', params: { method } })}
          />
        </Row>
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pay: { minWidth: 160 },
});
