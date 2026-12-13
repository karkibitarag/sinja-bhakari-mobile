import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';

import type { IconName } from '@/components/ui/icon';
import { Card, LinkRow, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { useOperations } from '@/lib/operations';

// Everything that is not a daily task, grouped the way a store owner looks for it.
export default function MoreScreen() {
  const router = useRouter();
  const t = useTokens();
  const { festival, setFestival, bulkRequests } = useOperations();
  const go = (path: string) => router.push(path as never);

  const link = (icon: IconName, label: string, path: string, count?: number) => (
    <LinkRow
      icon={icon}
      label={label}
      onPress={() => go(path)}
      right={count !== undefined ? <Pill label={String(count)} tone={count > 0 ? 'primary' : 'neutral'} /> : null}
    />
  );

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">More</Txt>

      <Txt variant="caption" tone="muted">
        Sales and customers
      </Txt>
      <Card style={styles.group}>
        {link('orders', 'Bills', '/bills')}
        {link('reports', 'Reports', '/reports')}
        {link('customers', 'Customers', '/customers')}
      </Card>

      <Txt variant="caption" tone="muted">
        Stock and buying
      </Txt>
      <Card style={styles.group}>
        {link('purchases', 'Purchases from suppliers', '/purchases')}
        {link('coupons', 'Coupons', '/coupons')}
      </Card>

      <Txt variant="caption" tone="muted">
        Requests
      </Txt>
      <Card style={styles.group}>{link('bulk', 'Bulk and event requests', '/bulk', bulkRequests.length)}</Card>

      <Txt variant="caption" tone="muted">
        Store
      </Txt>
      <Card style={styles.group}>
        <Row style={styles.festival}>
          <View style={styles.grow}>
            <Txt variant="small">Festival banner on the home screen</Txt>
            <Txt variant="caption" tone="muted">
              Shown to all customers while it is on
            </Txt>
          </View>
          <Switch
            value={festival}
            onValueChange={setFestival}
            trackColor={{ false: t.backgroundSelected, true: t.primary }}
            thumbColor={t.onPrimary}
          />
        </Row>
        {link('delivery', 'Store rules', '/store-rules')}
        {link('account', 'Employees', '/employees')}
        {link('settings', 'Settings', '/settings')}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 8 },
  festival: { minHeight: 60 },
  group: { paddingVertical: 4, marginBottom: 8, gap: 0 },
  grow: { flex: 1 },
});
