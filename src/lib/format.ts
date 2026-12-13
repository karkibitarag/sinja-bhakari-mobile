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

// An ISO time as people read it: "14:05" today, "11 Dec, 14:05" before that.
export function when(iso: string): string {
  const date = new Date(iso);
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === new Date().toDateString()) return time;
  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time}`;
}
