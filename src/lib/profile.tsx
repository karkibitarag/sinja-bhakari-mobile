// The customer's delivery details, kept in memory until the database step.
// Create account saves them, checkout and the account screen read them.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type Profile = {
  name: string;
  phone: string;
  area: string;
  address: string;
  note: string;
};

// Sample customer shown in the demo until someone creates an account.
const demoProfile: Profile = {
  name: 'Sita Gurung',
  phone: '98XXXXXXXX',
  area: 'Ward 10, Kohalpur, Banke',
  address: 'Ward 10, Kohalpur, Banke',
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
