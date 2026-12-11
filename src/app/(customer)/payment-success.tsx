import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button, Card, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { rs } from '@/lib/format';
import { useCart } from '@/lib/cart';
import { useLanguage } from '@/lib/language';
import { payMethodLabel, toPayMethod } from '@/lib/payment';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const t = useTokens();
  const { total, clear } = useCart();
  const { t: tl } = useLanguage();
  const params = useLocalSearchParams<{ method?: string }>();
  const method = toPayMethod(params.method);
  const orderNo = 'KM-482931';

  return (
    <Screen>
      <View style={styles.center}>
        <View style={[styles.mark, { backgroundColor: t.success }]}>
          <Txt variant="h1" tone="onPrimary">
            ✓
          </Txt>
        </View>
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
  mark: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  summary: { gap: 12 },
});
