import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Icon } from '@/components/ui/icon';
import { AppBar, Banner, BottomBar, Button, Card, RadioRow, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

// The checklist for one order. Ticks and missing items are saved to the order straight away.
// Missing items are not charged. Marking the order packed gives it its bill number.
export default function PackOrderScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const { findOrder, setItemPacked, reportMissing, markPacked } = useOperations();
  const [reporting, setReporting] = useState(false);
  const order = findOrder(no);

  if (!order) {
    return (
      <Screen>
        <AppBar title={no} />
        <Txt variant="body">This order was not found.</Txt>
      </Screen>
    );
  }

  const open = order.status === 'New';
  // Every item is either packed or reported missing, and there is something to deliver.
  const allPacked = order.items.every((i) => i.packed || i.missing) && order.items.some((i) => i.packed);
  const packedCount = order.items.filter((i) => i.packed).length;

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title={order.no} />

        {order.substitute === 'call' ? (
          <Banner title="Call before any change" tone="warning">
            The customer asked to be called before any item is replaced.
          </Banner>
        ) : null}

        {!open ? (
          <Txt variant="small" tone="muted">
            {tl('This order is already: {status}', { status: tl(order.status) })}
          </Txt>
        ) : (
          <Txt variant="small" tone="muted">
            Tick each item as you pack it
          </Txt>
        )}

        <Card style={styles.list}>
          {order.items.map((item, index) => (
            <Pressable
              key={item.id}
              disabled={!open}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.packed }}
              onPress={() => setItemPacked(order.no, item.id, !item.packed)}
              style={[
                styles.item,
                index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border } : null,
              ]}>
              <View
                style={[
                  styles.box,
                  {
                    borderColor: item.packed ? t.primary : t.textSecondary,
                    backgroundColor: item.packed ? t.primary : 'transparent',
                  },
                ]}>
                {item.packed ? <Icon name="check" size={18} color={t.onPrimary} /> : null}
              </View>
              <View style={styles.itemText}>
                <Txt variant="label">{item.name}</Txt>
                <Txt variant="caption" tone="muted">
                  {item.qty} × {item.unit}
                </Txt>
                {item.missing ? (
                  <Txt variant="caption" tone="danger">
                    Reported missing
                  </Txt>
                ) : null}
              </View>
            </Pressable>
          ))}
        </Card>

        {open ? (
          reporting ? (
            <Card style={styles.gap}>
              <Txt variant="label">Which item is missing?</Txt>
              {order.items
                .filter((i) => !i.missing)
                .map((item) => (
                  <RadioRow
                    key={item.id}
                    label={item.name}
                    selected={false}
                    onPress={() => {
                      reportMissing(order.no, item.id);
                      setReporting(false);
                    }}
                  />
                ))}
              <Button label="Cancel" variant="ghost" onPress={() => setReporting(false)} />
            </Card>
          ) : (
            <Button label="Report a missing item" variant="ghost" onPress={() => setReporting(true)} />
          )
        ) : null}
      </Screen>

      <BottomBar>
        <Row>
          <Txt variant="small" tone="muted">
            {tl('{done} of {all} packed', { done: packedCount, all: order.items.length })}
          </Txt>
          <Button
            label="Mark packed"
            disabled={!open || !allPacked}
            style={styles.mark}
            onPress={() => {
              markPacked(order.no);
              router.back();
            }}
          />
        </Row>
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  gap: { gap: 8 },
  list: { padding: 0, gap: 0 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  box: { width: 24, height: 24, borderWidth: 2, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, gap: 2 },
  mark: { minWidth: 160 },
});
