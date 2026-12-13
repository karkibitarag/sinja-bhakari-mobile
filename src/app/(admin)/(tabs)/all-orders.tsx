import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Button, Card, Chip, Pill, RadioRow, Row, Stepper, Txt, useTokens } from '@/components/ui/kit';
import { orderTotal, paymentState, paymentTone } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { cancelReasons, useOperations, type OrderStatus } from '@/lib/operations';

const filters: ('All' | OrderStatus)[] = ['All', 'New', 'Packed', 'Out for delivery', 'Delivered', 'Failed', 'Cancelled'];

// Every order, with a status filter and its payment status. A new order can have items changed.
// An order that is not on the road or delivered can be cancelled, which puts its items back in stock.
export default function AdminOrdersScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { orders, setItemQty, cancelOrder } = useOperations();
  const [filter, setFilter] = useState<'All' | OrderStatus>('All');
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [reason, setReason] = useState(cancelReasons[0]);
  const shown = filter === 'All' ? orders : orders.filter((o) => o.status === filter);

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <AppBar title="Orders" showBack={false} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipRow}
        contentContainerStyle={styles.chips}>
        {filters.map((f) => (
          <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.content}>
        {shown.length === 0 ? <Txt variant="small" tone="muted">No orders with this status.</Txt> : null}
        {shown.map((order) => {
          const editable = order.status === 'New';
          const cancellable = order.status === 'New' || order.status === 'Packed' || order.status === 'Failed';
          return (
            <Card key={order.no} style={styles.card}>
              <Row>
                <Txt variant="label">{order.no}</Txt>
                <Pill label={order.status} tone={order.status === 'Cancelled' ? 'danger' : 'neutral'} />
              </Row>
              <Txt variant="caption" tone="muted">
                {[order.customer, order.address, order.placedAt].filter((part) => part !== '').join(' · ')}
              </Txt>
              <Row>
                <Txt variant="label">{rs(orderTotal(order))}</Txt>
                <Pill label={paymentState(order)} tone={paymentTone[paymentState(order)]} />
              </Row>

              {order.items.map((item) => (
                <Row key={item.id}>
                  <Txt variant="small" style={styles.grow}>
                    {item.name}
                  </Txt>
                  {editable ? (
                    <Stepper value={item.qty} min={0} max={99} onChange={(qty) => setItemQty(order.no, item.id, qty)} />
                  ) : (
                    <Txt variant="small" tone="muted">
                      × {item.qty}
                    </Txt>
                  )}
                </Row>
              ))}

              {order.cancelReason ? (
                <Txt variant="caption" tone="danger">
                  {tl('Cancelled: {reason}', { reason: tl(order.cancelReason) })}
                </Txt>
              ) : null}

              <Row>
                <Button
                  label="Bill and payment"
                  variant="secondary"
                  style={styles.grow}
                  onPress={() => router.push({ pathname: '/bill/[no]', params: { no: order.no } })}
                />
                {cancellable && cancelling !== order.no ? (
                  <Button label="Cancel order" variant="danger" style={styles.grow} onPress={() => setCancelling(order.no)} />
                ) : null}
              </Row>

              {cancelling === order.no ? (
                <View style={styles.gap}>
                  <Txt variant="label">Why cancel?</Txt>
                  {cancelReasons.map((item) => (
                    <RadioRow key={item} label={item} selected={reason === item} onPress={() => setReason(item)} />
                  ))}
                  <Button
                    label="Confirm cancel"
                    variant="danger"
                    onPress={() => {
                      cancelOrder(order.no, reason);
                      setCancelling(null);
                    }}
                  />
                  <Button label="Keep order" variant="ghost" onPress={() => setCancelling(null)} />
                </View>
              ) : null}
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexGrow: 0, flexShrink: 0 },
  chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { gap: 8 },
  grow: { flex: 1 },
  gap: { gap: 8 },
});
