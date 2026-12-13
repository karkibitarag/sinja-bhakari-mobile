import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AmountButton, AppBar, BottomBar, Card, Chip, Field, Row, Screen, SearchField, Stepper, Txt } from '@/components/ui/kit';
import { methodLabel, paymentMethods } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type PaymentMethod } from '@/lib/operations';
import { searchTerms } from '@/lib/search';
import { toStoreError } from '@/lib/store/errors';

// A sale at the counter: find the products, take the payment, get the bill.
// The stock goes down and the payment is in the transactions at once.
export default function NewBillScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { products, findProduct, priceOf, isOnSale, stock, counterSale } = useOperations();
  const [query, setQuery] = useState('');
  const [lines, setLines] = useState<{ productId: string; qty: number }[]>([]);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [reference, setReference] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const terms = searchTerms(query);
  const found = terms.length
    ? products.filter((p) => isOnSale(p.id) && terms.some((term) => p.name.toLowerCase().includes(term))).slice(0, 6)
    : [];
  const total = lines.reduce((sum, l) => sum + priceOf(l.productId) * l.qty, 0);

  // A quantity of 0 takes the product off the bill.
  const setQty = (productId: string, qty: number) =>
    setLines((current) => {
      const rest = current.some((l) => l.productId === productId)
        ? current.map((l) => (l.productId === productId ? { ...l, qty } : l))
        : [...current, { productId, qty }];
      return rest.filter((l) => l.qty > 0);
    });

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const no = await counterSale({ customer, phone, method, reference, lines });
      router.replace({ pathname: '/bill/[no]', params: { no } });
    } catch (problem) {
      const why = toStoreError(problem);
      setError(t(why.text, why.vars));
      setSaving(false);
    }
  };

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="New counter bill" />

        <SearchField value={query} onChangeText={setQuery} placeholder="Find a product to add" />
        {found.length > 0 ? (
          <View style={styles.chips}>
            {found.map((p) => (
              <Chip
                key={p.id}
                label={`${p.name} · ${rs(priceOf(p.id))}`}
                onPress={() => {
                  const now = lines.find((l) => l.productId === p.id)?.qty ?? 0;
                  setQty(p.id, Math.min(now + 1, stock[p.id] ?? 0));
                  setQuery('');
                }}
              />
            ))}
          </View>
        ) : null}
        {terms.length > 0 && found.length === 0 ? (
          <Txt variant="small" tone="muted">
            Nothing in stock with this name.
          </Txt>
        ) : null}

        <Card style={styles.gap}>
          {lines.length === 0 ? (
            <Txt variant="small" tone="muted">
              Add the products the customer is buying.
            </Txt>
          ) : null}
          {lines.map((l) => (
            <Row key={l.productId}>
              <View style={styles.fill}>
                <Txt variant="label">{findProduct(l.productId)?.name ?? l.productId}</Txt>
                <Txt variant="caption" tone="muted">
                  {rs(priceOf(l.productId) * l.qty)}
                </Txt>
              </View>
              <Stepper value={l.qty} min={0} max={stock[l.productId] ?? 0} onChange={(qty) => setQty(l.productId, qty)} />
            </Row>
          ))}
        </Card>

        <Txt variant="label">Paid with</Txt>
        <View style={styles.chips}>
          {paymentMethods.map((m) => (
            <Chip key={m} label={methodLabel[m]} selected={method === m} onPress={() => setMethod(m)} />
          ))}
        </View>
        {method === 'cash' ? null : (
          <Field label="Transaction code or note (optional)" maxLength={100} value={reference} onChangeText={setReference} />
        )}

        <Field label="Customer name (optional)" maxLength={120} value={customer} onChangeText={setCustomer} />
        <Field label="Phone (optional)" keyboardType="phone-pad" maxLength={20} value={phone} onChangeText={setPhone} />
      </Screen>

      <BottomBar>
        {error ? (
          <Txt variant="small" tone="danger" accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
        <AmountButton
          amount={rs(total)}
          label="Paid, make bill"
          disabled={lines.length === 0 || saving}
          onPress={() => void save()}
        />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  gap: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
