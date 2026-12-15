import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { DeliveryPhoto } from '@/components/delivery-photo';
import { OrderCosts } from '@/components/order-costs';
import { TransactionRow } from '@/components/transaction-row';
import { AppBar, BottomBar, Button, Card, Field, Pill, RadioRow, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import {
  balanceDue,
  billLabel,
  methodLabel,
  orderDiscount,
  orderPaid,
  orderSubtotal,
  orderTotal,
  paymentMethods,
  paymentState,
  paymentTone,
} from '@/lib/billing';
import { rs, when } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type PaymentMethod } from '@/lib/operations';
import { printBill } from '@/lib/print-bill';
import { toStoreError } from '@/lib/store/errors';

// One bill: what was sold, what was paid, and every transaction on it.
// From here an admin prints it, records a payment, or records a refund.
export default function BillScreen() {
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const { t } = useLanguage();
  const tokens = useTokens();
  const { findOrder, recordPayment, recordRefund } = useOperations();
  const order = findOrder(no);
  const [form, setForm] = useState<'payment' | 'refund' | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [amount, setAmount] = useState('');
  const [printError, setPrintError] = useState(false);
  const [restock, setRestock] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!order) {
    return (
      <Screen>
        <AppBar title="Bill" />
        <Txt variant="body">This order was not found.</Txt>
      </Screen>
    );
  }

  const state = paymentState(order);
  const paid = orderPaid(order);
  const due = balanceDue(order);
  const waiting = order.payments.some((p) => p.status === 'pending');
  const refund = Number(amount);
  // Everything back on the shelf: only when the customer returns the whole delivered order and gets all the money back.
  const canRestock = form === 'refund' && order.status === 'Delivered' && !order.restocked && refund === paid;
  const formOk = !saving && (form === 'payment' || (refund > 0 && refund <= paid));

  const open = (kind: 'payment' | 'refund') => {
    setForm(kind);
    setMethod(order.method);
    setReference('');
    setAmount(String(due < 0 ? -due : paid)); // what the store owes back, or everything that was paid
    setRestock(false);
    setError('');
  };

  // The form stays open until the server has it, so a refused payment or refund is never lost.
  const save = async () => {
    setSaving(true);
    setError('');
    try {
      if (form === 'payment') await recordPayment(order.no, method, reference);
      else await recordRefund(order.no, refund, method, reference, canRestock && restock);
      setForm(null);
    } catch (problem) {
      const why = toStoreError(problem);
      setError(t(why.text, why.vars));
    }
    setSaving(false);
  };

  const line = (label: string, value: string, strong = false) => (
    <Row key={label}>
      <Txt variant={strong ? 'label' : 'small'} tone={strong ? 'text' : 'muted'}>
        {label}
      </Txt>
      <Txt variant={strong ? 'label' : 'small'}>{value}</Txt>
    </Row>
  );

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title={order.billNo ? billLabel(order.billNo) : order.no} />

        <Card style={styles.gap}>
          <Row>
            <Txt variant="label" style={styles.fill}>
              {order.customer}
            </Txt>
            <Pill label={state} tone={paymentTone[state]} />
          </Row>
          <Txt variant="caption" tone="muted">
            {[order.no, when(order.billedAt ?? order.at), order.phone, order.address].filter((part) => part !== '').join(' · ')}
          </Txt>
          {order.billNo ? null : (
            <Txt variant="small" tone="muted">
              The bill number is given when the order is packed.
            </Txt>
          )}
        </Card>

        <Card style={styles.gap}>
          {order.items.map((i) => (
            <Row key={i.id}>
              <View style={styles.fill}>
                <Txt variant="small" tone={i.missing ? 'muted' : 'text'}>
                  {i.name}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {`${i.qty} × ${rs(i.price)} / ${i.unit}`}
                </Txt>
              </View>
              <Txt variant="small" tone={i.missing ? 'muted' : 'text'}>
                {i.missing ? 'Not charged' : rs(i.qty * i.price)}
              </Txt>
            </Row>
          ))}
          <OrderCosts subtotal={orderSubtotal(order)} discount={orderDiscount(order)} delivery={order.deliveryCharge} />
          {line('checkout.total', rs(orderTotal(order)), true)}
          {line('Paid', rs(paid))}
          {due > 0 ? line('Still to pay', rs(due), true) : null}
          {due < 0 ? line('To give back', rs(-due), true) : null}
        </Card>

        {order.restocked ? (
          <Txt variant="small" tone="muted">
            The items of this order went back into stock.
          </Txt>
        ) : null}

        {order.proof ? (
          <Card style={styles.gap}>
            <Txt variant="label">Delivered</Txt>
            <Txt variant="small" tone="muted">
              {t('Proof: {proof}', { proof: t(order.proof) })}
            </Txt>
            <DeliveryPhoto order={order} />
          </Card>
        ) : null}

        <Card>
          <Txt variant="label">Transactions</Txt>
          {order.payments.length === 0 ? (
            <Txt variant="small" tone="muted">
              No payments yet.
            </Txt>
          ) : null}
          {order.payments.map((p) => (
            <TransactionRow key={p.id} item={p} />
          ))}
          {waiting ? (
            <Txt variant="small" tone="muted">
              Check the waiting payment on the Payments screen first.
            </Txt>
          ) : null}
        </Card>

        {form ? (
          <Card style={styles.gap}>
            <Txt variant="label">{form === 'payment' ? t('Receive {amount}', { amount: rs(due) }) : 'Give money back'}</Txt>
            {form === 'refund' ? (
              <Field
                label="Amount (Rs.)"
                keyboardType="number-pad"
                value={amount}
                onChangeText={(v) => setAmount(v.replace(/[^0-9]/g, ''))}
                error={refund > paid ? 'A refund cannot be more than was received.' : undefined}
              />
            ) : null}
            {paymentMethods.map((m) => (
              <RadioRow key={m} label={methodLabel[m]} selected={method === m} onPress={() => setMethod(m)} />
            ))}
            <Field label="Transaction code or note (optional)" maxLength={100} value={reference} onChangeText={setReference} />
            {canRestock ? (
              <Row>
                <View style={styles.fill}>
                  <Txt variant="small">Put the items back in stock</Txt>
                  <Txt variant="caption" tone="muted">
                    The customer brought everything back.
                  </Txt>
                </View>
                <Switch
                  accessibilityLabel={t('Put the items back in stock')}
                  value={restock}
                  onValueChange={setRestock}
                  trackColor={{ false: tokens.backgroundSelected, true: tokens.primary }}
                  thumbColor={tokens.onPrimary}
                />
              </Row>
            ) : null}
            {error ? (
              <Txt variant="small" tone="danger" accessibilityRole="alert">
                {error}
              </Txt>
            ) : null}
            <Button
              label={form === 'payment' ? 'Payment received' : 'Save refund'}
              disabled={!formOk}
              loading={saving}
              onPress={() => void save()}
            />
            <Button label="Cancel" variant="ghost" onPress={() => setForm(null)} />
          </Card>
        ) : null}
      </Screen>

      {form ? null : (
        <BottomBar>
          {printError ? (
            <Txt variant="small" tone="danger" accessibilityRole="alert">
              The bill could not be printed. Try again.
            </Txt>
          ) : null}
          {due > 0 && !waiting ? <Button label="Record payment" icon="payment" onPress={() => open('payment')} /> : null}
          <Row>
            <Button
              label="Print or PDF"
              variant="secondary"
              style={styles.fill}
              onPress={() => {
                setPrintError(false);
                // On iOS, closing the print window also ends up here, so this is only a hint.
                printBill(order, t).catch(() => setPrintError(true));
              }}
            />
            {paid > 0 ? <Button label="Refund" variant="secondary" style={styles.fill} onPress={() => open('refund')} /> : null}
          </Row>
        </BottomBar>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  gap: { gap: 8 },
});
