import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const categories = [
  { name: "Fruits", icon: "🍎" },
  { name: "Vegetables", icon: "🥦" },
  { name: "Dairy", icon: "🥛" },
  { name: "Bakery", icon: "🍞" },
  { name: "Drinks", icon: "🥤" },
];

const products = [
  { name: "Fresh Apples", price: "Rs. 250", icon: "🍎" },
  { name: "Fresh Milk", price: "Rs. 100", icon: "🥛" },
  { name: "Brown Bread", price: "Rs. 80", icon: "🍞" },
  { name: "Green Broccoli", price: "Rs. 180", icon: "🥦" },
];

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Store Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.storeName}>SINJA BHAKARI</Text>
            <Text style={styles.subtitle}>Super Store</Text>
            <Text style={styles.location}>📍 Delivering to your location</Text>
          </View>

          <Pressable style={styles.cartButton}>
            <Text style={styles.cartIcon}>🛒</Text>
          </Pressable>
        </View>

        {/* Search Bar */}
        <TextInput
          style={styles.search}
          placeholder="Search for groceries..."
          placeholderTextColor="#888"
        />

        {/* Categories */}
        <Text style={styles.sectionTitle}>Shop by Category</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map((category) => (
            <Pressable key={category.name} style={styles.category}>
              <Text style={styles.categoryIcon}>{category.icon}</Text>
              <Text style={styles.categoryName}>{category.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Promotional Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Freshness Delivered!</Text>
          <Text style={styles.bannerSubtitle}>
            Your daily groceries, just a tap away.
          </Text>
          <Text style={styles.bannerEmoji}>🛍️</Text>
        </View>

        {/* Featured Products */}
        <Text style={styles.sectionTitle}>Popular Products</Text>

        <View style={styles.productContainer}>
          {products.map((product) => (
            <View key={product.name} style={styles.productCard}>
              <Text style={styles.productImage}>{product.icon}</Text>

              <Text style={styles.productName}>{product.name}</Text>

              <Text style={styles.productPrice}>{product.price}</Text>

              <Pressable style={styles.addButton}>
                <Text style={styles.addButtonText}>+ Add</Text>
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAF7",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },

  storeName: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#176B3A",
  },

  subtitle: {
    fontSize: 15,
    color: "#333",
  },

  location: {
    fontSize: 12,
    color: "#777",
    marginTop: 8,
  },

  cartButton: {
    backgroundColor: "#E4F2E8",
    padding: 12,
    borderRadius: 12,
  },

  cartIcon: {
    fontSize: 25,
  },

  search: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    fontSize: 15,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#222",
    marginHorizontal: 20,
    marginTop: 25,
    marginBottom: 15,
  },

  category: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    marginLeft: 12,
    borderRadius: 12,
    minWidth: 85,
  },

  categoryIcon: {
    fontSize: 30,
  },

  categoryName: {
    fontSize: 12,
    marginTop: 8,
    color: "#333",
  },

  banner: {
    backgroundColor: "#176B3A",
    margin: 20,
    padding: 22,
    borderRadius: 16,
  },

  bannerTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
  },

  bannerSubtitle: {
    color: "#E5F5E9",
    fontSize: 13,
    marginTop: 8,
    maxWidth: "75%",
  },

  bannerEmoji: {
    fontSize: 45,
    position: "absolute",
    right: 15,
    top: 25,
  },

  productContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  productCard: {
    backgroundColor: "#FFFFFF",
    width: "48%",
    padding: 15,
    borderRadius: 14,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#EEEEEE",
  },

  productImage: {
    fontSize: 45,
    textAlign: "center",
    marginBottom: 12,
  },

  productName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },

  productPrice: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#176B3A",
    marginTop: 8,
  },

  addButton: {
    backgroundColor: "#176B3A",
    padding: 9,
    borderRadius: 8,
    marginTop: 12,
    alignItems: "center",
  },

  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
