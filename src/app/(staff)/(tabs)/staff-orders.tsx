import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { NoticeBell } from '@/components/notices';
import { Button, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { orderTotal } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type OrderStatus } from '@/lib/operations';

// The packing queue. Tabs: New, Packed and Out (out for delivery).
type Tab = 'New' | 'Packed' | 'Out';
const statusOf: Record<Tab, OrderStatus> = { New: 'New', Packed: 'Packed', Out: 'Out for delivery' };

export default function StaffOrdersScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { orders } = useOperations();
  const [tab, setTab] = useState<Tab>('New');

  const counts = (Object.keys(statusOf) as Tab[]).reduce(
    (acc, name) => ({ ...acc, [name]: orders.filter((o) => o.status === statusOf[name]).length }),
    {} as Record<Tab, number>,
  );
  const list = orders.filter((o) => o.status === statusOf[tab]);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Row>
        <Txt variant="h1">Orders</Txt>
        <NoticeBell />
      </Row>

      <View style={[styles.tabs, { borderBottomColor: t.border }]}>
        {(Object.keys(statusOf) as Tab[]).map((name) => {
          const active = name === tab;
          return (
            <Pressable key={name} onPress={() => setTab(name)} style={styles.tab} accessibilityRole="tab">
              <Txt variant="label" tone={active ? 'primary' : 'muted'}>
                {`${tl(name)} (${counts[name]})`}
              </Txt>
              <View style={[styles.underline, { backgroundColor: active ? t.primaryText : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>

      {list.length === 0 ? (
        <Txt variant="small" tone="muted">
          No orders here right now.
        </Txt>
      ) : null}

      {list.map((order) => {
        const missing = order.items.some((i) => i.missing);
        return (
          <Card key={order.no} style={styles.card}>
            <Row>
              <Txt variant="label">{order.no}</Txt>
              <Txt variant="caption" tone="muted">
                {order.placedAt}
              </Txt>
            </Row>
            <Txt variant="small" tone="muted">
              {tl('{count} items · {amount}', { count: order.items.length, amount: rs(orderTotal(order)) })}
            </Txt>
            <Txt variant="small">{order.address}</Txt>
            {missing ? <Pill label="Missing item reported" tone="danger" /> : null}
            {order.status === 'New' ? (
              <Button
                label="Start packing"
                style={styles.action}
                onPress={() => router.push({ pathname: '/pack/[no]', params: { no: order.no } })}
              />
            ) : null}
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 8 },
  underline: { height: 2, width: '100%' },
  card: { gap: 6 },
  action: { minHeight: 40, marginTop: 6 },
});
