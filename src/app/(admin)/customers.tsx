import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';

import { AppBar, Button, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { orderTotal } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { toStoreError } from '@/lib/store/errors';

// Customers, built from their orders. Blocking asks for a second tap, and blocked customers cannot place new orders.
export default function AdminCustomersScreen() {
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { orders, blocked, setBlocked } = useOperations();
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ phone: string; text: string } | null>(null);

  const block = async (phone: string, on: boolean) => {
    setBusy(phone);
    setFailed(null);
    try {
      await setBlocked(phone, on);
      setPending(null);
    } catch (problem) {
      const why = toStoreError(problem);
      setFailed({ phone, text: tl(why.text, why.vars) });
    }
    setBusy(null);
  };

  const byPhone = new Map<string, { name: string; phone: string; count: number; spent: number }>();
  for (const o of orders.filter((order) => order.channel === 'app')) {
    const entry = byPhone.get(o.phone) ?? { name: o.customer, phone: o.phone, count: 0, spent: 0 };
    entry.count += 1;
    if (o.status === 'Delivered') entry.spent += orderTotal(o);
    byPhone.set(o.phone, entry);
  }
  const customers = [...byPhone.values()];

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <AppBar title="Customers" />
      <ScrollView contentContainerStyle={styles.content}>
        {customers.map((c) => {
          const isBlocked = blocked[c.phone] ?? false;
          const confirming = pending === c.phone;
          return (
            <Card key={c.phone} style={styles.card}>
              <Row>
                <View style={styles.grow}>
                  <Txt variant="label">{c.name}</Txt>
                  <Txt variant="caption" tone="muted">
                    {`${c.phone} · ${tl('{count} orders · {amount} delivered', { count: c.count, amount: rs(c.spent) })}`}
                  </Txt>
                </View>
                {isBlocked ? <Pill label="Blocked" tone="danger" /> : null}
              </Row>
              {failed?.phone === c.phone ? (
                <Txt variant="small" tone="danger" accessibilityRole="alert">
                  {failed.text}
                </Txt>
              ) : null}
              {isBlocked ? (
                <Row>
                  <Txt variant="small">New orders are paused</Txt>
                  <Button
                    label="Unblock"
                    variant="secondary"
                    loading={busy === c.phone}
                    onPress={() => void block(c.phone, false)}
                  />
                </Row>
              ) : confirming ? (
                <View style={styles.card}>
                  <Txt variant="small">Block this customer? They will not be able to place new orders.</Txt>
                  <Row>
                    <Button
                      label="Confirm block"
                      variant="danger"
                      loading={busy === c.phone}
                      onPress={() => void block(c.phone, true)}
                    />
                    <Button label="Keep" variant="ghost" onPress={() => setPending(null)} />
                  </Row>
                </View>
              ) : (
                <Row>
                  <Txt variant="small">Block new orders</Txt>
                  <Switch
                    value={false}
                    onValueChange={() => setPending(c.phone)}
                    trackColor={{ false: t.backgroundSelected, true: t.danger }}
                    thumbColor={t.onPrimary}
                  />
                </Row>
              )}
            </Card>
          );
        })}
        {customers.length === 0 ? <Txt variant="small" tone="muted">No customers yet.</Txt> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { gap: 8 },
  grow: { flex: 1 },
});
