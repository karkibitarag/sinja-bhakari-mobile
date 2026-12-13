// Small choices remembered on this phone, such as the language and light or dark.
import '@/lib/storage';

import { useCallback, useEffect, useState } from 'react';

// Like useState, but the choice is still there the next time the app opens.
// The first draw always uses `start`, so web pages drawn on the server match the browser.
export function useSaved<T extends string>(key: string, options: readonly T[], start: T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(start);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key) as T | null;
      if (saved && options.includes(saved)) setValue(saved);
    } catch {
      // Storage can be turned off in a private browser window. The choice then lasts until the app closes.
    }
    // Read once, when the app opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        // Same as above.
      }
    },
    [key],
  );

  return [value, save];
}
