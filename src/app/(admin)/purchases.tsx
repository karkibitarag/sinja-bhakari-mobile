import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppBar, Button, Card, Field, Pill, RadioRow, Row, Txt, useTokens } from '@/components/ui/kit';
import { useOperations } from '@/lib/operations';

// Purchase orders to suppliers, for products already in the list (a new one is added under Products). Receiving one adds the quantity to stock and writes it to the log.
export default function AdminPurchasesScreen() {
  const t = useTokens();
  const { products, purchases, addPurchase, receivePurchase } = useOperations();
  const [supplier, setSupplier] = useState('');
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [qty, setQty] = useState('');
  const valid = supplier.trim().length >= 2 && Number(qty) > 0;

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <AppBar title="Purchases" />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Txt variant="label">New purchase order</Txt>
          <Field label="Supplier" value={supplier} onChangeText={setSupplier} placeholder="Supplier name" />
          <Txt variant="caption" tone="muted">
            Product
          </Txt>
          <ScrollView style={styles.picker} nestedScrollEnabled>
            {products.map((p) => (
              <RadioRow key={p.id} label={p.name} selected={productId === p.id} onPress={() => setProductId(p.id)} />
            ))}
          </ScrollView>
          <Field
            label="Quantity"
            value={qty}
            onChangeText={(v) => setQty(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            placeholder="10"
          />
          <Button
            label="Create purchase order"
            disabled={!valid}
            onPress={() => {
              addPurchase(supplier.trim(), productId, Number(qty));
              setSupplier('');
              setQty('');
            }}
          />
        </Card>

        {purchases.length === 0 ? <Txt variant="small" tone="muted">No purchase orders yet.</Txt> : null}
        {purchases.map((po) => (
          <Card key={po.id} style={styles.card}>
            <Row>
              <Txt variant="label">{po.id}</Txt>
              <Pill label={po.status} tone={po.status === 'Received' ? 'primary' : 'warning'} />
            </Row>
            <Txt variant="small">
              {po.qty} × {products.find((p) => p.id === po.productId)?.name ?? po.productId}
            </Txt>
            <Txt variant="caption" tone="muted">
              {po.supplier} · {po.date}
            </Txt>
            {po.status === 'Ordered' ? (
              <Button label="Mark received" variant="secondary" onPress={() => receivePurchase(po.id)} />
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { gap: 8 },
  picker: { maxHeight: 220 },
});
