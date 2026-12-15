import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, Button, Card, Chip, Pill, RadioRow, Row, Stepper, Txt, useTokens } from '@/components/ui/kit';
import { orderTotal, paymentState, paymentTone } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { cancelReasons, useOperations, type Order, type OrderStatus } from '@/lib/operations';
import { toStoreError } from '@/lib/store/errors';

type Filter = 'All' | OrderStatus | 'Refund due' | 'Missing items';
const filters: Filter[] = ['All', 'New', 'Packed', 'Out for delivery', 'Delivered', 'Failed', 'Cancelled', 'Refund due', 'Missing items'];

const keep = (filter: Filter, o: Order) =>
  filter === 'All' ||
  (filter === 'Refund due' ? paymentState(o) === 'Refund due' : filter === 'Missing items' ? o.items.some((i) => i.missing) : o.status === filter);

// Taps on − and + are sent together once the admin stops tapping, so quick taps all count.
const QTY_WAIT_MS = 600;

// Every order, with a status filter and its payment status. A new order can have items changed.
// An order that is not on the road or delivered can be cancelled, which puts its items back in stock.
// The dashboard opens this tab with ?show=<filter>, for example "Refund due".
export default function AdminOrdersScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { show } = useLocalSearchParams<{ show?: string }>();
  const { orders, setItemQty, cancelOrder } = useOperations();
  const [filter, setFilter] = useState<Filter>('All');
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [reason, setReason] = useState(cancelReasons[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Quantities tapped but not yet sent, by "order no:item id". Sent ones are dropped when fresh orders arrive.
  const [drafts, setDrafts] = useState<Record<string, { qty: number; sent: boolean }>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    if (show && (filters as string[]).includes(show)) setFilter(show as Filter);
  }, [show]);

  useEffect(() => {
    setDrafts((current) => {
      const waiting = Object.entries(current).filter(([, d]) => !d.sent);
      return waiting.length === Object.keys(current).length ? current : Object.fromEntries(waiting);
    });
  }, [orders]);

  useEffect(() => {
    const all = timers.current;
    return () => Object.values(all).forEach(clearTimeout);
  }, []);

  const changeQty = (no: string, itemId: string, qty: number) => {
    const key = `${no}:${itemId}`;
    setDrafts((current) => ({ ...current, [key]: { qty, sent: false } }));
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(() => {
      setDrafts((current) => (current[key] ? { ...current, [key]: { ...current[key], sent: true } } : current));
      setItemQty(no, itemId, qty);
    }, QTY_WAIT_MS);
  };

  const cancel = async (no: string) => {
    setBusy(true);
    setError('');
    try {
      await cancelOrder(no, reason);
      setCancelling(null);
    } catch (problem) {
      const why = toStoreError(problem);
      setError(tl(why.text, why.vars));
    }
    setBusy(false);
  };

  const shown = orders.filter((o) => keep(filter, o));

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
        {/* The chip may be scrolled out of sight, for example when the dashboard opened this filter. */}
        {filter === 'All' ? null : (
          <Row>
            <Txt variant="small" tone="muted" style={styles.grow}>
              {tl('Showing: {filter}', { filter: tl(filter) })}
            </Txt>
            <Button label="Show all" variant="ghost" onPress={() => setFilter('All')} />
          </Row>
        )}
        {shown.length === 0 ? <Txt variant="small" tone="muted">No orders with this status.</Txt> : null}
        {shown.map((order) => {
          const editable = order.status === 'New';
          const cancellable = order.status === 'New' || order.status === 'Packed' || order.status === 'Failed';
          const onlyItem = order.items.length === 1;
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
                  <Txt variant="small" tone={item.missing ? 'muted' : 'text'} style={styles.grow}>
                    {item.missing ? tl('{name} (missing)', { name: item.name }) : item.name}
                  </Txt>
                  {editable ? (
                    <Stepper
                      value={drafts[`${order.no}:${item.id}`]?.qty ?? item.qty}
                      // An order needs at least one item: cancel the order instead.
                      min={onlyItem ? 1 : 0}
                      max={99}
                      onChange={(qty) => changeQty(order.no, item.id, qty)}
                    />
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
                  <Button
                    label="Cancel order"
                    variant="danger"
                    style={styles.grow}
                    onPress={() => {
                      setError('');
                      setCancelling(order.no);
                    }}
                  />
                ) : null}
              </Row>

              {cancelling === order.no ? (
                <View style={styles.gap}>
                  <Txt variant="label">Why cancel?</Txt>
                  {cancelReasons.map((item) => (
                    <RadioRow key={item} label={item} selected={reason === item} onPress={() => setReason(item)} />
                  ))}
                  {error ? (
                    <Txt variant="small" tone="danger" accessibilityRole="alert">
                      {error}
                    </Txt>
                  ) : null}
                  <Button label="Confirm cancel" variant="danger" loading={busy} onPress={() => void cancel(order.no)} />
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
