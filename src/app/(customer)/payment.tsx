import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AmountButton, AppBar, Banner, BottomBar, Card, Field, RadioRow, Screen, Txt } from '@/components/ui/kit';
import { STORE_ACCOUNTS, STORE_NAME } from '@/constants/store';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { useProfile } from '@/lib/profile';
import { toStoreError } from '@/lib/store/errors';
import { isAutomatic } from '@/lib/store/rules';
import { payWithWallet } from '@/lib/wallet';

type Online = keyof typeof STORE_ACCOUNTS;

const methods: { value: Online; label: string; description: string }[] = [
  { value: 'esewa', label: 'eSewa wallet', description: 'Pay from your eSewa balance' },
  { value: 'khalti', label: 'Khalti wallet', description: 'Pay from your Khalti balance' },
  { value: 'banking', label: 'Mobile banking or QR', description: 'Pay from your bank app' },
];

// Online payment (cash on delivery is chosen on the checkout screen):
//   1. the customer sends the money to the store in their own wallet or bank app
//   2. they type the transaction code here, which places the order with the payment "To check"
//   3. an admin finds the money in the store's account and marks it received (Admin > Payments)
// When an admin has switched on a wallet under "Store rules", there is no code: the order is placed, the wallet
// opens, and the wallet itself tells our server that the money arrived (src/lib/wallet.ts).
export default function PaymentScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { total, toMinimum, lines, couponCode, substitute, note, clear } = useCart();
  const { placeOrder, rules, startWallet, checkWallets } = useOperations();
  const { profile } = useProfile();
  const [method, setMethod] = useState<Online>('esewa');
  const [reference, setReference] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const automatic = isAutomatic(rules, method);

  const place = async () => {
    setPlacing(true);
    setError('');
    try {
      const no = await placeOrder({
        customer: profile.name,
        phone: `+977 ${profile.phone}`,
        address: profile.address,
        note,
        method,
        reference: automatic ? '' : reference,
        couponCode: couponCode ?? undefined,
        substitute,
        lines,
      });
      if (isAutomatic(rules, method)) {
        // The order is safe now. If paying does not work, it can be tried again from the order itself.
        clear();
        await payWithWallet(no, method, { startWallet, checkWallets }).catch(() => {});
      }
      router.replace({ pathname: '/order-placed', params: { no } });
      clear();
    } catch (problem) {
      const why = toStoreError(problem);
      setError(t(why.text, why.vars));
      setPlacing(false);
    }
  };

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Pay online" />

        <Txt variant="label">Pay with</Txt>
        {methods.map((m) => (
          <RadioRow
            key={m.value}
            label={m.label}
            description={m.description}
            selected={method === m.value}
            onPress={() => setMethod(m.value)}
          />
        ))}

        {automatic ? (
          <Banner title="Pay in your wallet">
            We open your wallet and bring you back when you have paid. You do not need to type a code.
          </Banner>
        ) : (
          <>
            <Card style={styles.card}>
              <Txt variant="small" tone="muted">
                {t('Send {amount} to {store}', { amount: rs(total), store: STORE_NAME })}
              </Txt>
              <Txt variant="label" selectable>
                {STORE_ACCOUNTS[method]}
              </Txt>
            </Card>

            <Field
              label="Transaction code"
              hint="You see it in your wallet or bank app after you pay"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={100}
              value={reference}
              onChangeText={setReference}
            />
          </>
        )}

        <Banner>We never ask for your wallet PIN or bank password. We check each payment before it counts as paid.</Banner>
      </Screen>

      <BottomBar>
        {error ? (
          <Txt variant="small" tone="danger" accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
        <AmountButton
          amount={rs(total)}
          label={automatic ? 'Order and pay' : 'I have paid'}
          disabled={placing || lines.length === 0 || toMinimum > 0 || (!automatic && reference.trim().length < 4)}
          onPress={() => void place()}
        />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { gap: 4 },
});
