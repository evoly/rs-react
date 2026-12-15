import { useCallback, useState } from 'react';

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  validate?: (parsed: unknown) => parsed is T,
  deserialize?: (parsed: unknown) => T,
) {
  const [storageError, setStorageError] = useState(false);

  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return initialValue;

      const parsed: unknown = JSON.parse(raw);
      if (deserialize) return deserialize(parsed);
      if (validate && !validate(parsed)) return initialValue;

      return parsed as T;
    } catch (e) {
      console.warn(`Failed to read localStorage key "${key}"`, e);
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const nextValue = typeof value === 'function' ? (value as (prev: T) => T)(prev) : value;
        try {
          window.localStorage.setItem(key, JSON.stringify(nextValue));
          setStorageError(false);
        } catch (e) {
          console.warn(`Failed to write localStorage key "${key}"`, e);
          setStorageError(true);
        }
        return nextValue;
      });
    },
    [key],
  );

  return [storedValue, setValue, storageError] as const;
}
