import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ProductCard from "@/components/ProductCard";
import { categories, products } from "@/data/products";
import { selectCount, useCartStore } from "@/store/cartStore";
import { colors } from "@/theme";

export default function HomeScreen() {
  const router = useRouter(); // used to open the Cart tab and the Search screen

  // Local state: only this screen cares which category chip is selected.
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Shared state: total quantity across the whole cart, read from the global store.
  const cartCount = useCartStore(selectCount);

  // Search lives on its own screen now, so Home only filters by category.
  // useMemo recomputes only when selectedCategory changes.
  const filteredProducts = useMemo(
    () =>
      selectedCategory === "All"
        ? products
        : products.filter((p) => p.category === selectedCategory),
    [selectedCategory],
  );

  return (
    // edges={["top"]}: the tab bar already handles the bottom edge
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* No backgroundColor prop: it's removed from newer React Native types */}
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>SINJA BHAKARI</Text>
            <Text style={styles.brandSubtitle}>Your neighbourhood store</Text>

            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={15}
                color={colors.primary}
              />
              <Text style={styles.locationText}>
                Delivering to your location
              </Text>
              <Ionicons name="chevron-down" size={14} color={colors.primary} />
            </View>
          </View>

          {/* Bag icon opens the Cart tab; the badge shows the live item count */}
          <Pressable
            style={styles.cartButton}
            onPress={() => router.push("/cart")}
          >
            <Ionicons name="bag-outline" size={24} color={colors.dark} />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* SEARCH BAR: looks like an input but is a button that opens the Search screen */}
        <Pressable
          style={styles.searchContainer}
          onPress={() => router.push("/search")}
        >
          <Ionicons name="search-outline" size={21} color={colors.muted} />
          <Text style={styles.searchPlaceholder}>
            Search products, groceries...
          </Text>
          <Ionicons name="options-outline" size={21} color={colors.primary} />
        </Pressable>

        {/* PROMOTIONAL BANNER */}
        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerLabel}>FRESHNESS EVERY DAY</Text>
            <Text style={styles.bannerTitle}>
              Everything you need,{"\n"}all in one place.
            </Text>
            <Text style={styles.bannerSubtitle}>
              Quality groceries for your everyday needs.
            </Text>
          </View>

          <View style={styles.bannerDecoration}>
            <Ionicons name="leaf" size={64} color="#A9D7B6" />
          </View>
        </View>

        {/* CATEGORIES */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Shop by category</Text>
          <Text style={styles.sectionCaption}>Explore</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => {
            const active = selectedCategory === category.name;
            return (
              <Pressable
                key={category.name}
                onPress={() => setSelectedCategory(category.name)}
                style={[styles.categoryItem, active && styles.categoryActive]}
              >
                <Ionicons
                  name={category.icon as any}
                  size={23}
                  color={active ? "#FFFFFF" : colors.primary}
                />
                <Text
                  style={[
                    styles.categoryText,
                    active && styles.categoryTextActive,
                  ]}
                >
                  {category.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* POPULAR PRODUCTS */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Popular products</Text>
            <Text style={styles.sectionDescription}>
              Everyday essentials, picked for you
            </Text>
          </View>
          <Text style={styles.sectionCaption}>
            {filteredProducts.length} items
          </Text>
        </View>

        {/* The grid decides the layout (2 per row); ProductCard draws each card */}
        <View style={styles.productGrid}>
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </View>

        {filteredProducts.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={35} color={colors.muted} />
            <Text style={styles.emptyText}>No products found</Text>
            <Text style={styles.emptySubtext}>Try another category.</Text>
          </View>
        )}

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerTitle}>SINJA BHAKARI</Text>
          <Text style={styles.footerText}>
            Quality products. Everyday convenience.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 20,
  },
  brand: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 1.3,
    color: colors.primary,
  },
  brandSubtitle: { fontSize: 12, color: colors.muted, marginTop: 3 },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 13,
    gap: 5,
  },
  locationText: { fontSize: 12, color: colors.dark, fontWeight: "500" },

  cartButton: {
    width: 46,
    height: 46,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  cartBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: colors.primary,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  cartBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "bold" },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    paddingHorizontal: 15,
    height: 52,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E9EDE8",
    gap: 11,
  },
  searchPlaceholder: { flex: 1, fontSize: 14, color: "#9AA39D" },

  banner: {
    backgroundColor: colors.primaryDark,
    marginHorizontal: 20,
    marginTop: 23,
    borderRadius: 18,
    padding: 21,
    minHeight: 172,
    overflow: "hidden",
    justifyContent: "center",
  },
  bannerContent: { zIndex: 1 },
  bannerLabel: {
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: "700",
    color: "#B8D9C3",
    marginBottom: 12,
  },
  bannerTitle: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  bannerSubtitle: { fontSize: 11, color: "#D5E7DA", marginTop: 9 },
  bannerDecoration: {
    position: "absolute",
    right: 17,
    bottom: 18,
    opacity: 0.8,
    transform: [{ rotate: "-20deg" }],
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 21,
    marginTop: 28,
    marginBottom: 15,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.dark },
  sectionCaption: { fontSize: 12, fontWeight: "600", color: colors.primary },
  sectionDescription: { fontSize: 11, color: colors.muted, marginTop: 4 },

  categoryList: { paddingHorizontal: 20, gap: 10 },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 12,
  },
  categoryActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: { fontSize: 12, fontWeight: "600", color: colors.dark },
  categoryTextActive: { color: "#FFFFFF" },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 10,
  },

  emptyState: { alignItems: "center", paddingVertical: 45 },
  emptyText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.dark,
    marginTop: 12,
  },
  emptySubtext: { fontSize: 12, color: colors.muted, marginTop: 5 },

  footer: {
    alignItems: "center",
    paddingVertical: 30,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerTitle: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 2,
  },
  footerText: { fontSize: 11, color: colors.muted, marginTop: 7 },
});
