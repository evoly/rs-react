import type { CurrentWeather } from './types/weather';

export type Units = 'metric' | 'imperial';
export type Status = 'idle' | 'loading' | 'success' | 'error';

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather?: { tempC: number; code: number; fetchedAt: number };
  status: Status;
  error?: string;
}

export type RefetchUpdate =
  | { status: 'loading' }
  | { status: 'success'; weather: NonNullable<SavedLocation['weather']> }
  | { status: 'error'; error: string };

export function removeLocation(locations: SavedLocation[], id: string) {
  return locations.filter((item) => item.id !== id);
}

export function saveLocation(locations: SavedLocation[], location: SavedLocation) {
  return [...removeLocation(locations, location.id), location];
}

export function updateRefetch(
  locations: SavedLocation[],
  id: string,
  update: RefetchUpdate,
): SavedLocation[] {
  return locations.map((item) => {
    if (item.id !== id) return item;
    const next = { ...item, ...update };
    if (update.status !== 'error') delete next.error;
    return next;
  });
}

export function migrateLegacyLocation(value: unknown): SavedLocation | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Record<string, unknown>;
  const { city, lat, lon, unit, temperature, weatherType, updatedAt } = entry;
  if (
    typeof city !== 'string' ||
    typeof lat !== 'number' ||
    !Number.isFinite(lat) ||
    typeof lon !== 'number' ||
    !Number.isFinite(lon) ||
    (unit !== 'celsius' && unit !== 'fahrenheit')
  ) {
    return null;
  }

  const units = unit === 'celsius' ? 'metric' : 'imperial';
  const location: SavedLocation = {
    id: typeof entry.id === 'string' && entry.id ? entry.id : `${lat}:${lon}:${units}`,
    name: city,
    latitude: lat,
    longitude: lon,
    units,
    status: 'idle',
  };

  // Only the clear icon uniquely identifies its original Open-Meteo code.
  const fetchedAt = typeof updatedAt === 'string' ? Date.parse(updatedAt) : NaN;
  if (
    weatherType === 'clear' &&
    typeof temperature === 'number' &&
    Number.isFinite(temperature) &&
    Number.isFinite(fetchedAt)
  ) {
    const tempC = units === 'metric' ? temperature : ((temperature - 32) * 5) / 9;
    location.weather = { tempC, code: 0, fetchedAt };
    location.status = 'success';
  }
  return location;
}

export function cacheWeather(result: CurrentWeather) {
  const tempC =
    result.unit === 'fahrenheit' ? ((result.temperature - 32) * 5) / 9 : result.temperature;
  return { tempC, code: result.weatherCode, fetchedAt: Date.parse(result.updatedAt) };
}

export function toSavedLocation(result: CurrentWeather): SavedLocation {
  const units = result.unit === 'fahrenheit' ? 'imperial' : 'metric';
  return {
    id: `${result.lat}:${result.lon}:${units}`,
    name: result.city,
    latitude: result.lat,
    longitude: result.lon,
    units,
    weather: cacheWeather(result),
    status: 'success',
  };
}

function isSavedLocation(item: unknown): item is SavedLocation {
  if (!item || typeof item !== 'object') return false;
  const { id, name, latitude, longitude, units, status, error, weather } =
    item as Partial<SavedLocation>;
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    typeof name === 'string' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    (units === 'metric' || units === 'imperial') &&
    (status === 'idle' || status === 'loading' || status === 'success' || status === 'error') &&
    (error === undefined || typeof error === 'string') &&
    (weather === undefined ||
      (Number.isFinite(weather?.tempC) &&
        Number.isFinite(weather?.code) &&
        Number.isFinite(weather?.fetchedAt)))
  );
}

export function restoreLocations(value: unknown): SavedLocation[] {
  if (!Array.isArray(value)) return [];
  const locations: SavedLocation[] = [];
  for (const entry of value) {
    const item = isSavedLocation(entry) ? entry : migrateLegacyLocation(entry);
    if (!item) continue;
    if (item.status === 'loading') {
      locations.push({ ...item, status: item.weather ? 'success' : 'idle' });
    } else {
      locations.push(item);
    }
  }
  return locations;
}
