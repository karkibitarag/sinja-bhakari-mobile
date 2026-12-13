import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { iconOf } from '@/components/department-icons';
import { Icon, type IconName } from '@/components/ui/icon';
import { AmountButton, AppBar, Banner, Pill, Row, Screen, Sheet, Stepper, Txt, useTokens } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

// One product: photo, price, description and how many to add to the cart.
export default function ProductScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { add } = useCart();
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { t: tl } = useLanguage();
  const { findProduct, priceOf, isOnSale, stock } = useOperations();
  const product = findProduct(id);
  const [qty, setQty] = useState(1);

  if (!product) {
    return (
      <Screen>
        <AppBar title="Product" />
        <Txt variant="body">This product is no longer sold.</Txt>
      </Screen>
    );
  }

  const unavailable = !isOnSale(product.id);

  const left = stock[product.id] ?? 0;

  return (
    <View style={[styles.fill, { backgroundColor: t.background }]}>
      <AppBar title="Product" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.disc, { backgroundColor: t.backgroundElement, borderColor: t.primary }]}>
            {product.image ? (
              <Image source={product.image} style={styles.photo} resizeMode="cover" accessibilityLabel={product.name} />
            ) : (
              <Icon name={iconOf(product.category)} size={104} color={t.primaryText} />
            )}
          </View>
        </View>

        <Sheet style={styles.sheet}>
          <Row>
            <View style={styles.grow}>
              <Txt variant="h1">{product.name}</Txt>
              <Txt variant="small" tone="muted">
                {product.category}
              </Txt>
            </View>
            {product.licensePending ? <Pill label="Licence pending" tone="warning" /> : null}
          </Row>

          <Row>
            <View style={styles.grow}>
              <Txt variant="h2">{rs(priceOf(product.id))}</Txt>
              <Txt variant="caption" tone="muted">
                {product.unit}
              </Txt>
            </View>
            {unavailable ? null : <Stepper value={qty} min={1} max={left} onChange={setQty} />}
          </Row>

          {product.licensePending ? (
            <Banner title="Not available yet">
              Dairy needs a licence before we can deliver it. It becomes available once the licence is approved.
            </Banner>
          ) : left <= 0 ? (
            <Banner title="Out of stock" tone="warning">
              We will add it back when the next stock arrives.
            </Banner>
          ) : unavailable ? (
            <Banner title="Not available right now" tone="warning">
              The shop has paused this item. Check back soon.
            </Banner>
          ) : null}

          <View style={styles.about}>
            <Txt variant="label" style={styles.heading}>
              Description
            </Txt>
            <Txt variant="small" tone="muted">
              {product.description}
            </Txt>
          </View>

          <View style={styles.facts}>
            <Fact icon="stock" label="Stock" value={tl('{count} left', { count: left })} />
            <Fact icon="payment" label="Payment" value={tl('Cash or online')} />
          </View>
        </Sheet>
      </ScrollView>

      <View style={[styles.action, { backgroundColor: t.backgroundElement, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <AmountButton
          amount={rs(priceOf(product.id) * qty)}
          label={unavailable ? 'Not available yet' : 'Add to cart'}
          disabled={unavailable}
          onPress={() => {
            add(product.id, qty);
            router.back();
          }}
        />
      </View>
    </View>
  );
}

function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const t = useTokens();
  return (
    <View style={[styles.fact, { backgroundColor: t.background }]}>
      <View style={[styles.factIcon, { backgroundColor: t.backgroundElement }]}>
        <Icon name={icon} size={20} color={t.primaryText} />
      </View>
      <View style={styles.grow}>
        <Txt variant="caption" tone="muted">
          {label}
        </Txt>
        <Txt variant="label" style={styles.factValue}>
          {value}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flex: 1 },
  content: { flexGrow: 1 },
  hero: { alignItems: 'center', paddingTop: 8, paddingBottom: 24 },
  disc: {
    width: 248,
    height: 248,
    borderRadius: 124,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: { width: '100%', height: '100%' },
  sheet: { flex: 1, gap: 18, paddingBottom: 16 },
  about: { gap: 4 },
  heading: { fontSize: 16 },
  facts: { flexDirection: 'row', gap: 12 },
  fact: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16 },
  factIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  factValue: { fontSize: 13, lineHeight: 18 },
  action: { paddingHorizontal: 16, paddingTop: 8 },
});
