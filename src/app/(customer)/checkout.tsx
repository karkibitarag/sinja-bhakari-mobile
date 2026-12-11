import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, BottomBar, Button, Card, Field, RadioRow, Row, Screen, Txt } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';

// Delivery details come from the account, so the customer only confirms them here.
export default function CheckoutScreen() {
  const router = useRouter();
  const { total, clear } = useCart();
  const [note, setNote] = useState('');

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Checkout" />

        <Card style={styles.card}>
          <Row>
            <Txt variant="caption" tone="muted">
              Delivering to
            </Txt>
            <Txt variant="label" tone="primary" onPress={() => router.navigate('/account')}>
              Change
            </Txt>
          </Row>
          <Txt variant="label">Sita Gurung · +977 98XXXXXXXX</Txt>
          <Txt variant="small">Ward 10, Kohalpur, Banke</Txt>
          <Txt variant="caption" tone="muted">
            Saved when you created your account
          </Txt>
        </Card>

        <Field
          label="Note for rider (optional)"
          placeholder="Gate colour, floor, etc."
          multiline
          value={note}
          onChangeText={setNote}
        />

        <Txt variant="label">Payment</Txt>
        <RadioRow
          label="Cash on delivery"
          description="Pay the rider when you receive the order"
          selected
        />
        <RadioRow
          label="Pay online"
          description="eSewa, Khalti, mobile banking or QR"
          selected={false}
          onPress={() => router.push('/payment')}
        />
      </Screen>

      <BottomBar>
        <Row>
          <View>
            <Txt variant="caption" tone="muted">
              Total
            </Txt>
            <Txt variant="h2" tone="primary">
              {rs(total)}
            </Txt>
          </View>
          <Button
            label="Place order"
            style={styles.place}
            onPress={() => {
              clear();
              router.push('/order-placed');
            }}
          />
        </Row>
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { gap: 4 },
  place: { minWidth: 160 },
});
