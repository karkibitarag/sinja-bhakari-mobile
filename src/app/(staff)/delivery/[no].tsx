import { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, BottomBar, Button, Card, RadioRow, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { deliveries } from '@/data/mock';
import { rs } from '@/lib/format';

const reasons = ['Customer not answering', 'Wrong address', 'Customer refused', 'Shop closed'];

export default function DeliveryDetailScreen() {
  const router = useRouter();
  const t = useTokens();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const delivery = deliveries.find((d) => d.no === no) ?? deliveries[0];
  const [failOpen, setFailOpen] = useState(false);
  const [reason, setReason] = useState(reasons[0]);

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title={delivery.no} />

        <Card style={styles.gap}>
          <Row>
            <View style={styles.grow}>
              <Txt variant="label">{delivery.customer}</Txt>
              <Txt variant="small" tone="muted">
                {delivery.phone}
              </Txt>
            </View>
            <Button
              label="Call"
              variant="secondary"
              style={styles.call}
              onPress={() => Linking.openURL(`tel:${delivery.phone.replace(/\s/g, '')}`)}
            />
          </Row>
          <Txt variant="small">{delivery.ward}</Txt>
        </Card>

        <View style={[styles.map, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
          <Txt variant="caption" tone="muted">
            Map preview
          </Txt>
        </View>

        <Row>
          <Txt variant="small" tone="muted">
            {delivery.items} items
          </Txt>
          <Txt variant="small" tone="muted">
            {delivery.paidOnline ? 'Paid online' : 'Cash on delivery'}
          </Txt>
        </Row>

        <Card>
          <Txt variant="caption" tone="muted">
            Note
          </Txt>
          <Txt variant="small">{delivery.note}</Txt>
        </Card>
      </Screen>

      <BottomBar>
        <Row>
          <Txt variant="label">
            {delivery.paidOnline ? 'Paid online, no cash' : `Cash to collect ${rs(delivery.amount)}`}
          </Txt>
        </Row>
        <Button label="Mark delivered" onPress={() => router.back()} />
        <Button label="Couldn't deliver" variant="danger" onPress={() => setFailOpen(true)} />
      </BottomBar>

      <Modal visible={failOpen} transparent animationType="slide" onRequestClose={() => setFailOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setFailOpen(false)} />
        <View style={[styles.sheet, { backgroundColor: t.backgroundElement }]}>
          <Txt variant="h2">{"Why couldn't you deliver?"}</Txt>
          {reasons.map((item) => (
            <RadioRow key={item} label={item} selected={reason === item} onPress={() => setReason(item)} />
          ))}
          <Button
            label="Confirm"
            onPress={() => {
              setFailOpen(false);
              router.back();
            }}
          />
          <Button label="Cancel" variant="ghost" onPress={() => setFailOpen(false)} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  gap: { gap: 8 },
  grow: { flex: 1 },
  call: { minHeight: 40, paddingHorizontal: 16 },
  map: { height: 120, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { padding: 16, paddingBottom: 32, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
});
