import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';

export const SAVED_LOCATIONS_KEY = 'saved-locations:history';

export interface SavedLocation {
  id?: string;
  city: string;
  lat: number;
  lon: number;
  temperature: number;
  weatherType: string;
  updatedAt: string;
  unit: string;
}

export const sameLocation = (
  a: Pick<SavedLocation, 'lat' | 'lon' | 'unit'>,
  b: Pick<SavedLocation, 'lat' | 'lon' | 'unit'>,
): boolean => a.lat === b.lat && a.lon === b.lon && a.unit === b.unit;

const isSavedLocationArray = (value: unknown): value is SavedLocation[] => Array.isArray(value);

export function useSavedLocations() {
  const [locations, setLocations, storageError] = useLocalStorage<SavedLocation[]>(
    SAVED_LOCATIONS_KEY,
    [],
    isSavedLocationArray,
  );

  const addLocation = useCallback(
    (data: SavedLocation) => {
      setLocations((prev) => [...prev.filter((item) => !sameLocation(item, data)), data]);
    },
    [setLocations],
  );

  const deleteLocation = useCallback(
    (data: SavedLocation) => {
      setLocations((prev) => prev.filter((item) => !sameLocation(item, data)));
    },
    [setLocations],
  );

  const updateLocation = useCallback(
    (data: SavedLocation) => {
      setLocations((prev) =>
        prev.map((item) =>
          sameLocation(item, data)
            ? {
                ...item,
                temperature: data.temperature,
                weatherType: data.weatherType,
                updatedAt: data.updatedAt,
              }
            : item,
        ),
      );
    },
    [setLocations],
  );

  return {
    locations,
    storageError,
    addLocation,
    deleteLocation,
    updateLocation,
  };
}
