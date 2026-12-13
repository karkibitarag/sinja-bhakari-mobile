import { Redirect } from 'expo-router';

import { type Role, useSession } from '@/lib/session';

// The first screen for each role. Signed out, that is the sign-in screen.
function startFor(role: Role) {
  if (role === null) return '/sign-in';
  if (role === 'staff') return '/staff-orders';
  if (role === 'admin') return '/dashboard';
  return '/';
}

// A screen that is not open for the current sign-in (for example a page opened directly, or reloaded in the browser)
// goes back to the start. The app itself also starts here: "/" is the shop, which is closed until someone signs in
// or chooses to browse.
export default function NotFoundScreen() {
  const { role } = useSession();
  return <Redirect href={startFor(role)} />;
}
