// One line of money in or out, used on the dashboard, the Payments tab and each bill.
import { Pressable, StyleSheet, View } from 'react-native';

import { Pill, Row, Txt } from '@/components/ui/kit';
import { methodLabel } from '@/lib/billing';
import { rs, when } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import type { Transaction } from '@/lib/operations';

const statusLabel = { pending: 'To check', paid: 'Received', failed: 'Not received' } as const;

export function TransactionRow({
  item,
  customer,
  onPress,
}: {
  item: Transaction;
  customer?: string;
  onPress?: () => void;
}) {
  const { t } = useLanguage();
  const refund = item.kind === 'refund';
  const status = refund ? 'Refund' : statusLabel[item.status];
  const details = [t(methodLabel[item.method]), item.reference ? t(item.reference) : '', when(item.at)].filter((part) => part !== '');

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      <Row>
        <View style={styles.grow}>
          <Txt variant="label" numberOfLines={1}>
            {customer ? `${item.orderNo} · ${t(customer)}` : `TX-${item.id}`}
          </Txt>
          <Txt variant="caption" tone="muted">
            {details.join(' · ')}
          </Txt>
        </View>
        <View style={styles.right}>
          <Txt variant="label" tone={refund ? 'danger' : item.status === 'failed' ? 'muted' : 'text'}>
            {`${refund ? '− ' : ''}${rs(item.amount)}`}
          </Txt>
          <Pill
            label={status}
            tone={refund ? 'neutral' : item.status === 'pending' ? 'warning' : item.status === 'failed' ? 'danger' : 'primary'}
          />
        </View>
      </Row>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 8 },
  grow: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end', gap: 4 },
});
