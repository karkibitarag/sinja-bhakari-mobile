import { ScrollView, StyleSheet, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { products } from '@/data/mock';
import { rs } from '@/lib/format';
import { STORE_NAME } from '@/constants/store';
import { EXPIRY_WARNING_DAYS, LOW_STOCK, orderTotal, useOperations, type Order } from '@/lib/operations';

type PillTone = 'primary' | 'neutral' | 'warning' | 'danger';

// The first screen of the admin area: today's numbers, what needs attention, and the latest orders.
export default function DashboardScreen() {
  const router = useRouter();
  const t = useTokens();
  const { orders, stock, expiry, bulkRequests } = useOperations();
  const go = (path: string) => router.push(path as never);

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const sumOf = (list: Order[]) => list.reduce((sum, o) => sum + orderTotal(o), 0);
  const delivered = orders.filter((o) => o.status === 'Delivered');

  const kpis: { label: string; value: string; icon: IconName }[] = [
    { icon: 'orders', label: 'Orders', value: String(orders.length) },
    { icon: 'reports', label: 'Delivered sales', value: rs(sumOf(delivered)) },
    {
      icon: 'delivery',
      label: 'Cash to collect',
      value: rs(sumOf(orders.filter((o) => !o.paidOnline && (o.status === 'Packed' || o.status === 'Out for delivery')))),
    },
    { icon: 'check', label: 'Paid online', value: rs(sumOf(delivered.filter((o) => o.paidOnline))) },
  ];

  const expiringCount = products.filter((p) => {
    const date = expiry[p.id];
    if (!date) return false;
    return (new Date(date).getTime() - Date.now()) / 86400000 <= EXPIRY_WARNING_DAYS;
  }).length;

  const attention: { label: string; count: number; tone: PillTone; to: string }[] = [
    { label: 'New orders to pack', count: orders.filter((o) => o.status === 'New').length, tone: 'primary', to: '/all-orders' },
    {
      label: 'Missing items reported',
      count: orders.filter((o) => o.items.some((i) => i.missing)).length,
      tone: 'danger',
      to: '/all-orders',
    },
    { label: 'Failed deliveries', count: orders.filter((o) => o.status === 'Failed').length, tone: 'danger', to: '/all-orders' },
    { label: 'Low stock', count: products.filter((p) => (stock[p.id] ?? 0) <= LOW_STOCK).length, tone: 'warning', to: '/products' },
    { label: 'Expiring soon', count: expiringCount, tone: 'warning', to: '/products' },
    { label: 'Bulk and event requests', count: bulkRequests.length, tone: 'neutral', to: '/bulk' },
  ];

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Txt variant="caption" tone="muted">
          {STORE_NAME} · {today}
        </Txt>
        <Txt variant="h1">Dashboard</Txt>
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
        <Txt variant="label">Latest orders</Txt>
        {orders.slice(0, 5).map((o) => (
          <Pressable key={o.no} accessibilityRole="button" onPress={() => go('/all-orders')} style={styles.row}>
            <Row>
              <View style={styles.grow}>
                <Txt variant="small">
                  {o.no} · {o.customer}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {rs(orderTotal(o))} · {o.paidOnline ? 'Paid online' : 'Cash on delivery'}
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
