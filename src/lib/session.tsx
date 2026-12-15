// Who is signed in, and which area of the app that opens.
//
//   role        opens                         how to get it
//   ---------   ---------------------------   ------------------------------------------
//   null        the sign-in screens           app just opened, or signed out
//   guest       the shop, without an account  "Browse the shop first"
//   customer    the shop                      mobile number or Gmail, with a password or a code
//   staff       packing, stock, deliveries    "Staff sign in", email and password
//   admin       dashboard, payments, bills    "Admin sign in", email and password
//
// Each sign-in accepts only its own kind of account.
//
// The guards are in src/app/_layout.tsx. They only decide what is shown: the database checks the role again
// on every request, so changing the app cannot open someone else's data.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import type { SupabaseClient } from '@supabase/supabase-js';

import { stopPush } from '@/lib/push';
import { StoreError, toStoreError } from '@/lib/store/errors';
import { db, isLive } from '@/lib/supabase';

export type Role = 'guest' | 'customer' | 'staff' | 'admin' | null;

// The two work sign-ins. Each opens only for accounts with that role.
export type WorkArea = 'staff' | 'admin';

// Where a sign-in code is sent: one of the two.
export type Contact = { phone?: string; email?: string };

// One row of the profiles table.
export type Account = {
  id: string;
  role: 'customer' | 'staff' | 'admin';
  blocked: boolean;
  email: string | null;
  name: string;
  phone: string;
  area: string;
  ward: string;
  tole: string;
  house: string;
  address: string;
  note: string;
  // What this person wants to be told about
  notify_orders: boolean;
  notify_stock: boolean;
  notify_deliveries: boolean;
};

