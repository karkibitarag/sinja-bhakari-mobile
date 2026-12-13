import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
// `type Href` = Expo Router's own "valid route" type, used for the cast below
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { Product } from "@/types";
import { formatPrice } from "@/utils/pricing";
import { useRouter, type Href } from "expo-router";
import { colors } from "../theme";

export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter();

  const qty = useCartStore(
    (s) => s.items.find((i) => i.id === product.id)?.qty ?? 0,
  );
  const addItem = useCartStore((s) => s.addItem);
  const decreaseItem = useCartStore((s) => s.decreaseItem);

  // Selector returns a boolean, so the card re-renders only when THIS product's
  // saved/unsaved state flips, not whenever any other product is hearted.
  const wished = useWishlistStore((s) => s.ids.includes(product.id));
  const toggleWish = useWishlistStore((s) => s.toggle);

  const hasDiscount = !!product.mrp && product.mrp > product.price;

  return (
    <Pressable
      style={styles.card}
      // CHANGED: the id goes straight into the path string → "/product/3".
      // `as Href` tells TypeScript this string is a valid route, even before
      // the generated route list refreshes. Behaviour is identical at runtime.
      onPress={() => router.push(`/product/${product.id}` as Href)}
    >
      <View style={styles.imageBox}>
        <Image source={product.image} style={styles.image} resizeMode="cover" />

        {/* Heart sits on top of the image. It is its own Pressable, so tapping it
            does not open the detail screen. */}
        <Pressable
          style={styles.heartBtn}
          onPress={() => toggleWish(product.id)}
          hitSlop={8}
        >
          <Ionicons
            name={wished ? "heart" : "heart-outline"}
            size={18}
            color={wished ? colors.danger : colors.muted}
          />
        </Pressable>
      </View>

      <View style={styles.info}>
        <Text style={styles.name}>{product.name}</Text>
        <Text style={styles.unit}>{product.unit}</Text>

        <View style={styles.bottom}>
          <View>
            <Text style={styles.price}>{formatPrice(product.price)}</Text>
            {hasDiscount && (
              <Text style={styles.mrp}>{formatPrice(product.mrp!)}</Text>
            )}
          </View>

          {qty === 0 ? (
            <Pressable
              style={styles.addButton}
              onPress={() => addItem(product.id)}
            >
              <Ionicons name="add" size={21} color="#FFF" />
            </Pressable>
          ) : (
            <View style={styles.stepper}>
              <Pressable onPress={() => decreaseItem(product.id)} hitSlop={8}>
                <Ionicons name="remove" size={18} color="#FFF" />
              </Pressable>
              <Text style={styles.qty}>{qty}</Text>
              <Pressable onPress={() => addItem(product.id)} hitSlop={8}>
                <Ionicons name="add" size={18} color="#FFF" />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "48%",
    backgroundColor: colors.surface,
    borderRadius: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#EDF0EB",
    overflow: "hidden",
  },
  imageBox: { height: 135, backgroundColor: "#F1F3EF", padding: 8 },
  image: { width: "100%", height: "100%", borderRadius: 10 },
  heartBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  info: { padding: 12 },
  name: { fontSize: 13, fontWeight: "700", color: colors.dark },
  unit: { fontSize: 11, color: colors.muted, marginTop: 5 },
  bottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 13,
  },
  price: { fontSize: 14, fontWeight: "800", color: colors.primary },
  mrp: {
    fontSize: 11,
    color: colors.muted,
    textDecorationLine: "line-through",
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    height: 32,
  },
  qty: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 13,
    minWidth: 14,
    textAlign: "center",
  },
});
