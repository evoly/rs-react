import { startTransition, useCallback, useEffect, useState } from 'react';

interface StorageEntry<T> {
  value: T;
  writeKey?: string;
}

function saveValue(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn(`Failed to write localStorage key "${key}"`, e);
    return false;
  }
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  validate?: (parsed: unknown) => parsed is T,
  deserialize?: (parsed: unknown) => T,
) {
  const [storageError, setStorageError] = useState(false);

  const [entry, setEntry] = useState<StorageEntry<T>>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return { value: initialValue };

      const parsed: unknown = JSON.parse(raw);
      if (deserialize) return { value: deserialize(parsed) };
      if (validate && !validate(parsed)) return { value: initialValue };

      return { value: parsed as T };
    } catch (e) {
      console.warn(`Failed to read localStorage key "${key}"`, e);
      return { value: initialValue };
    }
  });

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setEntry((prev) => ({
        value: typeof value === 'function' ? (value as (prev: T) => T)(prev.value) : value,
        writeKey: key,
      }));
    },
    [key],
  );

  useEffect(() => {
    // Only explicit updates have a write key. Mounting should never overwrite storage.
    const { writeKey, value } = entry;
    if (writeKey === undefined) return;

    const saved = saveValue(writeKey, value);
    startTransition(() => setStorageError(!saved));
  }, [entry]);

  return [entry.value, setValue, storageError] as const;
}
