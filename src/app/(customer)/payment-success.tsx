import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button, Card, ResultMark, Row, Screen, Txt } from '@/components/ui/kit';
import { rs } from '@/lib/format';
import { useCart } from '@/lib/cart';
import { orderLinesFrom, useOperations } from '@/lib/operations';
import { useProfile } from '@/lib/profile';
import { useLanguage } from '@/lib/language';
import { payMethodLabel, toPayMethod } from '@/lib/payment';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const { total, lines, clear, discount, couponCode, substitute } = useCart();
  const { placeOrder, priceOf } = useOperations();
  const { profile } = useProfile();
  const [orderNo, setOrderNo] = useState('');
  const placed = useRef(false);

  // The order is created once, when the payment has been confirmed.
  useEffect(() => {
    if (placed.current) return;
    placed.current = true;
    setOrderNo(
      placeOrder({
        customer: profile.name,
        phone: `+977 ${profile.phone}`,
        address: profile.address,
        note: '',
        paidOnline: true,
        discount,
        couponCode: couponCode ?? undefined,
        substitute,
        lines: orderLinesFrom(lines, priceOf),
      }),
    );
  }, [placeOrder, profile, lines, discount, couponCode, substitute, priceOf]);
  const { t: tl } = useLanguage();
  const params = useLocalSearchParams<{ method?: string }>();
  const method = toPayMethod(params.method);

  return (
    <Screen>
      <View style={styles.center}>
        <ResultMark ok={true} />
        <Txt variant="h1">Payment received</Txt>
        <Txt variant="small" tone="muted">
          {tl('{amount} paid with {app}', { amount: rs(total), app: tl(payMethodLabel[method]) })}
        </Txt>
      </View>

      <Card style={styles.summary}>
        <Row>
          <Txt variant="small" tone="muted">
            Order
          </Txt>
          <Txt variant="label">{orderNo}</Txt>
        </Row>
        <Row>
          <Txt variant="small" tone="muted">
            Delivery
          </Txt>
          <Txt variant="label">Today, 5:00 PM to 7:00 PM</Txt>
        </Row>
        <Row>
          <Txt variant="small" tone="muted">
            Receipt
          </Txt>
          <Txt variant="label">Sent to your phone</Txt>
        </Row>
      </Card>

      <Button
        label="Track my order"
        disabled={!orderNo}
        onPress={() => {
          clear();
          router.replace({ pathname: '/order/[no]', params: { no: orderNo } });
        }}
      />
      <Button label="Back to shop" variant="ghost" onPress={() => router.replace('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  summary: { gap: 12 },
});
