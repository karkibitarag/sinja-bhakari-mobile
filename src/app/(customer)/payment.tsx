import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Banner, BottomBar, Button, RadioRow, Row, Screen, Txt } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';

type Method = 'esewa' | 'khalti' | 'banking' | 'cod';

const methods: { value: Method; label: string; description: string }[] = [
  { value: 'esewa', label: 'eSewa wallet', description: 'Pay from your eSewa balance' },
  { value: 'khalti', label: 'Khalti wallet', description: 'Pay from your Khalti balance' },
  { value: 'banking', label: 'Mobile banking or QR', description: 'Pay from your bank app' },
  { value: 'cod', label: 'Cash on delivery', description: 'Pay the rider when you receive the order' },
];

export default function PaymentScreen() {
  const router = useRouter();
  const { total } = useCart();
  const [method, setMethod] = useState<Method>('esewa');

  const isCash = method === 'cod';

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Payment" />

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
            label={isCash ? 'Confirm cash' : `Pay ${rs(total)}`}
            style={styles.pay}
            onPress={() => (isCash ? router.back() : router.push('/payment-redirect'))}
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
