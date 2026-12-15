import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import {
  type SavedLocation,
  type RefetchUpdate,
  saveLocation,
  removeLocation,
  updateRefetch,
  restoreLocations,
} from '../savedLocations';

export const SAVED_LOCATIONS_KEY = 'saved-locations:history';

export type { SavedLocation } from '../savedLocations';

export function useSavedLocations() {
  const [locations, setLocations, storageError] = useLocalStorage<SavedLocation[]>(
    SAVED_LOCATIONS_KEY,
    [],
    undefined,
    restoreLocations,
  );

  const addLocation = useCallback(
    (data: SavedLocation) => {
      setLocations((prev) => {
        const existing = prev.find(
          (item) =>
            item.latitude === data.latitude &&
            item.longitude === data.longitude &&
            item.units === data.units,
        );
        return saveLocation(prev, existing ? { ...data, id: existing.id } : data);
      });
    },
    [setLocations],
  );

  const deleteLocation = useCallback(
    (data: SavedLocation) => {
      setLocations((prev) => removeLocation(prev, data.id));
    },
    [setLocations],
  );

  const updateLocation = useCallback(
    (id: string, update: RefetchUpdate) => {
      setLocations((prev) => updateRefetch(prev, id, update));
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
