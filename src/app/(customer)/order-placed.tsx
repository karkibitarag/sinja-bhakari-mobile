import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button, ResultMark, Screen, Txt } from '@/components/ui/kit';

export default function OrderPlacedScreen() {
  const router = useRouter();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const orderNo = no;

  return (
    <Screen>
      <View style={styles.center}>
        <ResultMark ok={true} />
        <Txt variant="h1">Order placed</Txt>
        <Txt variant="label">Order number {orderNo}</Txt>
        <Txt variant="small" tone="muted" style={styles.centerText}>
          Pay in cash when your order arrives. We will call you to confirm.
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
