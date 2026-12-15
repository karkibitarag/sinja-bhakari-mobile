import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';

import { AppBar, Button, Card, Field, Row, Txt, useTokens } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { toStoreError } from '@/lib/store/errors';

// Discount codes. Customers type one at checkout; a paused code stops working at once.
export default function AdminCouponsScreen() {
  const t = useTokens();
  const { coupons, addCoupon, toggleCoupon } = useOperations();
  const [code, setCode] = useState('');
  const { t: tl } = useLanguage();
  const [percent, setPercent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const valid = code.trim().length >= 3 && Number(percent) > 0 && Number(percent) <= 100;

  // The fields are emptied only when the coupon is saved, so a refused one can be corrected.
  const add = async () => {
    setSaving(true);
    setError('');
    try {
      await addCoupon(code.trim(), Number(percent));
      setCode('');
      setPercent('');
    } catch (problem) {
      const why = toStoreError(problem);
      setError(tl(why.text, why.vars));
    }
    setSaving(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <AppBar title="Coupons" />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Txt variant="label">New coupon</Txt>
          <Field label="Code" value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="SUMMER10" autoCapitalize="characters" />
          <Field
            label="Discount (%)"
            value={percent}
            onChangeText={(v) => setPercent(v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            placeholder="10"
          />
          {error ? (
            <Txt variant="small" tone="danger" accessibilityRole="alert">
              {error}
            </Txt>
          ) : null}
          <Button label="Add coupon" disabled={!valid} loading={saving} onPress={() => void add()} />
        </Card>

        {coupons.map((c) => (
          <Card key={c.code}>
            <Row>
              <View style={styles.grow}>
                <Txt variant="label">{c.code}</Txt>
                <Txt variant="caption" tone="muted">
                  {c.percent}% off · {c.active ? 'Active' : 'Paused'}
                </Txt>
              </View>
              <Switch
                value={c.active}
                onValueChange={() => toggleCoupon(c.code)}
                trackColor={{ false: t.backgroundSelected, true: t.primary }}
                thumbColor={t.onPrimary}
              />
            </Row>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { gap: 8 },
  grow: { flex: 1 },
});
