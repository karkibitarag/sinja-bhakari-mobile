import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ProductForm } from '@/components/product-form';
import { AppBar, Button, Card, Row, Screen, Txt } from '@/components/ui/kit';
import { useOperations } from '@/lib/operations';

// Change a product's details or photo, or hide it from customers.
export default function AdminProductScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { findProduct, priceOf, available, setAvailable, expiry, saveProduct } = useOperations();
  const product = findProduct(id);
  const on = available[id] ?? true;

  if (!product) {
    return (
      <Screen>
        <AppBar title="Product" />
        <Txt variant="body">This product was not found.</Txt>
      </Screen>
    );
  }

  return (
    <ProductForm
      header={<AppBar title={product.name} />}
      product={product}
      price={priceOf(id)}
      expiry={expiry[id]}
      saveLabel="Save changes"
      onSave={async (details) => {
        await saveProduct(id, details);
        router.back();
      }}
      footer={
        <Card>
          <Row>
            <View style={styles.grow}>
              <Txt variant="label">Show in shop</Txt>
              <Txt variant="caption" tone="muted">
                {on ? 'Customers can buy this' : 'Hidden from customers'}
              </Txt>
            </View>
            <Button label={on ? 'Hide' : 'Show'} variant="secondary" style={styles.toggle} onPress={() => setAvailable(id, !on)} />
          </Row>
        </Card>
      }
    />
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  toggle: { minHeight: 36, paddingHorizontal: 14 },
});
