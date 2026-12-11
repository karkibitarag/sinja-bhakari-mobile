import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { deliveries } from '@/data/mock';
import { groupDigits, rs } from '@/lib/format';
import { useSession } from '@/lib/session';

// Today's rider list. The design has two versions of this list (Deliveries and Rider assigned);
// this build uses one list for both, with the rider's order detail behind each card.
export default function DeliveriesScreen() {
  const router = useRouter();
  const t = useTokens();
  const { signOut } = useSession();

  const toCollect = deliveries.reduce((sum, d) => sum + d.amount, 0);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Row>
        <Txt variant="h1">Deliveries</Txt>
        <Button label="Sign out" variant="danger" style={styles.signOut} onPress={signOut} />
      </Row>
      <Txt variant="small" tone="muted">
        {deliveries.length} orders · Rs. {groupDigits(toCollect)} to collect
      </Txt>

      {deliveries.map((delivery) => (
        <Pressable
          key={delivery.no}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/delivery/[no]', params: { no: delivery.no } })}>
          <Card style={styles.card}>
            <Row>
              <Txt variant="label">{delivery.no}</Txt>
              <Pill
                label={delivery.status}
                tone={delivery.status === 'On the way' ? 'primary' : 'neutral'}
              />
            </Row>
            <Txt variant="small">{delivery.ward}</Txt>
            <Row>
              <Txt variant="small" tone="muted">
                {delivery.paidOnline ? `Paid online ${rs(delivery.amount)}` : `Cash to collect ${rs(delivery.amount)}`}
              </Txt>
              <Txt variant="caption" tone="muted">
                Ordered {delivery.time}
              </Txt>
            </Row>
          </Card>
        </Pressable>
      ))}
      <View />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  signOut: { minHeight: 36, paddingHorizontal: 8, borderWidth: 0 },
  card: { gap: 6 },
});
