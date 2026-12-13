import { SettingsPanel } from '@/components/settings-panel';

// Language, appearance and sign out for admins. The panel itself is shared with staff.
export default function AdminSettingsScreen() {
  return <SettingsPanel title="Settings" showBack />;
}
