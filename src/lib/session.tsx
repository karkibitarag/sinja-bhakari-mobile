// Who is signed in. For now this is kept in memory only: closing the app signs you out.
// It will be replaced by real sign-in (Supabase) during the database step.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

// guest: can browse and fill a cart; signing in is asked for at checkout, orders and account.
export type Role = 'guest' | 'customer' | 'staff' | 'admin' | null;

type SessionValue = {
  role: Role;
  signInAs: (role: 'guest' | 'customer' | 'staff' | 'admin') => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionValue>({
  role: null,
  signInAs: () => {},
  signOut: () => {},
});

export function SessionProvider({ children }: PropsWithChildren) {
  // Start signed out, so the app opens on the sign-in screen. From there people can still browse as a guest.
  const [role, setRole] = useState<Role>(null);

  const value = useMemo<SessionValue>(
    () => ({
      role,
      signInAs: (next) => setRole(next),
      signOut: () => setRole(null),
    }),
    [role],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  return useContext(SessionContext);
}
