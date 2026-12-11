import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Card, Row, Txt, useTokens } from '@/components/ui/kit';
import { staffOrders } from '@/data/mock';
import { useSession } from '@/lib/session';

// The packing queue. Tabs follow the design: New, Packed and Out (out for delivery).
type Tab = 'New' | 'Packed' | 'Out';

export default function StaffOrdersScreen() {
  const router = useRouter();
  const t = useTokens();
  const { signOut } = useSession();
  const [tab, setTab] = useState<Tab>('New');

  const counts: Record<Tab, number> = {
    New: staffOrders.filter((o) => o.status === 'New').length,
    Packed: staffOrders.filter((o) => o.status === 'Packed').length,
    Out: 0,
  };
  const list = staffOrders.filter((o) => (tab === 'New' ? o.status === 'New' : tab === 'Packed' ? o.status === 'Packed' : false));

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Row>
        <Txt variant="h1">Orders</Txt>
        <Button label="Sign out" variant="danger" style={styles.signOut} onPress={signOut} />
      </Row>

      <View style={[styles.tabs, { borderBottomColor: t.border }]}>
        {(['New', 'Packed', 'Out'] as Tab[]).map((name) => {
          const active = name === tab;
          return (
            <Pressable key={name} onPress={() => setTab(name)} style={styles.tab} accessibilityRole="tab">
              <Txt variant="label" tone={active ? 'primary' : 'muted'}>
                {name} ({counts[name]})
              </Txt>
              <View style={[styles.underline, { backgroundColor: active ? t.primary : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>

      {list.length === 0 ? (
        <Txt variant="small" tone="muted">
          No orders here right now.
        </Txt>
      ) : null}

      {list.map((order) => (
        <Card key={order.no} style={styles.card}>
          <Row>
            <Txt variant="label">{order.no}</Txt>
            <Txt variant="caption" tone="muted">
              {order.time}
            </Txt>
          </Row>
          <Txt variant="small" tone="muted">
            {order.items} items · Rs. {order.total}
          </Txt>
          <Txt variant="small">{order.ward}</Txt>
          <Button
            label="Start packing"
            style={styles.action}
            onPress={() => router.push({ pathname: '/pack/[no]', params: { no: order.no } })}
          />
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  signOut: { minHeight: 36, paddingHorizontal: 8, borderWidth: 0 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 8 },
  underline: { height: 2, width: '100%' },
  card: { gap: 6 },
  action: { minHeight: 40, marginTop: 6 },
});
