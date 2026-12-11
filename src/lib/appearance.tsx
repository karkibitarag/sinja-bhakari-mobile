// Light or dark colours, chosen on the Account screen. Kept in memory until the database step.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type Mode = 'light' | 'dark';

type AppearanceValue = {
  mode: Mode;
  setMode: (mode: Mode) => void;
};

const AppearanceContext = createContext<AppearanceValue>({ mode: 'light', setMode: () => {} });

export function AppearanceProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<Mode>('light');
  const value = useMemo(() => ({ mode, setMode }), [mode]);
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceValue {
  return useContext(AppearanceContext);
}
