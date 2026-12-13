import { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Icon } from '@/components/ui/icon';
import { AppBar, BottomBar, Button, Card, Pill, RadioRow, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { rs } from '@/lib/format';
import { failReasons, orderTotal, riders, useOperations, type ProofKind } from '@/lib/operations';

type Sheet = null | 'proof' | 'fail';

export default function DeliveryDetailScreen() {
  const router = useRouter();
  const t = useTokens();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const { findOrder, startDelivery, markDelivered, markFailed, assignRider } = useOperations();
  const order = findOrder(no);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [proof, setProof] = useState<ProofKind>('Photo');
  const [reason, setReason] = useState(failReasons[0]);

  if (!order) {
    return (
      <Screen>
        <AppBar title={no} />
        <Txt variant="body">This delivery was not found.</Txt>
      </Screen>
    );
  }

  const total = orderTotal(order);
  const riding = order.status === 'Out for delivery';

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title={order.no} />

        <Card style={styles.gap}>
          <Row>
            <View style={styles.grow}>
              <Txt variant="label">{order.customer}</Txt>
              <Txt variant="small" tone="muted">
                {order.phone}
              </Txt>
            </View>
            <Button
              label="Call"
              icon="phone"
              variant="secondary"
              style={styles.call}
              onPress={() => Linking.openURL(`tel:${order.phone.replace(/\s/g, '')}`)}
            />
          </Row>
          <Txt variant="small">{order.address}</Txt>
        </Card>

        <View style={[styles.map, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
          <Icon name="map" size={28} color={t.textSecondary} />
          <Txt variant="caption">Map preview</Txt>
        </View>

        <Card>
          <Txt variant="caption" tone="muted">
            Items
          </Txt>
          {order.items.map((item) => (
            <Row key={item.id}>
              <Txt variant="small">
                {item.qty} × {item.name}
              </Txt>
              {item.missing ? <Pill label="Missing" tone="danger" /> : null}
            </Row>
          ))}
        </Card>

        <Card style={styles.gap}>
          <Txt variant="label">Rider</Txt>
          {order.status === 'Packed' ? (
            riders.map((name) => (
              <RadioRow
                key={name}
                label={name}
                selected={order.rider === name}
                onPress={() => assignRider(order.no, name)}
              />
            ))
          ) : (
            <Txt variant="small" tone="muted">
              {order.rider ?? 'Not assigned'}
            </Txt>
          )}
        </Card>

        <Row>
          <Txt variant="small" tone="muted">
            {order.items.length} items
          </Txt>
          <Txt variant="small" tone="muted">
            {order.paidOnline ? 'Paid online' : 'Cash on delivery'}
          </Txt>
        </Row>

        {order.note ? (
          <Card>
            <Txt variant="caption" tone="muted">
              Note
            </Txt>
            <Txt variant="small">{order.note}</Txt>
          </Card>
        ) : null}

        {order.status === 'Delivered' ? (
          <Card>
            <Txt variant="label">Delivered</Txt>
            <Txt variant="small" tone="muted">
              Proof: {order.proof ?? 'none'}
            </Txt>
          </Card>
        ) : null}

        {order.status === 'Failed' ? (
          <Card>
            <Txt variant="label">Delivery not completed</Txt>
            <Txt variant="small" tone="muted">
              {order.failReason}
            </Txt>
          </Card>
        ) : null}
      </Screen>

      {order.status === 'Packed' || riding ? (
        <BottomBar>
          <Row>
            <Txt variant="label">
              {order.paidOnline ? 'Paid online, no cash' : `Cash to collect ${rs(total)}`}
            </Txt>
          </Row>
          {order.status === 'Packed' ? (
            <Button label="Start delivery" onPress={() => startDelivery(order.no)} />
          ) : (
            <>
              <Button label="Mark delivered" onPress={() => setSheet('proof')} />
              <Button label="Couldn't deliver" variant="danger" onPress={() => setSheet('fail')} />
            </>
          )}
        </BottomBar>
      ) : (
        <BottomBar>
          <Button label="Back to deliveries" variant="secondary" onPress={() => router.back()} />
        </BottomBar>
      )}

      <Modal visible={sheet !== null} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <Pressable style={styles.scrim} onPress={() => setSheet(null)} />
        <View style={[styles.sheet, { backgroundColor: t.backgroundElement }]}>
          {sheet === 'proof' ? (
            <>
              <Txt variant="h2">Proof of delivery</Txt>
              <RadioRow label="Photo" selected={proof === 'Photo'} onPress={() => setProof('Photo')} />
              <RadioRow label="Customer signature" selected={proof === 'Signature'} onPress={() => setProof('Signature')} />
              <Button
                label="Confirm delivered"
                onPress={() => {
                  markDelivered(order.no, proof);
                  setSheet(null);
                }}
              />
            </>
          ) : (
            <>
              <Txt variant="h2">{"Why couldn't you deliver?"}</Txt>
              {failReasons.map((item) => (
                <RadioRow key={item} label={item} selected={reason === item} onPress={() => setReason(item)} />
              ))}
              <Button
                label="Confirm"
                onPress={() => {
                  markFailed(order.no, reason);
                  setSheet(null);
                }}
              />
            </>
          )}
          <Button label="Cancel" variant="ghost" onPress={() => setSheet(null)} />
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
  map: { gap: 6, height: 120, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { padding: 16, paddingBottom: 32, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
});
