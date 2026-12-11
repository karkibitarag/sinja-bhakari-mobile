import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, BottomBar, Button, Card, Field, RadioRow, Row, Screen, Txt } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { useLanguage } from '@/lib/language';
import { rs } from '@/lib/format';
import { useProfile } from '@/lib/profile';

type Method = 'cod' | 'online';

// Delivery details come from the account, so the customer only confirms them here.
// One payment choice: cash on delivery places the order now; online goes to the payment screens.
export default function CheckoutScreen() {
  const router = useRouter();
  const { total, clear } = useCart();
  const { profile } = useProfile();
  const { t: tr } = useLanguage();
  const [note, setNote] = useState('');
  const [method, setMethod] = useState<Method>('cod');

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Checkout" />

        <Card style={styles.card}>
          <Row>
            <Txt variant="caption" tone="muted">
              {tr('checkout.delivering')}
            </Txt>
            <Txt variant="label" tone="primary" onPress={() => router.navigate('/account')}>
              {tr('checkout.change')}
            </Txt>
          </Row>
          <Txt variant="label">{`${profile.name} · +977 ${profile.phone}`}</Txt>
          <Txt variant="small">{profile.address}</Txt>
          <Txt variant="caption" tone="muted">
            Saved when you created your account
          </Txt>
        </Card>

        <Field
          label={tr('checkout.rider')}
          placeholder="Gate colour, floor, etc."
          multiline
          value={note}
          onChangeText={setNote}
        />

        <Txt variant="label">{tr('checkout.payment')}</Txt>
        <RadioRow
          label={tr('checkout.cod')}
          description={tr('checkout.codDesc')}
          selected={method === 'cod'}
          onPress={() => setMethod('cod')}
        />
        <RadioRow
          label={tr('checkout.online')}
          description={tr('checkout.onlineDesc')}
          selected={method === 'online'}
          onPress={() => setMethod('online')}
        />
      </Screen>

      <BottomBar>
        <Row>
          <View>
            <Txt variant="caption" tone="muted">
              {tr('checkout.total')}
            </Txt>
            <Txt variant="h2" tone="primary">
              {rs(total)}
            </Txt>
          </View>
          <Button
            label={method === 'online' ? tr('checkout.payOnline') : tr('checkout.place')}
            style={styles.place}
            onPress={() => {
              if (method === 'online') {
                router.push('/payment');
                return;
              }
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
