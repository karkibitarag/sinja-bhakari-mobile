import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AmountButton, AppBar, Banner, BottomBar, Button, Card, Field, RadioRow, Row, Screen, Txt } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { orderLinesFrom, useOperations } from '@/lib/operations';
import { useLanguage } from '@/lib/language';
import { rs } from '@/lib/format';
import { useProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';

type Method = 'cod' | 'online';

// Delivery details come from the account, so the customer only confirms them here.
// One payment choice: cash on delivery places the order now; online goes to the payment screens.
export default function CheckoutScreen() {
  const router = useRouter();
  const { subtotal, discount, total, couponCode, applyCoupon, clearCoupon, substitute, setSubstitute, lines, clear, hasUnavailable } =
    useCart();
  const { placeOrder, priceOf, blocked } = useOperations();
  const { profile } = useProfile();
  const { role } = useSession();
  const { t: tr } = useLanguage();
  const [note, setNote] = useState('');
  const [method, setMethod] = useState<Method>('cod');
  const [codeInput, setCodeInput] = useState('');
  const [couponMessage, setCouponMessage] = useState('');

  const phone = `+977 ${profile.phone}`;
  const isBlocked = blocked[phone] ?? false;
  const cannotOrder = isBlocked || hasUnavailable || lines.length === 0;

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Checkout" />

        {isBlocked ? (
          <Banner title="Orders are paused for this account" tone="warning">
            Please call the store to continue. The team will help you.
          </Banner>
        ) : null}
        {hasUnavailable ? (
          <Banner title="Some items are not available" tone="warning">
            Go back to your cart and remove them to continue.
          </Banner>
        ) : null}

        <Card style={styles.card}>
          <Row>
            <Txt variant="caption" tone="muted">
              {tr('checkout.delivering')}
            </Txt>
            <Txt variant="label" tone="primary" onPress={() => router.navigate('/account')}>
              {tr('checkout.change')}
            </Txt>
          </Row>
          <Txt variant="label">{`${profile.name} · ${phone}`}</Txt>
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

        <Row style={styles.coupon}>
          <View style={styles.grow}>
            <Field
              label="Coupon code"
              placeholder="WELCOME10"
              autoCapitalize="characters"
              value={codeInput}
              onChangeText={(v) => setCodeInput(v.toUpperCase())}
            />
          </View>
          <Button
            label="Apply"
            variant="secondary"
            disabled={codeInput.trim() === ''}
            onPress={() => {
              const ok = applyCoupon(codeInput);
              setCouponMessage(ok ? 'Coupon applied.' : 'This coupon is not valid right now.');
            }}
          />
        </Row>
        {couponMessage ? <Txt variant="caption" tone={couponCode ? 'primary' : 'danger'}>{couponMessage}</Txt> : null}
        {couponCode ? (
          <Button
            label={`Remove ${couponCode}`}
            variant="ghost"
            onPress={() => {
              clearCoupon();
              setCouponMessage('');
            }}
          />
        ) : null}

        <Txt variant="label">If an item is out of stock</Txt>
        <RadioRow
          label="Replace it with a similar item"
          description="We pick a close match and you can refuse it at the door."
          selected={substitute === 'replace'}
          onPress={() => setSubstitute('replace')}
        />
        <RadioRow
          label="Call me first"
          description="We will not change anything until we have called you."
          selected={substitute === 'call'}
          onPress={() => setSubstitute('call')}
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
        {discount > 0 ? (
          <Row>
            <Txt variant="small" tone="muted">
              {tr('Item total')} {rs(subtotal)}
            </Txt>
            <Txt variant="small" tone="primary">
              {`− ${rs(discount)}`}
            </Txt>
          </Row>
        ) : null}
        <AmountButton
          amount={rs(total)}
            label={role === 'guest' ? 'Sign in to place order' : method === 'online' ? tr('checkout.payOnline') : tr('checkout.place')}
            disabled={cannotOrder}
            onPress={() => {
              if (role === 'guest') {
                router.push({ pathname: '/sign-in', params: { next: '/checkout' } });
                return;
              }
              if (method === 'online') {
                router.push('/payment');
                return;
              }
              const no = placeOrder({
                customer: profile.name,
                phone,
                address: profile.address,
                note,
                paidOnline: false,
                discount,
                couponCode: couponCode ?? undefined,
                substitute,
                lines: orderLinesFrom(lines, priceOf),
              });
              clear();
              router.push({ pathname: '/order-placed', params: { no } });
            }}
          />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { gap: 4 },
  grow: { flex: 1 },
  coupon: { alignItems: 'flex-end' },
});
