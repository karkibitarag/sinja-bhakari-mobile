import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppBar, Button, Card, Field, Pill, RadioRow, Row, SearchField, Txt, useTokens } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { searchTerms } from '@/lib/search';
import { toStoreError } from '@/lib/store/errors';

// The most one purchase order can hold. The database has the same limit.
const MAX_QTY = 100000;

// Purchase orders to suppliers, for products already in the list (a new one is added under Products). Receiving one adds the quantity to stock and writes it to the log.
export default function AdminPurchasesScreen() {
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { products, findProduct, purchases, addPurchase, receivePurchase } = useOperations();
  const [supplier, setSupplier] = useState('');
  const [query, setQuery] = useState('');
  // Nothing is chosen until the admin picks a product, so an order never goes out for the first one in the list by mistake.
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const chosen = findProduct(productId);
  const valid = supplier.trim().length >= 2 && chosen !== undefined && Number(qty) > 0 && Number(qty) <= MAX_QTY;

  const terms = searchTerms(query);
  const shown = products.filter((p) => terms.length === 0 || terms.some((term) => p.name.toLowerCase().includes(term)));

  const create = async () => {
    setSaving(true);
    setError('');
    try {
      await addPurchase(supplier.trim(), productId, Number(qty));
      setSupplier('');
      setQty('');
      setProductId('');
      setQuery('');
    } catch (problem) {
      const why = toStoreError(problem);
      setError(tl(why.text, why.vars));
    }
    setSaving(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <AppBar title="Purchases" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Txt variant="label">New purchase order</Txt>
          <Field label="Supplier" value={supplier} onChangeText={setSupplier} placeholder="Supplier name" />
          <Txt variant="caption" tone="muted">
            Product
          </Txt>
          <SearchField value={query} onChangeText={setQuery} placeholder="Search products" />
          <ScrollView style={styles.picker} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {shown.map((p) => (
              <RadioRow key={p.id} label={p.name} selected={productId === p.id} onPress={() => setProductId(p.id)} />
            ))}
            {shown.length === 0 ? (
              <Txt variant="small" tone="muted">
                No products match.
              </Txt>
            ) : null}
          </ScrollView>
          <Txt variant="small" tone={chosen ? 'text' : 'muted'}>
            {chosen ? tl('Ordering: {name}', { name: chosen.name }) : tl('Choose a product above.')}
          </Txt>
          <Field
            label="Quantity"
            value={qty}
            onChangeText={(v) => setQty(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="10"
            error={Number(qty) > MAX_QTY ? 'At most 100,000 in one order.' : undefined}
          />
          {error ? (
            <Txt variant="small" tone="danger" accessibilityRole="alert">
              {error}
            </Txt>
          ) : null}
          <Button label="Create purchase order" disabled={!valid} loading={saving} onPress={() => void create()} />
        </Card>

        {purchases.length === 0 ? <Txt variant="small" tone="muted">No purchase orders yet.</Txt> : null}
        {purchases.map((po) => (
          <Card key={po.id} style={styles.card}>
            <Row>
              <Txt variant="label">{po.id}</Txt>
              <Pill label={po.status} tone={po.status === 'Received' ? 'primary' : 'warning'} />
            </Row>
            <Txt variant="small">
              {po.qty} × {findProduct(po.productId)?.name ?? po.productId}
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
