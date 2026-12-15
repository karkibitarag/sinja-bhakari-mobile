import { ScrollView, StyleSheet, View } from 'react-native';

import { AppBar, Card, Row, Txt, useTokens } from '@/components/ui/kit';
import { allTransactions, methodLabel, moneySummary, orderTotal, paymentMethods } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useOperations, type Order } from '@/lib/operations';

// Sales, money by payment method, deliveries, best sellers and stock changes, for the orders on this phone
// (live, the newest 500).
export default function AdminReportsScreen() {
  const t = useTokens();
  const { orders, log } = useOperations();

  const delivered = orders.filter((o) => o.status === 'Delivered');
  // Money given back on a delivered order is not a sale: a full refund takes the whole order out.
  const refundedOn = (o: Order) => moneySummary(o.payments).refunded;
  const kept = (o: Order) => Math.max(0, orderTotal(o) - refundedOn(o));
  const sales = delivered.reduce((sum, o) => sum + kept(o), 0);
  const transactions = allTransactions(orders);
  const cancelled = orders.filter((o) => o.status === 'Cancelled').length;
  const failed = orders.filter((o) => o.status === 'Failed').length;
  const missing = orders.filter((o) => o.items.some((i) => i.missing)).length;
  const deliveredRate = orders.length ? Math.round((delivered.length / orders.length) * 100) : 0;

  const byProduct = new Map<string, number>();
  for (const o of delivered) {
    // A refund cannot be tied to one item, so each item keeps its share of what the store kept.
    const total = orderTotal(o);
    const share = total > 0 ? kept(o) / total : 0;
    for (const item of o.items.filter((i) => !i.missing)) {
      byProduct.set(item.name, (byProduct.get(item.name) ?? 0) + Math.round(item.qty * item.price * share));
    }
  }
  const top = [...byProduct.entries()].filter(([, amount]) => amount > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const rows: [string, string][] = [
    ['Sales (delivered, less refunds)', rs(sales)],
    // Received less refunds, for each way of paying
    ...paymentMethods.map((m): [string, string] => [
      methodLabel[m],
      rs(moneySummary(transactions.filter((t) => t.method === m)).net),
    ]),
    ['Orders', String(orders.length)],
    ['Delivered', `${delivered.length} (${deliveredRate}%)`],
    ['Cancelled', String(cancelled)],
    ['Failed deliveries', String(failed)],
    ['Orders with missing items', String(missing)],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <AppBar title="Reports" />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Txt variant="label">Summary</Txt>
          {rows.map(([label, value]) => (
            <Row key={label}>
              <Txt variant="small" tone="muted">
                {label}
              </Txt>
              <Txt variant="label">{value}</Txt>
            </Row>
          ))}
        </Card>

        <Card style={styles.card}>
          <Txt variant="label">Top products by sales</Txt>
          {top.length === 0 ? <Txt variant="small" tone="muted">No delivered orders yet.</Txt> : null}
          {top.map(([name, amount]) => (
            <Row key={name}>
              <Txt variant="small" style={styles.grow}>
                {name}
              </Txt>
              <Txt variant="label">{rs(amount)}</Txt>
            </Row>
          ))}
        </Card>

        <Card style={styles.card}>
          <Txt variant="label">Stock changes</Txt>
          {log.length === 0 ? <Txt variant="small" tone="muted">No stock changes yet.</Txt> : null}
          {log.slice(0, 20).map((entry) => {
            const change = entry.after - entry.before;
            return (
              <View key={entry.id} style={styles.logRow}>
                <Row>
                  <Txt variant="small" style={styles.grow}>
                    {entry.productName}
                  </Txt>
                  <Txt variant="label" tone={change < 0 ? 'danger' : 'primary'}>
                    {change > 0 ? `+${change}` : `${change}`}
                  </Txt>
                </Row>
                <Txt variant="caption" tone="muted">
                  {entry.before} to {entry.after} · {entry.reason} · {entry.at}
                </Txt>
              </View>
            );
          })}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { gap: 8 },
  grow: { flex: 1 },
  logRow: { gap: 2, paddingVertical: 4 },
});
