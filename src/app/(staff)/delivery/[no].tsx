import { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DeliveryPhoto } from '@/components/delivery-photo';
import { AppBar, BottomBar, Button, Card, Pill, RadioRow, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { cashToCollect, paymentState, paymentTone } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { failReasons, useOperations, type PickedPhoto, type ProofKind } from '@/lib/operations';
import { pickPhoto } from '@/lib/photo';
import { toStoreError } from '@/lib/store/errors';

type Sheet = null | 'proof' | 'fail';

// One delivery, for the rider: who, where, what, how much cash to take, and the result.
export default function DeliveryDetailScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const { findOrder, riders, startDelivery, markDelivered, markFailed, reschedule, assignRider } = useOperations();
  const order = findOrder(no);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [proof, setProof] = useState<ProofKind>('Photo');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [reason, setReason] = useState(failReasons[0]);

  if (!order) {
    return (
      <Screen>
        <AppBar title={no} />
        <Txt variant="body">This delivery was not found.</Txt>
      </Screen>
    );
  }

  const cash = cashToCollect(order);
  const payment = paymentState(order);
  const riding = order.status === 'Out for delivery';

  const take = async (from: 'camera' | 'library') => {
    setError('');
    try {
      setPhoto((await pickPhoto(from)) ?? photo);
    } catch (problem) {
      setError(toStoreError(problem).text);
    }
  };

  // The sheet stays open until the photo is stored, so nothing is lost on a bad connection.
  const confirm = async () => {
    setSaving(true);
    setError('');
    try {
      await markDelivered(order.no, proof, photo ?? undefined);
      setSheet(null);
    } catch (problem) {
      const why = toStoreError(problem);
      setError(tl(why.text, why.vars));
    }
    setSaving(false);
  };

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

        <Button
          label="Open in Maps"
          icon="map"
          variant="secondary"
          onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`)}
        />

        <Card>
          <Txt variant="caption" tone="muted">
            Items
          </Txt>
          {order.items.map((item) => (
            <Row key={item.id}>
              <Txt variant="small">
                {`${item.qty} × ${item.name}`}
              </Txt>
              {item.missing ? <Pill label="Missing" tone="danger" /> : null}
            </Row>
          ))}
        </Card>

        <Card style={styles.gap}>
          <Txt variant="label">Rider</Txt>
          {order.status === 'Packed' && riders.length === 0 ? (
            <Txt variant="small" tone="muted">
              No staff accounts yet.
            </Txt>
          ) : null}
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
          <Pill label={payment} tone={paymentTone[payment]} />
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
              {tl('Proof: {proof}', { proof: tl(order.proof ?? 'none') })}
            </Txt>
            <DeliveryPhoto order={order} />
          </Card>
        ) : null}

        {order.status === 'Failed' ? (
          <Card>
            <Txt variant="label">Delivery not completed</Txt>
            <Txt variant="small" tone="muted">
              {order.failReason}
            </Txt>
            <Button label="Deliver again" variant="secondary" onPress={() => reschedule(order.no)} />
          </Card>
        ) : null}
      </Screen>

      {order.status === 'Packed' || riding ? (
        <BottomBar>
          <Row>
            <Txt variant="label">
              {cash > 0
                ? tl('Cash to collect {amount}', { amount: rs(cash) })
                : payment === 'To check'
                  ? 'Online payment is being checked. Ask the store before you leave.'
                  : 'Already paid. Do not take cash.'}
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
              <RadioRow
                label="Photo"
                description="The bags at the door. The customer sees it on their order."
                selected={proof === 'Photo'}
                onPress={() => setProof('Photo')}
              />
              <RadioRow
                label="Handed over without a photo"
                selected={proof === 'Handed over'}
                onPress={() => setProof('Handed over')}
              />
              {proof === 'Photo' ? (
                <>
                  {photo ? <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" /> : null}
                  <Button label={photo ? 'Take another photo' : 'Take photo'} icon="photo" variant="secondary" onPress={() => void take('camera')} />
                  {photo ? null : <Button label="Choose photo" variant="ghost" onPress={() => void take('library')} />}
                </>
              ) : null}
              {error ? (
                <Txt variant="small" tone="danger" accessibilityRole="alert">
                  {error}
                </Txt>
              ) : null}
              <Button
                label="Confirm delivered"
                disabled={proof === 'Photo' && !photo}
                loading={saving}
                onPress={() => void confirm()}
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
  photo: { width: '100%', height: 180, borderRadius: 12 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { padding: 16, paddingBottom: 32, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
});
