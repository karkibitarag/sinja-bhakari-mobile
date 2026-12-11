import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Screen, Txt, useTokens } from '@/components/ui/kit';

export default function OrderPlacedScreen() {
  const router = useRouter();
  const t = useTokens();
  const orderNo = 'KM-482913';

  return (
    <Screen>
      <View style={styles.center}>
        <View style={[styles.mark, { backgroundColor: t.success }]}>
          <Txt variant="h1" tone="onPrimary">
            ✓
          </Txt>
        </View>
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
  mark: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
});
