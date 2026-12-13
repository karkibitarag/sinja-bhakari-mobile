import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { OrderCosts, StoreRulesNotice } from '@/components/order-costs';
import { AmountButton, AppBar, Banner, BottomBar, Button, Card, Field, RadioRow, Row, Screen, Txt } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { useOperations } from '@/lib/operations';
import { useLanguage } from '@/lib/language';
import { rs } from '@/lib/format';
import { isComplete, useProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { isOpen } from '@/lib/store/rules';

type Method = 'cod' | 'online';

// Delivery details come from the account, so the customer only confirms them here.
// One payment choice: cash on delivery places the order now; online goes to the payment screens.
export default function CheckoutScreen() {
  const router = useRouter();
  const { subtotal, discount, delivery, total, toMinimum, couponCode, applyCoupon, clearCoupon, substitute, setSubstitute, note, setNote, lines, clear, hasUnavailable } =
    useCart();
  const { placeOrder, blocked, rules } = useOperations();
  const { profile } = useProfile();
  const { role, account } = useSession();
  const { t: tr } = useLanguage();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<Method>('cod');
  const [codeInput, setCodeInput] = useState('');
  const [couponMessage, setCouponMessage] = useState('');

  const phone = `+977 ${profile.phone}`;
  const guest = role === 'guest';
  const isBlocked = !guest && (account?.blocked ?? blocked[phone] ?? false);
  const needsDetails = !guest && !isComplete(profile);
  const closed = !rules.ordersWhenClosed && !isOpen(rules);
  const cannotOrder = isBlocked || hasUnavailable || needsDetails || lines.length === 0 || toMinimum > 0 || closed;

  // Guests sign in first and come back here. Paying online has one more screen. Cash is placed now.
  const next = async () => {
    if (guest) return router.push({ pathname: '/sign-in', params: { next: '/checkout' } });
    if (method === 'online') return router.push('/payment');
    setPlacing(true);
    setError('');
    try {
      const no = await placeOrder({
        customer: profile.name,
        phone,
        address: profile.address,
        note,
        method: 'cash',
        couponCode: couponCode ?? undefined,
        substitute,
        lines,
      });
      router.replace({ pathname: '/order-placed', params: { no } });
      clear();
    } catch (problem) {
      const why = toStoreError(problem);
      setError(tr(why.text, why.vars));
      setPlacing(false);
    }
  };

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

        <StoreRulesNotice />

        <Card style={styles.card}>
          <Row>
            <Txt variant="caption" tone="muted">
              {tr('checkout.delivering')}
            </Txt>
            {guest ? null : (
              <Txt variant="label" tone="primary" onPress={() => router.navigate('/account')}>
                {tr('checkout.change')}
              </Txt>
            )}
          </Row>
          {guest ? (
            <Txt variant="small">Sign in to add your delivery address.</Txt>
          ) : needsDetails ? (
            <Txt variant="small" tone="danger">
              Add your name, mobile number and address in Account first.
            </Txt>
          ) : (
            <>
              <Txt variant="label">{`${profile.name} · ${phone}`}</Txt>
              <Txt variant="small">{profile.address}</Txt>
            </>
          )}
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
        <OrderCosts subtotal={subtotal} discount={discount} delivery={delivery} showFree={rules.deliveryCharge > 0} />
        {error ? (
          <Txt variant="small" tone="danger" accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
        <AmountButton
          amount={rs(total)}
          label={guest ? 'Sign in to place order' : method === 'online' ? 'checkout.payOnline' : 'checkout.place'}
          disabled={cannotOrder || placing}
          onPress={() => void next()}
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
