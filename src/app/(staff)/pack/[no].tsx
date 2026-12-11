import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, BottomBar, Button, Card, Row, Screen, Txt, useTokens } from '@/components/ui/kit';

// The checklist for one order. The items come from the order later; this is the design's sample order.
const items = [
  { id: 'i1', name: 'Fresh tomatoes', qty: '1 kg' },
  { id: 'i2', name: 'Potatoes', qty: '1 kg' },
  { id: 'i3', name: 'Full cream milk 1 L', qty: '2 pouches' },
  { id: 'i4', name: 'Rice 5 kg', qty: '1 bag' },
];

export default function PackOrderScreen() {
  const router = useRouter();
  const t = useTokens();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const [ticked, setTicked] = useState<string[]>([]);

  const allPacked = ticked.length === items.length;
  const toggle = (id: string) =>
    setTicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title={no} />

        <Txt variant="small" tone="muted">
          Tick each item as you pack it
        </Txt>

        <Card style={styles.list}>
          {items.map((item, index) => {
            const done = ticked.includes(item.id);
            return (
              <Pressable
                key={item.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                onPress={() => toggle(item.id)}
                style={[
                  styles.item,
                  index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border } : null,
                ]}>
                <View
                  style={[
                    styles.box,
                    { borderColor: done ? t.primary : t.textSecondary, backgroundColor: done ? t.primary : 'transparent' },
                  ]}>
                  {done ? <Txt variant="label" tone="onPrimary">✓</Txt> : null}
                </View>
                <View style={styles.itemText}>
                  <Txt variant="label">{item.name}</Txt>
                  <Txt variant="caption" tone="muted">
                    {item.qty}
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </Card>

        <Button label="Report a missing item" variant="ghost" />
      </Screen>

      <BottomBar>
        <Row>
          <Txt variant="small" tone="muted">
            {ticked.length} of {items.length} packed
          </Txt>
          <Button label="Mark packed" disabled={!allPacked} style={styles.mark} onPress={() => router.back()} />
        </Row>
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: 0, gap: 0 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  box: { width: 24, height: 24, borderWidth: 2, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, gap: 2 },
  mark: { minWidth: 160 },
});
