import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button, ResultMark, Screen, Txt } from '@/components/ui/kit';
import { paymentState } from '@/lib/billing';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

// The order is in. Says how it will be paid: cash at the door, or online and waiting to be checked.
export default function OrderPlacedScreen() {
  const router = useRouter();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const orderNo = no;
  const { t } = useLanguage();
  const { findOrder } = useOperations();
  const order = findOrder(no);
  const state = order ? paymentState(order) : 'Unpaid';
  const cash = (order?.method ?? 'cash') === 'cash';
  const message = cash
    ? 'Pay in cash when your order arrives. We will call you to confirm.'
    : state === 'Paid'
      ? 'We received your payment. Thank you.'
      : state === 'To check'
        ? 'We are checking your payment. You can follow it on the order page.'
        : 'Your payment has not arrived yet. You can pay from the order page, or in cash at the door.';

  return (
    <Screen>
      <View style={styles.center}>
        <ResultMark ok={true} />
        <Txt variant="h1">Order placed</Txt>
        <Txt variant="label">{t('Order number {no}', { no: orderNo })}</Txt>
        <Txt variant="small" tone="muted" style={styles.centerText}>
          {message}
        </Txt>
      </View>

      <Button
        label="Track my order"
        onPress={() => router.replace({ pathname: '/order/[no]', params: { no: orderNo } })}
      />
      <Button label="Back to shop" variant="ghost" onPress={() => router.replace('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  centerText: { textAlign: 'center' },
});
