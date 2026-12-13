// Form checks shared by the sign-in, account and staff screens.

// Nepali mobile numbers: 10 digits, starting 96, 97 or 98.
export function isNepaliMobile(value: string): boolean {
  return /^9[678]\d{8}$/.test(value);
}

// Customers can sign in with a Gmail address.
export function isGmail(value: string): boolean {
  return /^[a-z0-9](\.?[a-z0-9_+-])*@gmail\.com$/i.test(value.trim());
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

// For passwords people choose. Must not be shorter than the minimum set in Supabase.
export const MIN_PASSWORD = 8;
