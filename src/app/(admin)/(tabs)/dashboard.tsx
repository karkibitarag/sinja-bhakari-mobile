import { ScrollView, StyleSheet, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

import { NoticeBell } from '@/components/notices';
import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { TransactionRow } from '@/components/transaction-row';
import { allTransactions, cashToCollect, moneySummary, orderTotal, paymentState } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { STORE_NAME } from '@/constants/store';
import { EXPIRY_WARNING_DAYS, LOW_STOCK, useOperations } from '@/lib/operations';

type PillTone = 'primary' | 'neutral' | 'warning' | 'danger';

// The first screen of the admin area: today's money, what needs attention, the latest transactions and orders.
export default function DashboardScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { products, orders, findOrder, stock, expiry, available, bulkRequests } = useOperations();
  const go = (path: string) => router.push(path as never);

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
  const transactions = allTransactions(orders);
  const money = moneySummary(transactions.filter((p) => isToday(p.at)));
  const toCheck = transactions.filter((p) => p.status === 'pending');

  const kpis: { label: string; value: string; icon: IconName }[] = [
    { icon: 'orders', label: 'Orders today', value: String(orders.filter((o) => isToday(o.at)).length) },
    { icon: 'payment', label: 'Received today', value: rs(money.received) },
    {
      icon: 'delivery',
      label: 'Cash to collect',
      value: rs(
        orders
          .filter((o) => o.status === 'Packed' || o.status === 'Out for delivery')
          .reduce((sum, o) => sum + cashToCollect(o), 0),
      ),
    },
    { icon: 'check', label: 'Payments to check', value: rs(toCheck.reduce((sum, p) => sum + p.amount, 0)) },
  ];

  // Only what customers can see: a hidden or unlicensed product running low needs no action.
  const shopProducts = products.filter((p) => !p.licensePending && available[p.id] !== false);
  const expiringCount = shopProducts.filter((p) => {
    const date = expiry[p.id];
    if (!date) return false;
    return (new Date(date).getTime() - Date.now()) / 86400000 <= EXPIRY_WARNING_DAYS;
  }).length;

  const attention: { label: string; count: number; tone: PillTone; to: string }[] = [
    { label: 'Payments to check', count: toCheck.length, tone: 'warning', to: '/payments' },
    {
      label: 'Refunds to give',
      count: orders.filter((o) => paymentState(o) === 'Refund due').length,
      tone: 'danger',
      to: '/all-orders?show=Refund%20due',
    },
    { label: 'New orders to pack', count: orders.filter((o) => o.status === 'New').length, tone: 'primary', to: '/all-orders?show=New' },
    {
      label: 'Missing items reported',
      count: orders.filter((o) => o.items.some((i) => i.missing)).length,
      tone: 'danger',
      to: '/all-orders?show=Missing%20items',
    },
    { label: 'Failed deliveries', count: orders.filter((o) => o.status === 'Failed').length, tone: 'danger', to: '/all-orders?show=Failed' },
    { label: 'Low stock', count: shopProducts.filter((p) => (stock[p.id] ?? 0) <= LOW_STOCK).length, tone: 'warning', to: '/products' },
    { label: 'Expiring soon', count: expiringCount, tone: 'warning', to: '/products' },
    { label: 'Bulk and event requests', count: bulkRequests.length, tone: 'neutral', to: '/bulk' },
  ];

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Txt variant="caption" tone="muted">
          {STORE_NAME} · {today}
        </Txt>
        <Row>
          <Txt variant="h1">Dashboard</Txt>
          <NoticeBell />
        </Row>
      </View>

      <View style={styles.kpis}>
        {kpis.map((k) => (
          <Card key={k.label} style={styles.kpi}>
            <View style={styles.kpiHead}>
              <Icon name={k.icon} size={18} color={t.primaryText} />
              <Txt variant="caption" tone="muted" style={styles.grow}>
                {k.label}
              </Txt>
            </View>
            <Txt variant="h2">{k.value}</Txt>
          </Card>
        ))}
      </View>

      <Card style={styles.section}>
        <Txt variant="label">Needs attention</Txt>
        {attention.map((item) => (
          <Pressable key={item.label} accessibilityRole="button" onPress={() => go(item.to)} style={styles.row}>
            <Row>
              <Txt variant="small" style={styles.grow}>
                {item.label}
              </Txt>
              <Pill label={String(item.count)} tone={item.count > 0 ? item.tone : 'neutral'} />
              <Icon name="chevron" size={18} color={t.textSecondary} />
            </Row>
          </Pressable>
        ))}
      </Card>

      <Card style={styles.section}>
        <Txt variant="label">Latest transactions</Txt>
        {transactions.slice(0, 5).map((p) => (
          <TransactionRow
            key={p.id}
            item={p}
            customer={findOrder(p.orderNo)?.customer}
            onPress={() => router.push({ pathname: '/bill/[no]', params: { no: p.orderNo } })}
          />
        ))}
        <Row>
          <Button label="All payments" variant="secondary" style={styles.grow} onPress={() => go('/payments')} />
          <Button label="New bill" icon="add" style={styles.grow} onPress={() => go('/new-bill')} />
        </Row>
      </Card>

      <Card style={styles.section}>
        <Txt variant="label">Latest orders</Txt>
        {orders.slice(0, 5).map((o) => (
          <Pressable key={o.no} accessibilityRole="button" onPress={() => go('/all-orders')} style={styles.row}>
            <Row>
              <View style={styles.grow}>
                <Txt variant="small">
                  {`${o.no} · ${tl(o.customer)}`}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {`${rs(orderTotal(o))} · ${tl(paymentState(o))}`}
                </Txt>
              </View>
              <Pill label={o.status} tone={o.status === 'Failed' ? 'danger' : o.status === 'Cancelled' ? 'neutral' : 'primary'} />
            </Row>
          </Pressable>
        ))}
        <Button label="All orders" variant="secondary" onPress={() => go('/all-orders')} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 14 },
  header: { gap: 2 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  kpi: { width: '48%', gap: 6 },
  kpiHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  section: { gap: 8 },
  row: { paddingVertical: 6 },
  grow: { flex: 1 },
});
