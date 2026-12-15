import { useEffect, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { TransactionRow } from '@/components/transaction-row';
import { AppBar, Button, Card, Chip, Row, Segmented, Txt, useTokens } from '@/components/ui/kit';
import { allTransactions, cashToCollect, moneySummary } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type Transaction } from '@/lib/operations';
import { toStoreError } from '@/lib/store/errors';

// Payments: every transaction, with the totals for the days chosen at the top.
//   To check   the customer sent money online. Find it in the store's account, then say if it arrived.
//   Received   cash from riders and the counter, and online payments that were checked
//   Refund     money given back
// Tap a transaction to open its bill, where payments and refunds are added.

type Period = 'today' | 'week' | 'month' | 'all';
const days: Record<Period, number> = { today: 0, week: 6, month: 29, all: 0 };

type Filter = 'All' | 'To check' | 'Received' | 'Refunds' | 'Not received';
const keep: Record<Filter, (t: Transaction) => boolean> = {
  All: () => true,
  'To check': (t) => t.status === 'pending',
  Received: (t) => t.kind === 'payment' && t.status === 'paid',
  Refunds: (t) => t.kind === 'refund',
  'Not received': (t) => t.status === 'failed',
};

// Midnight at the start of the period, on this phone's clock.
function startOf(period: Period): string {
  if (period === 'all') return '';
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days[period]);
  return date.toISOString();
}

export default function PaymentsScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { orders, findOrder, settlePayment, checkWallets, rules } = useOperations();
  const [period, setPeriod] = useState<Period>('today');
  const [filter, setFilter] = useState<Filter>('All');
  const [refusing, setRefusing] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null); // the payment being saved
  const [failed, setFailed] = useState<{ id: string; text: string } | null>(null);

  // Waits for the server. If it is refused, the reason shows on that payment's card.
  const settle = async (id: string, received: boolean) => {
    setBusy(id);
    setFailed(null);
    try {
      await settlePayment(id, received);
      setRefusing(null);
    } catch (problem) {
      const why = toStoreError(problem);
      setFailed({ id, text: tl(why.text, why.vars) });
    }
    setBusy(null);
  };

  // Wallet payments confirm themselves. This also asks about customers who paid but never came back to the app.
  const automatic = rules.autoEsewa || rules.autoKhalti;
  useEffect(() => {
    if (automatic) void checkWallets();
    // Once, when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [automatic]);

  const all = allTransactions(orders);
  const from = startOf(period);
  // ISO times can end in Z or +00:00, so compare them as moments, not as text.
  const inPeriod = all.filter((p) => from === '' || Date.parse(p.at) >= Date.parse(from));
  const sums = moneySummary(inPeriod);
  // A payment to check is never hidden by the dates: it needs someone to look at it.
  const list = filter === 'To check' ? all.filter(keep[filter]) : inPeriod.filter(keep[filter]);
  const toCheck = all.filter(keep['To check']).length;
  const withRiders = orders
    .filter((o) => o.status === 'Packed' || o.status === 'Out for delivery')
    .reduce((sum, o) => sum + cashToCollect(o), 0);

  const totals: [string, number][] = [
    ['Received', sums.received],
    ['Refunds', sums.refunded],
    ['Kept', sums.net],
    ['Cash riders will collect', withRiders],
  ];

  return (
    <View style={[styles.fill, { backgroundColor: t.background }]}>
      <AppBar title="Payments" showBack={false} />
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.head}>
            <Segmented<Period>
              value={period}
              options={[
                { label: 'Today', value: 'today' },
                { label: '7 days', value: 'week' },
                { label: '30 days', value: 'month' },
                { label: 'All', value: 'all' },
              ]}
              onChange={setPeriod}
            />
            <Card style={styles.totals}>
              {totals.map(([label, amount]) => (
                <Row key={label}>
                  <Txt variant="small" tone="muted">
                    {label}
                  </Txt>
                  <Txt variant="label">{rs(amount)}</Txt>
                </Row>
              ))}
            </Card>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {(Object.keys(keep) as Filter[]).map((f) => (
                <Chip
                  key={f}
                  label={f === 'To check' && toCheck > 0 ? `${tl(f)} (${toCheck})` : f}
                  selected={filter === f}
                  onPress={() => setFilter(f)}
                />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <Txt variant="small" tone="muted">
            No payments here.
          </Txt>
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <TransactionRow
              item={item}
              customer={findOrder(item.orderNo)?.customer}
              onPress={() => router.push({ pathname: '/bill/[no]', params: { no: item.orderNo } })}
            />
            {failed?.id === item.id ? (
              <Txt variant="small" tone="danger" accessibilityRole="alert">
                {failed.text}
              </Txt>
            ) : null}
            {item.status !== 'pending' ? null : refusing === item.id ? (
              <View style={styles.ask}>
                <Txt variant="small">The payment is not in the store account? The customer will then owe this amount again.</Txt>
                <Row>
                  <Button
                    label="Not received"
                    variant="danger"
                    style={styles.fill}
                    loading={busy === item.id}
                    onPress={() => void settle(item.id, false)}
                  />
                  <Button label="Keep" variant="ghost" onPress={() => setRefusing(null)} />
                </Row>
              </View>
            ) : (
              <Row>
                <Button
                  label="Received"
                  icon="check"
                  style={styles.fill}
                  loading={busy === item.id}
                  disabled={busy !== null}
                  onPress={() => void settle(item.id, true)}
                />
                <Button
                  label="Not received"
                  variant="secondary"
                  style={styles.fill}
                  disabled={busy !== null}
                  onPress={() => setRefusing(item.id)}
                />
              </Row>
            )}
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 10 },
  head: { gap: 12, paddingBottom: 4 },
  totals: { gap: 8 },
  chips: { gap: 8 },
  card: { paddingVertical: 6, gap: 8 },
  ask: { gap: 8 },
});
