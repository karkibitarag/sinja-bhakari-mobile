// Who is signed in. For now this is kept in memory only: closing the app signs you out.
// It will be replaced by real sign-in (Supabase) during the database step.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type Role = 'customer' | 'staff' | null;

type SessionValue = {
  role: Role;
  signInAs: (role: 'customer' | 'staff') => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionValue>({
  role: null,
  signInAs: () => {},
  signOut: () => {},
});

export function SessionProvider({ children }: PropsWithChildren) {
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
