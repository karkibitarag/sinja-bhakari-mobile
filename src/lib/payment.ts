// Online payment methods. The method name shown on each payment screen comes from here.
export type PayMethod = 'esewa' | 'khalti' | 'banking';

export const payMethodLabel: Record<PayMethod, string> = {
  esewa: 'eSewa',
  khalti: 'Khalti',
  banking: 'your bank app',
};

// Reads the method from a route param, falling back to eSewa for unknown values.
export function toPayMethod(value: string | string[] | undefined): PayMethod {
  const v = Array.isArray(value) ? value[0] : value;
  return v === 'khalti' || v === 'banking' ? v : 'esewa';
}
