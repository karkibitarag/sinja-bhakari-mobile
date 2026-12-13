// The customer's delivery details, kept in memory until the database step.
// Create account saves them, checkout and the account screen read them.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type Profile = {
  name: string;
  phone: string;
  email?: string; // set when the customer signs in with Gmail
  area: string; // municipality and district
  ward: string;
  tole: string;
  house: string; // house number or landmark, optional
  address: string; // built from the parts above
  note: string;
};

// The one address line used on orders and receipts.
export function composeAddress(parts: { house: string; tole: string; ward: string; area: string }): string {
  return [parts.house.trim(), parts.tole.trim(), parts.ward.trim() ? `Ward ${parts.ward.trim()}` : '', parts.area.trim()]
    .filter((part) => part !== '')
    .join(', ');
}

// Sample customer shown in the demo until someone creates an account.
const demoProfile: Profile = {
  name: 'Sita Gurung',
  phone: '98XXXXXXXX',
  area: 'Kohalpur, Banke',
  ward: '10',
  tole: 'Bus park',
  house: '',
  address: 'Bus park, Ward 10, Kohalpur, Banke',
  note: 'Gate is blue. Call on arrival.',
};

type ProfileValue = {
  profile: Profile;
  saveProfile: (next: Profile) => void;
};

const ProfileContext = createContext<ProfileValue>({
  profile: demoProfile,
  saveProfile: () => {},
});

export function ProfileProvider({ children }: PropsWithChildren) {
  const [profile, setProfile] = useState<Profile>(demoProfile);

  const value = useMemo<ProfileValue>(() => ({ profile, saveProfile: setProfile }), [profile]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileValue {
  return useContext(ProfileContext);
}
