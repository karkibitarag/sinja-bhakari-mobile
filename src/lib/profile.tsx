// The customer's name, phone and delivery address. "Create account" and the Account screen change them,
// checkout reads them.
//   Demo: one sample customer, kept in memory.
//   Live: saved in the profiles table, so they are there on every phone the customer signs in on.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { type Account, useSession } from '@/lib/session';
import { toStoreError } from '@/lib/store/errors';
import { db, isLive } from '@/lib/supabase';
import { isNepaliMobile } from '@/lib/validate';

export type Profile = {
  name: string;
  phone: string; // 10 digits, without +977
  email?: string; // set when the customer signs in with Gmail
  area: string; // municipality and district
  ward: string;
  tole: string;
  house: string; // house number or landmark, optional
  address: string; // built from the parts above
  note: string;
};

// The one address line used on orders and bills.
export function composeAddress(parts: { house: string; tole: string; ward: string; area: string }): string {
  return [parts.house.trim(), parts.tole.trim(), parts.ward.trim() ? `Ward ${parts.ward.trim()}` : '', parts.area.trim()]
    .filter((part) => part !== '')
    .join(', ');
}

// Enough to deliver an order. The database checks the same three before it accepts one.
export function isComplete(profile: Profile): boolean {
  return profile.name !== '' && profile.address !== '' && (!isLive || isNepaliMobile(profile.phone));
}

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

const emptyProfile: Profile = { name: '', phone: '', area: '', ward: '', tole: '', house: '', address: '', note: '' };

type ProfileValue = {
  profile: Profile;
  // Throws a StoreError when the details could not be saved.
  saveProfile: (next: Profile) => Promise<void>;
};

const ProfileContext = createContext<ProfileValue | null>(null);

export function ProfileProvider({ children }: PropsWithChildren) {
  return isLive ? <LiveProfile>{children}</LiveProfile> : <DemoProfile>{children}</DemoProfile>;
}

export function useProfile(): ProfileValue {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile must be used inside ProfileProvider');
  return value;
}

// ---------------------------------------------------------------- demo

function DemoProfile({ children }: PropsWithChildren) {
  const [profile, setProfile] = useState<Profile>(demoProfile);
  const value = useMemo<ProfileValue>(() => ({ profile, saveProfile: async (next) => setProfile(next) }), [profile]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

// ---------------------------------------------------------------- live

function fromAccount(a: Account): Profile {
  const { name, phone, area, ward, tole, house, address, note } = a;
  return { name, phone, email: a.email ?? undefined, area, ward, tole, house, address, note };
}

// The draft belongs to this account only when it was made for the same Gmail or mobile number.
function belongsTo(draft: Profile, account: Account): boolean {
  return draft.email ? draft.email === account.email : draft.phone === account.phone;
}

function LiveProfile({ children }: PropsWithChildren) {
  const { account, reloadAccount } = useSession();
  // "Create account" is filled in before the code is checked, so there is no account to save to yet.
  // The details wait here and are saved as soon as the person is signed in.
  const draft = useRef<Profile | null>(null);

  const write = useCallback(
    async (id: string, next: Profile) => {
      const { name, phone, area, ward, tole, house, address, note } = next;
      const { error } = await db()
        .from('profiles')
        .update({ name, phone, area, ward, tole, house, address, note })
        .eq('id', id);
      if (error) throw toStoreError(error);
      await reloadAccount();
    },
    [reloadAccount],
  );

  useEffect(() => {
    const waiting = draft.current;
    if (!account || !waiting) return;
    draft.current = null;
    // If this fails the details are simply still empty, and checkout asks for them.
    if (belongsTo(waiting, account)) write(account.id, waiting).catch(() => {});
  }, [account, write]);

  const value = useMemo<ProfileValue>(
    () => ({
      profile: account ? fromAccount(account) : emptyProfile,
      saveProfile: async (next) => {
        if (account) await write(account.id, next);
        else draft.current = next;
      },
    }),
    [account, write],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}
