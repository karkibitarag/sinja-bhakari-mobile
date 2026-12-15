import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, BottomBar, Button, Card, Field, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type StoreRules } from '@/lib/operations';
import { toStoreError } from '@/lib/store/errors';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const digits = (text: string) => text.replace(/[^0-9]/g, '');
const shown = (amount: number) => (amount > 0 ? String(amount) : ''); // an empty field means "none"

// The store's own rules: delivery charge, smallest order, opening hours, and wallets that confirm by themselves.
// Saving changes them for every customer at once. Orders already placed keep the charge they were placed with.
//
// The form starts from the rules on the server. Until they have arrived it is not shown at all: a form filled
// from the empty defaults would save zeros over the store's real rules.
export default function StoreRulesScreen() {
  const { rules, rulesLoaded, refresh } = useOperations();
  const [retrying, setRetrying] = useState(false);

  if (!rulesLoaded) {
    return (
      <Screen>
        <AppBar title="Store rules" />
        <Txt variant="small" tone="muted">
          Loading the store rules. If this takes long, check the connection and try again.
        </Txt>
        <Button
          label="Try again"
          variant="secondary"
          loading={retrying}
          onPress={() => {
            setRetrying(true);
            void refresh().finally(() => setRetrying(false));
          }}
        />
      </Screen>
    );
  }
  return <RulesForm saved={rules} />;
}

function RulesForm({ saved: rules }: { saved: StoreRules }) {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { saveRules } = useOperations();
  const [draft, setDraft] = useState<StoreRules>(rules);
  const [hours, setHours] = useState(rules.opensAt !== '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (change: Partial<StoreRules>) => setDraft((now) => ({ ...now, ...change }));

  const hoursOk = !hours || (TIME.test(draft.opensAt) && TIME.test(draft.closesAt) && draft.opensAt !== draft.closesAt);
  const chargeOk = draft.deliveryCharge <= 10000;

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await saveRules(hours ? draft : { ...draft, opensAt: '', closesAt: '', ordersWhenClosed: true });
      router.back();
    } catch (problem) {
      const why = toStoreError(problem);
      setError(tl(why.text, why.vars));
      setSaving(false);
    }
  };

  const amount = (label: string, hint: string, key: 'deliveryCharge' | 'freeDeliveryFrom' | 'minimumOrder') => (
    <Field
      label={label}
      hint={hint}
      prefix="Rs."
      placeholder="0"
      keyboardType="number-pad"
      maxLength={6}
      value={shown(draft[key])}
      onChangeText={(v) => set({ [key]: Number(digits(v)) })}
    />
  );

  const choice = (label: string, detail: string, value: boolean, onChange: (on: boolean) => void) => (
    <Row style={styles.choice}>
      <View style={styles.fill}>
        <Txt variant="small">{label}</Txt>
        <Txt variant="caption" tone="muted">
          {detail}
        </Txt>
      </View>
      <Switch
        accessibilityLabel={tl(label)}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: t.backgroundSelected, true: t.primary }}
        thumbColor={t.onPrimary}
      />
    </Row>
  );

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Store rules" />

        <Card style={styles.card}>
          <Txt variant="label">Delivery</Txt>
          {amount('Delivery charge', 'Added to every order in the app. Leave empty for free delivery.', 'deliveryCharge')}
          {amount('Free delivery from', 'For orders of this amount or more. Leave empty for never.', 'freeDeliveryFrom')}
          {amount('Smallest order', 'Counted before any coupon. Leave empty for no limit.', 'minimumOrder')}
          {draft.freeDeliveryFrom > 0 && draft.deliveryCharge > 0 ? (
            <Txt variant="caption" tone="muted">
              {tl('An order of {less} pays {charge} for delivery. An order of {from} pays nothing.', {
                less: rs(draft.freeDeliveryFrom - 1),
                charge: rs(draft.deliveryCharge),
                from: rs(draft.freeDeliveryFrom),
              })}
            </Txt>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Txt variant="label">Opening hours</Txt>
          {choice('The store has opening hours', 'Off means customers can order at any time.', hours, setHours)}
          {hours ? (
            <>
              <Row style={styles.top}>
                <View style={styles.fill}>
                  <Field label="Opens" placeholder="07:00" maxLength={5} value={draft.opensAt} onChangeText={(opensAt) => set({ opensAt })} />
                </View>
                <View style={styles.fill}>
                  <Field label="Closes" placeholder="20:00" maxLength={5} value={draft.closesAt} onChangeText={(closesAt) => set({ closesAt })} />
                </View>
              </Row>
              <Txt variant="caption" tone={hoursOk ? 'muted' : 'danger'}>
                Nepal time, with 24 hours: 07:00 and 20:00.
              </Txt>
              {choice(
                'Take orders while closed',
                'Customers are told that you will deliver after opening.',
                draft.ordersWhenClosed,
                (ordersWhenClosed) => set({ ordersWhenClosed }),
              )}
            </>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Txt variant="label">Automatic wallet payments</Txt>
          <Txt variant="small" tone="muted">
            The wallet tells the store that the money arrived, so nobody checks a code. This needs a merchant account.
          </Txt>
          {choice('eSewa', 'Off means customers type a transaction code.', draft.autoEsewa, (autoEsewa) => set({ autoEsewa }))}
          {choice('Khalti', 'Off means customers type a transaction code.', draft.autoKhalti, (autoKhalti) => set({ autoKhalti }))}
        </Card>
      </Screen>

      <BottomBar>
        {error ? (
          <Txt variant="small" tone="danger" accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
        {chargeOk ? null : (
          <Txt variant="small" tone="danger">
            The delivery charge can be at most Rs. 10,000.
          </Txt>
        )}
        <Button label="Save rules" disabled={!hoursOk || !chargeOk} loading={saving} onPress={() => void save()} />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { gap: 12 },
  choice: { gap: 12 },
  top: { alignItems: 'flex-start', gap: 12 },
});
