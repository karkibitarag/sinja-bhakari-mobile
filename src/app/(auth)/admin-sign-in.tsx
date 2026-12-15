import { WorkSignIn } from '@/components/work-sign-in';

// The store owner and admins. Staff and customer accounts are refused here.
export default function AdminSignInScreen() {
  return <WorkSignIn area="admin" />;
}
