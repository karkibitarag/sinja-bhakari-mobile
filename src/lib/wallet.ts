// Opens eSewa or Khalti for one order and waits until the customer is back.
// Whether the money arrived is asked by our server from the wallet itself (supabase/functions/wallet), so nothing
// that happens on this phone can mark an order as paid.
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import type { OperationsValue } from '@/lib/operations';

export async function payWithWallet(
  no: string,
  wallet: 'esewa' | 'khalti',
  { startWallet, checkWallets }: Pick<OperationsValue, 'startWallet' | 'checkWallets'>,
): Promise<void> {
  const back = Linking.createURL(`/order/${no}`);
  const page = await startWallet(no, wallet, back);
  if (page === '') return; // the demo has no wallet to open
  if (Platform.OS === 'web') {
    window.location.assign(page); // the wallet sends the browser back to the order
    return;
  }
  await WebBrowser.openAuthSessionAsync(page, back);
  await checkWallets();
}
