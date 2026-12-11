import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, BottomBar, Button, Card, Field, Row, Screen, Stepper, Txt } from '@/components/ui/kit';
import { findProduct } from '@/data/mock';
import { rs } from '@/lib/format';

export default function AdjustStockScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(id);
  const [count, setCount] = useState(product?.stock ?? 0);
  const [reason, setReason] = useState('Received new stock');
  const [note, setNote] = useState('Counted at closing');

  if (!product) {
    return (
      <Screen>
        <AppBar title="Adjust stock" />
        <Txt variant="body">This product was not found.</Txt>
      </Screen>
    );
  }

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Adjust stock" />

        <Card>
          <Txt variant="label">{product.name}</Txt>
          <Txt variant="small" tone="muted">
            {product.stock} left · {rs(product.price)}
          </Txt>
        </Card>

        <Row>
          <Txt variant="label">Stock count</Txt>
          <Stepper value={count} onChange={setCount} />
        </Row>

        <Field label="Reason" value={reason} onChangeText={setReason} />
        <Field label="Note (optional)" value={note} onChangeText={setNote} />
      </Screen>

      <BottomBar>
        <Button label="Save stock" onPress={() => router.back()} />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
