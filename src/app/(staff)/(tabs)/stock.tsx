import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { products } from '@/data/mock';
import { useSession } from '@/lib/session';
import { rs } from '@/lib/format';

export default function StaffStockScreen() {
  const router = useRouter();
  const t = useTokens();
  const { signOut } = useSession();

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Row>
        <Txt variant="h1">Stock</Txt>
        <Button label="Sign out" variant="danger" style={styles.signOut} onPress={signOut} />
      </Row>

      {products.map((product) => (
        <Card key={product.id}>
          <Row>
            <View style={styles.info}>
              <Txt variant="label">{product.name}</Txt>
              <Txt variant="caption" tone="muted">
                {product.stock} left · {rs(product.price)}
              </Txt>
            </View>
            {product.stock <= 3 ? <Pill label="Low" tone="warning" /> : null}
            <Button
              label="Adjust"
              variant="secondary"
              style={styles.adjust}
              onPress={() => router.push({ pathname: '/stock/[id]', params: { id: product.id } })}
            />
          </Row>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  signOut: { minHeight: 36, paddingHorizontal: 8, borderWidth: 0 },
  info: { flex: 1, gap: 2 },
  adjust: { minHeight: 36, paddingHorizontal: 12 },
});
