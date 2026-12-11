// Money and number helpers used across the screens.
import { CURRENCY } from '@/constants/store';

// 1200 -> "1,200"
export function groupDigits(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// 120 -> "Rs. 120"
export function rs(value: number): string {
  return `${CURRENCY} ${groupDigits(value)}`;
}
