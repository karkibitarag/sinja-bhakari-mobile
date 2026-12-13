// The icon for each department, used in the home row and as the stand-in for missing photos.
import type { IconName } from '@/components/ui/icon';
import { departmentOf } from '@/data/mock';

const icons: Record<string, IconName> = {
  'Local Products': 'local',
  Grocery: 'grocery',
  'Vegetables & Fruits': 'produce',
  'Dairy, Meat & Eggs': 'dairy',
  'Bakery & Snacks': 'bakery',
  Beverages: 'drinks',
  'Household & Cleaning': 'cleaning',
  'Personal Care': 'care',
  'Pharmacy & Health': 'health',
  'Electronics & Mobile': 'electronics',
  'Fashion & Footwear': 'fashion',
  'Home & Furniture': 'furniture',
  'Hardware & Building': 'hardware',
  'Stationery & Printing': 'stationery',
  'Toys & Sports': 'toys',
};

export function departmentIcon(department: string): IconName {
  return icons[department] ?? 'photo';
}

// The icon for a product's category.
export function iconOf(category: string): IconName {
  return departmentIcon(departmentOf(category) ?? '');
}
