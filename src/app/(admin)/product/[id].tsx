import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, BottomBar, Button, Card, Field, Row, Screen, Txt } from '@/components/ui/kit';
import { findProduct } from '@/data/mock';
import { useOperations } from '@/lib/operations';

export default function AdminProductScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(id);
  const { prices, available, setPrice, setAvailable, expiry, setExpiry } = useOperations();
  const [expiryText, setExpiryText] = useState(expiry[id] ?? '');
  const expiryValid = expiryText === '' || /^\d{4}-\d{2}-\d{2}$/.test(expiryText);
  const [price, setPriceText] = useState(String(prices[id] ?? product?.price ?? ''));
  const on = available[id] ?? true;

  if (!product) {
    return (
      <Screen>
        <AppBar title="Product" />
        <Txt variant="body">This product was not found.</Txt>
      </Screen>
    );
  }

  const parsed = Number(price);
  const valid = Number.isFinite(parsed) && parsed > 0;

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title={product.name} />
        <Field
          label={`Price per ${product.unit} (Rs.)`}
          value={price}
          onChangeText={(text) => setPriceText(text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
        <Field
          label="Expiry date (YYYY-MM-DD, optional)"
          value={expiryText}
          onChangeText={setExpiryText}
          placeholder="2026-12-31"
          error={expiryValid ? undefined : 'Use the form 2026-12-31'}
        />
        <Card>
          <Row>
            <View style={styles.grow}>
              <Txt variant="label">Show in shop</Txt>
              <Txt variant="caption" tone="muted">
                {on ? 'Customers can buy this' : 'Hidden from customers'}
              </Txt>
            </View>
            <Button
              label={on ? 'Hide' : 'Show'}
              variant="secondary"
              style={styles.toggle}
              onPress={() => setAvailable(id, !on)}
            />
          </Row>
        </Card>
      </Screen>
      <BottomBar>
        <Button
          label="Save price"
          disabled={!valid || !expiryValid}
          onPress={() => {
            setPrice(id, parsed);
            setExpiry(id, expiryText);
            router.back();
          }}
        />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flex: 1 },
  toggle: { minHeight: 36, paddingHorizontal: 14 },
});
