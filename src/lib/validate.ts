// Form checks shared by the sign-in, account and staff screens.

// Nepali mobile numbers: 10 digits, starting 96, 97 or 98.
export function isNepaliMobile(value: string): boolean {
  return /^9[678]\d{8}$/.test(value);
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
