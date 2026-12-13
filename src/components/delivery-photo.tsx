// The photo a rider took at the door. Employees see it on the delivery and the bill, the customer on their own order.
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';

import { Txt } from '@/components/ui/kit';
import { useLanguage } from '@/lib/language';
import { useOperations, type Order } from '@/lib/operations';

export function DeliveryPhoto({ order }: { order: Order }) {
  const { t } = useLanguage();
  const { deliveryPhoto } = useOperations();
  const [address, setAddress] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  // The address works only for a few minutes, so it is asked for each time a screen opens.
  useEffect(() => {
    let current = true;
    deliveryPhoto(order)
      .then((next) => {
        if (!current) return;
        setAddress(next);
        setFailed(next === null);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
    // Not again each time the store refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.proofPhoto]);

  if (!order.proofPhoto) return null;
  if (failed) {
    return (
      <Txt variant="caption" tone="muted">
        The delivery photo could not be loaded.
      </Txt>
    );
  }
  return address ? (
    <Image source={{ uri: address }} style={styles.photo} contentFit="cover" accessibilityLabel={t('Delivery photo')} />
  ) : null;
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 220, borderRadius: 12 },
});
