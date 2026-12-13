// Light or dark colours, chosen on the Account screen and remembered on this phone.
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';

import { useSaved } from '@/lib/saved';

export type Mode = 'light' | 'dark';

type AppearanceValue = {
  mode: Mode;
  setMode: (mode: Mode) => void;
};

const AppearanceContext = createContext<AppearanceValue>({ mode: 'light', setMode: () => {} });

export function AppearanceProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useSaved<Mode>('appearance', ['light', 'dark'], 'light');
  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceValue {
  return useContext(AppearanceContext);
}
