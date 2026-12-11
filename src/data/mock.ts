// Sample data for the interface stage. This file is replaced by the database
// later, so screens should only read from it through the functions below.
import type { ImageSourcePropType } from 'react-native';

export type Product = {
  id: string;
  name: string;
  unit: string;
  price: number;
  category: string;
  stock: number;
  image: ImageSourcePropType;
};

export const categories = ['All', 'Fruits', 'Dairy', 'Bakery', 'Grains', 'Oils'];

export const products: Product[] = [
  {
    id: 'p-apple',
    name: 'Fresh apples',
    unit: 'per kg',
    price: 250,
    category: 'Fruits',
    stock: 40,
    image: require('@/assets/images/apple.jpg'),
  },
  {
    id: 'p-milk',
    name: 'Fresh milk',
    unit: '1 L',
    price: 100,
    category: 'Dairy',
    stock: 25,
    image: require('@/assets/images/milk.jpg'),
  },
  {
    id: 'p-bread',
    name: 'Brown bread',
    unit: '400 g',
    price: 80,
    category: 'Bakery',
    stock: 12,
    image: require('@/assets/images/bread.jpg'),
  },
  {
    id: 'p-rice',
    name: 'Basmati rice',
    unit: '5 kg',
    price: 900,
    category: 'Grains',
    stock: 0,
    image: require('@/assets/images/rice.jpg'),
  },
  {
    id: 'p-oil',
    name: 'Cooking oil',
    unit: '1 L',
    price: 320,
    category: 'Oils',
    stock: 18,
    image: require('@/assets/images/cookingoil.jpg'),
  },
];

export function findProduct(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export type OrderStatus = 'New' | 'Packed' | 'Out for delivery' | 'Delivered';

export type Order = {
  no: string;
  date: string;
  customer: string;
  address: string;
  total: number;
  items: number;
  status: OrderStatus;
};

export const orders: Order[] = [
  {
    no: 'KM-482901',
    date: '11 Dec, 6:40 PM',
    customer: 'Sita Gurung',
    address: 'Baneshwor, Kathmandu',
    total: 540,
    items: 3,
    status: 'New',
  },
  {
    no: 'KM-482899',
    date: '11 Dec, 5:10 PM',
    customer: 'Hari Thapa',
    address: 'Jawalakhel, Lalitpur',
    total: 1040,
    items: 4,
    status: 'Packed',
  },
  {
    no: 'KM-482890',
    date: '11 Dec, 3:25 PM',
    customer: 'Gita Gurung',
    address: 'Koteshwor, Kathmandu',
    total: 320,
    items: 1,
    status: 'Out for delivery',
  },
  {
    no: 'KM-482871',
    date: '10 Dec, 7:15 PM',
    customer: 'Ram Shrestha',
    address: 'Kalanki, Kathmandu',
    total: 760,
    items: 2,
    status: 'Delivered',
  },
];
