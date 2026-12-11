// Sample data for the interface stage. This file is replaced by the database
// later, so screens should only read from it through the helpers below.
import type { ImageSourcePropType } from 'react-native';

export type Product = {
  id: string;
  name: string;
  unit: string; // shown after the price, e.g. "kg" or "1 L"
  price: number;
  category: string;
  stock: number;
  description: string;
  licensePending?: boolean; // dairy and other licensed items: shown as not available yet
  image?: ImageSourcePropType; // photos from the repo; others show a placeholder
};

export const categories = ['Vegetables', 'Fruits', 'Dairy', 'Bakery', 'Grains', 'Oils'];

export const products: Product[] = [
  {
    id: 'p-tomato',
    name: 'Fresh tomatoes',
    unit: 'kg',
    price: 120,
    category: 'Vegetables',
    stock: 30,
    description: 'Picked fresh from local farms. Sold by weight.',
  },
  {
    id: 'p-potato',
    name: 'Potatoes',
    unit: 'kg',
    price: 60,
    category: 'Vegetables',
    stock: 50,
    description: 'Firm local potatoes. Sold by weight.',
  },
  {
    id: 'p-milk-full',
    name: 'Full cream milk',
    unit: '1 L',
    price: 120,
    category: 'Dairy',
    stock: 20,
    description: 'Full cream milk in a 1 litre pouch. Keep refrigerated.',
    image: require('@/assets/images/milk.jpg'),
  },
  {
    id: 'p-milk-toned',
    name: 'Toned milk',
    unit: '500 ml',
    price: 62,
    category: 'Dairy',
    stock: 15,
    description: 'Toned milk in a 500 ml pouch. Keep refrigerated.',
    image: require('@/assets/images/milk.jpg'),
  },
  {
    id: 'p-milk-powder',
    name: 'Milk powder',
    unit: '400 g tin',
    price: 540,
    category: 'Dairy',
    stock: 10,
    description: 'Dairy needs a licence before we can deliver it.',
    licensePending: true,
  },
  {
    id: 'p-bread',
    name: 'Brown bread',
    unit: '400 g',
    price: 80,
    category: 'Bakery',
    stock: 12,
    description: 'Baked this morning. Whole wheat loaf.',
    image: require('@/assets/images/bread.jpg'),
  },
  {
    id: 'p-rice',
    name: 'Basmati rice',
    unit: '5 kg',
    price: 900,
    category: 'Grains',
    stock: 0,
    description: 'Long grain basmati rice, 5 kg bag.',
    image: require('@/assets/images/rice.jpg'),
  },
  {
    id: 'p-oil',
    name: 'Cooking oil',
    unit: '1 L',
    price: 320,
    category: 'Oils',
    stock: 18,
    description: 'Refined cooking oil, 1 litre bottle.',
    image: require('@/assets/images/cookingoil.jpg'),
  },
  {
    id: 'p-lentils',
    name: 'Lentils',
    unit: '1 kg',
    price: 210,
    category: 'Grains',
    stock: 3,
    description: 'Split red lentils, 1 kg pack.',
  },
];

export function findProduct(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export type OrderStatus = 'New' | 'Packed' | 'Out for delivery' | 'Delivered';

export type CustomerOrder = {
  no: string;
  status: OrderStatus;
  total: number;
  placedAt: string;
  paidOnline: boolean;
};

export const customerOrders: CustomerOrder[] = [
  { no: 'KM-482913', status: 'New', total: 300, placedAt: '11 Dec, 09:14', paidOnline: false },
  { no: 'KM-482801', status: 'Delivered', total: 360, placedAt: '10 Dec, 12:11', paidOnline: false },
];

export function findCustomerOrder(no: string): CustomerOrder {
  return customerOrders.find((o) => o.no === no) ?? customerOrders[0];
}

export type StaffOrder = {
  no: string;
  time: string;
  items: number;
  total: number;
  ward: string;
  status: 'New' | 'Packed';
};

export const staffOrders: StaffOrder[] = [
  { no: 'KM-482931', time: '9:40 AM', items: 4, total: 540, ward: 'Ward 4, Kohalpur', status: 'New' },
  { no: 'KM-482926', time: '9:52 AM', items: 5, total: 760, ward: 'Ward 7, Kohalpur', status: 'New' },
  { no: 'KM-482924', time: '10:01 AM', items: 2, total: 310, ward: 'Ward 2, Kohalpur', status: 'Packed' },
];

export type Delivery = {
  no: string;
  status: 'On the way' | 'Packed';
  ward: string;
  items: number;
  amount: number;
  paidOnline: boolean;
  time: string;
  customer: string;
  phone: string;
  note: string;
};

export const deliveries: Delivery[] = [
  {
    no: 'KM-482903',
    status: 'On the way',
    ward: 'Ward 4, Kohalpur, Banke',
    items: 3,
    amount: 540,
    paidOnline: false,
    time: '9:40 AM',
    customer: 'Sita Gurung',
    phone: '+977 98XXXXXXXX',
    note: 'Gate is blue. Call on arrival.',
  },
  {
    no: 'KM-482907',
    status: 'Packed',
    ward: 'Ward 7, Kohalpur, Banke',
    items: 4,
    amount: 820,
    paidOnline: false,
    time: '10:05 AM',
    customer: 'Ram Thapa',
    phone: '+977 98XXXXXXXX',
    note: 'Second floor, bell says Thapa.',
  },
  {
    no: 'KM-482911',
    status: 'Packed',
    ward: 'Ward 2, Kohalpur, Banke',
    items: 2,
    amount: 490,
    paidOnline: true,
    time: '10:22 AM',
    customer: 'Maya Shrestha',
    phone: '+977 98XXXXXXXX',
    note: 'No note.',
  },
];