type SessionValue = {
  role: Role;
  userId: string | null;
  account: Account | null; // live mode only
  ready: boolean; // false while the saved sign-in is being read
  offline: boolean; // signed in, but the account could not be loaded
  reloadAccount: () => Promise<void>;
  browseAsGuest: () => void;
  // These throw a StoreError with a sentence to show when they do not work.
  // "Create account" passes the new password along. It is set on the account once the code is right.
  sendCode: (to: Contact, newPassword?: string) => Promise<void>;
  confirmCode: (to: Contact, code: string) => Promise<void>;
  signInCustomer: (to: Contact, password: string) => Promise<void>;
  signInEmployee: (area: WorkArea, email: string, password: string) => Promise<void>;
  // Forgotten password, for customers and employees: send a code, then use it to set a new password.
  sendPasswordCode: (to: Contact) => Promise<void>;
  setNewPassword: (to: Contact, code: string, password: string) => Promise<void>;
  signOut: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  return isLive ? <LiveSession>{children}</LiveSession> : <DemoSession>{children}</DemoSession>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

// ---------------------------------------------------------------- demo: no server, any code works

// In the demo this is the only admin account. Every other email is a staff account.
export const DEMO_ADMIN = 'admin@example.com';

function DemoSession({ children }: PropsWithChildren) {
  const [role, setRole] = useState<Role>(null);

  const value = useMemo<SessionValue>(
    () => ({
      role,
      userId: null,
      account: null,
      ready: true,
      offline: false,
      reloadAccount: async () => {},
      browseAsGuest: () => setRole('guest'),
      sendCode: async () => {},
      confirmCode: async () => setRole('customer'),
      signInCustomer: async () => setRole('customer'),
      signInEmployee: async (area, email) => {
        const actual: WorkArea = email.trim().toLowerCase() === DEMO_ADMIN ? 'admin' : 'staff';
        if (actual !== area) throw toStoreError(`use_${actual}_sign_in`);
        setRole(area);
      },
      sendPasswordCode: async () => {},
      setNewPassword: async () => {},
      signOut: () => setRole(null),
    }),
    [role],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

// ---------------------------------------------------------------- live: accounts in Supabase

async function loadAccount(id: string): Promise<Account> {
  const { data, error } = await db()
    .from('profiles')
    .select('id, role, blocked, email, name, phone, area, ward, tole, house, address, note, notify_orders, notify_stock, notify_deliveries')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as Account;
}

// For the customer sign-in: store accounts have their own sign-ins.
async function loadCustomer(id: string): Promise<Account> {
  const account = await loadAccount(id);
  if (account.role !== 'customer') {
    await db().auth.signOut({ scope: 'local' });
    throw toStoreError(`use_${account.role}_sign_in`);
  }
  return account;
}

const toSupabase = (to: Contact) => (to.email ? { email: to.email } : { phone: `+977${to.phone}` });

const contactOf = (to: Contact) => to.email ?? to.phone ?? '';
type SignInWithPassword = Parameters<SupabaseClient['auth']['signInWithPassword']>[0];

// Supabase's own messages are in technical English, so show one of ours.
function authError(error: { status?: number; message: string }, otherwise: string): StoreError {
  if (error.status === 429) return new StoreError('Too many tries. Wait a minute and try again.');
  if (/fetch|network/i.test(error.message)) return new StoreError('No connection. Check your internet and try again.');
  return new StoreError(otherwise);
}

function LiveSession({ children }: PropsWithChildren) {
  // undefined: the saved sign-in has not been read yet
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [account, setAccount] = useState<Account | null>(null);
  const [guest, setGuest] = useState(false);
  const [offline, setOffline] = useState(false);
  const [ready, setReady] = useState(false);
  // True while someone is signing in by hand. The sign-in function then loads the account itself,
  // so the area opens only when it is finished and checkout can be returned to.
  const signingIn = useRef(false);
  // The password typed on "Create account", kept only until the code is checked. Never saved on the phone.
  const chosen = useRef<{ contact: string; password: string } | null>(null);

  // 1. Follow Supabase: it tells us about the saved sign-in, new sign-ins and sign-outs.
  useEffect(() => {
    const { data } = db().auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      if (!session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // 2. Someone is signed in: load their account, which holds the role.
  useEffect(() => {
    if (!userId || signingIn.current) return;
    let current = true;
    loadAccount(userId)
      .then((next) => {
        if (!current) return;
        setAccount(next);
        setOffline(false);
      })
      .catch(() => current && setOffline(true))
      .finally(() => setReady(true));
    return () => {
      current = false;
    };
  }, [userId]);

  const reloadAccount = useCallback(async () => {
    if (!userId) return;
    try {
      setAccount(await loadAccount(userId));
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [userId]);

  const value = useMemo<SessionValue>(() => {
    const mine = userId && account?.id === userId ? account : null; // never the last person's account
    return {
      // 3. The role decides the area.
      role: mine ? mine.role : guest ? 'guest' : null,
      userId: userId ?? null,
      account: mine,
      ready,
      offline: offline && !!userId && !mine,
      reloadAccount,
      browseAsGuest: () => setGuest(true),

      sendCode: async (to, newPassword) => {
        if (newPassword) chosen.current = { contact: contactOf(to), password: newPassword };
        const { error } = await db().auth.signInWithOtp(toSupabase(to) as { phone: string });
        if (error) throw authError(error, 'We could not send the code. Check it and try again.');
      },

      confirmCode: async (to, code) => {
        signingIn.current = true;
        try {
          const { data, error } = await db().auth.verifyOtp(
            to.email
              ? { email: to.email, token: code, type: 'email' }
              : { phone: `+977${to.phone}`, token: code, type: 'sms' },
          );
          if (error || !data.user) {
            throw authError(error ?? { message: '' }, 'This code is wrong or too old. Try again or ask for a new one.');
          }
          const password = chosen.current?.contact === contactOf(to) ? chosen.current.password : null;
          chosen.current = null;
          const next = await loadCustomer(data.user.id);
          // If this fails the person is still signed in, and "Forgot password?" can set one later.
          if (password) await db().auth.updateUser({ password });
          setAccount(next);
          setOffline(false);
          setGuest(false);
        } finally {
          signingIn.current = false;
        }
      },

      signInCustomer: async (to, password) => {
        signingIn.current = true;
        try {
          const { data, error } = await db().auth.signInWithPassword({ ...toSupabase(to), password } as SignInWithPassword);
          if (error) throw authError(error, 'The number, Gmail or password is wrong. You can also sign in with a code.');
          setAccount(await loadCustomer(data.user.id));
          setOffline(false);
          setGuest(false);
        } finally {
          signingIn.current = false;
        }
      },

      signInEmployee: async (area, email, password) => {
        signingIn.current = true;
        try {
          const { data, error } = await db().auth.signInWithPassword({ email: email.trim(), password });
          if (error) throw authError(error, 'The email or password is wrong.');
          try {
            // The database decides whether this account belongs on this sign-in.
            const checked = await db().rpc('check_work_sign_in', { p_area: area });
            if (checked.error) throw checked.error;
            setAccount(await loadAccount(data.user.id));
          } catch (problem) {
            await db().auth.signOut({ scope: 'local' }); // do not stay half signed in
            throw problem;
          }
          setOffline(false);
          setGuest(false);
        } finally {
          signingIn.current = false;
        }
      },

      sendPasswordCode: async (to) => {
        const { error } = to.email
          ? await db().auth.resetPasswordForEmail(to.email)
          : await db().auth.signInWithOtp({ phone: `+977${to.phone}`, options: { shouldCreateUser: false } });
        // Do not tell strangers whether a number has an account: carry on as if a code was sent, as email does.
        if (error?.code === 'otp_disabled') return;
        if (error) throw authError(error, 'We could not send the code. Check it and try again.');
      },

      setNewPassword: async (to, code, password) => {
        signingIn.current = true;
        try {
          const checked = await db().auth.verifyOtp(
            to.email
              ? { email: to.email, token: code, type: 'recovery' }
              : { phone: `+977${to.phone}`, token: code, type: 'sms' },
          );
          if (checked.error) {
            throw authError(checked.error, 'This code is wrong or too old. Try again or ask for a new one.');
          }
          const { error } = await db().auth.updateUser({ password });
          // Sign out everywhere, then sign in again with the new password.
          await db().auth.signOut();
          if (error) throw authError(error, 'Choose a different password and ask for a new code.');
        } finally {
          signingIn.current = false;
        }
      },

      signOut: () => {
        setGuest(false);
        setAccount(null);
        // This phone only. Its notifications stop first, while the server still knows who is asking.
        void stopPush().finally(() => db().auth.signOut({ scope: 'local' }));
      },
    };
  }, [userId, account, guest, offline, ready, reloadAccount]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
