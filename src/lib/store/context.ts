// Shared by the demo and live stores, so both can be read with the same hook.
import { createContext, useContext } from 'react';

import type { OperationsValue } from '@/lib/store/types';

export const OperationsContext = createContext<OperationsValue | null>(null);

export function useOperations(): OperationsValue {
  const value = useContext(OperationsContext);
  if (!value) throw new Error('useOperations must be used inside OperationsProvider');
  return value;
}
