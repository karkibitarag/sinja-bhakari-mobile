// Store details shown in the app. Change them here, in one place.
// The brand name is not final yet (the client will decide), so keep it in this file.
export const STORE_NAME = 'Koseli Mart';
export const STORE_NAME_NE = 'कोसेली मार्ट';
export const CURRENCY = 'Rs.';

// Printed on bills and shown to customers. These are placeholders until the client gives the real ones.
export const STORE_ADDRESS = 'Kohalpur, Banke';
export const STORE_PHONE = '+977 01-XXXXXXX';
export const STORE_PAN = ''; // PAN or VAT number. Left out of the bill while it is empty.

// Where customers send online payments. An admin checks that the money arrived before the order counts as paid.
export const STORE_ACCOUNTS = {
  esewa: 'eSewa ID 98XXXXXXXX',
  khalti: 'Khalti ID 98XXXXXXXX',
  banking: 'Bank account XXXXXXXXXXXX',
} as const;
