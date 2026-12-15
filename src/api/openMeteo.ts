import { type CurrentWeather, type WeatherType } from '../types/weather';

export interface LocationData {
  city: string;
  lat: number;
  lon: number;
  country?: string;
}

interface GeocodingResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
}

interface WeatherRange {
  min: number;
  max: number;
  type: WeatherType;
}

interface IpInfoResponse {
  city?: string;
  loc?: string;
}

interface IpWhoResponse {
  city?: string;
  latitude?: number;
  longitude?: number;
}

interface IpService {
  url: string;
  parse: (data: unknown) => LocationData;
}

const weatherRanges: WeatherRange[] = [
  { min: 0, max: 0, type: 'clear' },
  { min: 1, max: 2, type: 'partly-cloudy' },
  { min: 3, max: 3, type: 'cloudy' },
  { min: 45, max: 48, type: 'cloudy' },
  { min: 51, max: 67, type: 'rain' },
  { min: 71, max: 77, type: 'snow' },
  { min: 80, max: 82, type: 'rain' },
  { min: 85, max: 86, type: 'snow' },
  { min: 95, max: 99, type: 'thunderstorm' },
];

const weatherLabels: Record<WeatherType, string> = {
  clear: 'Clear',
  'partly-cloudy': 'Partly-cloudy',
  cloudy: 'Cloudy',
  rain: 'Rain',
  snow: 'Snow',
  thunderstorm: 'Thunderstorm',
  unknown: 'Unknown',
};

export function getWeatherType(wmoCode: number): WeatherType {
  if (typeof wmoCode !== 'number') {
    throw new TypeError(`Invalid WMO code: ${wmoCode}`);
  }

  const currentRange = weatherRanges.find((item) => wmoCode >= item.min && wmoCode <= item.max);

  if (currentRange) return currentRange.type;

  console.warn(`Unknown WMO code: ${wmoCode}`);
  return 'unknown';
}

export function getWeatherLabel(type: WeatherType): string {
  return weatherLabels[type];
}

const ipinfo: IpService = {
  url: 'https://ipinfo.io/json',
  parse: (data) => {
    const res = data as IpInfoResponse;
    const [lat, lon] = String(res.loc ?? '')
      .split(',')
      .map(Number);
    return { city: res.city ?? '', lat, lon };
  },
};

const ipwho: IpService = {
  url: 'https://ipwho.is/',
  parse: (data) => {
    const res = data as IpWhoResponse;
    return {
      city: res.city ?? '',
      lat: Number(res.latitude),
      lon: Number(res.longitude),
    };
  },
};

const locationServices: IpService[] = [ipinfo, ipwho];

export async function fetchLocation(
  services: IpService[] = locationServices,
  signal?: AbortSignal,
): Promise<LocationData> {
  try {
    return await Promise.any(
      services.map(async (service) => {
        const res = await fetch(service.url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const location = service.parse(data);

        if (!location.city || Number.isNaN(location.lat) || Number.isNaN(location.lon)) {
          throw new Error('Invalid location data');
        }

        return location;
      }),
    );
  } catch {
    signal?.throwIfAborted();
    throw new Error('Failed to determine user location');
  }
}

// Turn a free-text city name into coordinates
export async function geocodeCity(query: string, signal?: AbortSignal): Promise<LocationData> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error('Enter a city name');
  }

  const url =
    `https://geocoding-api.open-meteo.com/v1/search?` +
    `name=${encodeURIComponent(trimmed)}` +
    `&count=1&language=en&format=json`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Geocoding request failed: HTTP ${response.status}`);
  }

  const data = await response.json();
  const result: GeocodingResult | undefined = data?.results?.[0];

  if (!result) {
    throw new Error(`City "${trimmed}" not found`);
  }

  return {
    city: result.name,
    lat: result.latitude,
    lon: result.longitude,
    country: result.country,
  };
}

// Fetch weather by city name (input)
export async function fetchWeatherByCity(
  city: string,
  unit: string,
  signal?: AbortSignal,
): Promise<CurrentWeather> {
  const location = await geocodeCity(city, signal);
  return fetchWeatherByCoords(location.lat, location.lon, location.city, unit, signal);
}

export async function fetchWeatherByCoords(
  lat: number,
  lon: number,
  city: string,
  unit: string = 'celsius',
  signal?: AbortSignal,
): Promise<CurrentWeather> {
  signal?.throwIfAborted();
  const url =
    `https://api.open-meteo.com/v1/forecast?` +
    `latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code&timezone=auto&&temperature_unit=${unit}`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Weather request failed: HTTP ${response.status}`);
  }

  const data = await response.json();
  const current = data?.current;

  if (!current || typeof current.temperature_2m !== 'number') {
    throw new Error('No current weather data');
  }

  const weatherCode = current.weather_code;
  const weatherType = getWeatherType(weatherCode);

  return {
    city,
    lat,
    lon,
    temperature: Math.round(current.temperature_2m),
    weatherCode,
    weatherType,
    condition: getWeatherLabel(weatherType),
    updatedAt: new Date().toISOString(),
    unit,
  };
}

export async function fetchCurrentLocationWeather(signal?: AbortSignal): Promise<CurrentWeather> {
  const location = await fetchLocation(locationServices, signal);
  return fetchWeatherByCoords(location.lat, location.lon, location.city, 'celsius', signal);
}

export function fetchWeather(input?: string, unit: string = 'celsius'): Promise<CurrentWeather> {
  if (input && input.trim()) {
    return fetchWeatherByCity(input, unit);
  }
  return fetchCurrentLocationWeather();
}
