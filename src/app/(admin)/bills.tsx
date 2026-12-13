import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Button, Card, Pill, Row, SearchField, Txt, useTokens } from '@/components/ui/kit';
import { billLabel, orderTotal, paymentState, paymentTone } from '@/lib/billing';
import { rs, when } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

// Every bill, newest number first. App orders get theirs when they are packed, counter sales at once.
export default function BillsScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { orders } = useOperations();
  const [query, setQuery] = useState('');
  const word = query.trim().toLowerCase();
  const bills = orders
    .filter((o) => o.billNo !== undefined)
    .filter((o) => [billLabel(o.billNo ?? 0), o.no, o.customer, o.phone].some((text) => text.toLowerCase().includes(word)))
    .sort((a, b) => (b.billNo ?? 0) - (a.billNo ?? 0));

  return (
    <View style={[styles.grow, { backgroundColor: t.background }]}>
      <AppBar title="Bills" />
      <FlatList
        data={bills}
        keyExtractor={(o) => o.no}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.head}>
            <Button label="New counter bill" icon="add" onPress={() => router.push('/new-bill')} />
            <SearchField value={query} onChangeText={setQuery} placeholder="Bill, order, name or phone" />
          </View>
        }
        ListEmptyComponent={
          <Txt variant="small" tone="muted">
            No bills match.
          </Txt>
        }
        renderItem={({ item: o }) => {
          const payment = paymentState(o);
          return (
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/bill/[no]', params: { no: o.no } })}>
              <Card>
                <Row>
                  <View style={styles.grow}>
                    <Txt variant="label">{`${billLabel(o.billNo ?? 0)} · ${tl(o.customer)}`}</Txt>
                    <Txt variant="caption" tone="muted">
                      {`${tl(o.channel === 'counter' ? 'Counter' : 'App order')} ${o.no} · ${when(o.billedAt ?? o.at)}`}
                    </Txt>
                  </View>
                  <View style={styles.right}>
                    <Txt variant="label">{rs(orderTotal(o))}</Txt>
                    <Pill label={payment} tone={paymentTone[payment]} />
                  </View>
                </Row>
              </Card>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 10 },
  head: { gap: 12, paddingBottom: 4 },
  grow: { flex: 1 },
  right: { alignItems: 'flex-end', gap: 4 },
});
