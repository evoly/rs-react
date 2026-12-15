import { vi } from 'vitest';
import {
  fetchLocation,
  fetchWeather,
  fetchWeatherByCity,
  fetchWeatherByCoords,
  geocodeCity,
  getWeatherType,
} from './openMeteo';

const request = vi.fn<typeof fetch>();

const forecast = {
  current: {
    temperature_2m: 8.6,
    weather_code: 61,
  },
};

beforeEach(() => {
  vi.stubGlobal('fetch', request);
});

afterEach(() => {
  vi.unstubAllGlobals();
  request.mockReset();
});

it.each([
  [0, 'clear'],
  [61, 'rain'],
  [71, 'snow'],
  [95, 'thunderstorm'],
] as const)('maps WMO code %i to %s', (code, type) => {
  expect(getWeatherType(code)).toBe(type);
});

it('rejects blank city names before calling fetch', async () => {
  await expect(geocodeCity('  ')).rejects.toThrow('Enter a city name');

  expect(request).not.toHaveBeenCalled();
});

it('reports a missing city', async () => {
  request.mockResolvedValueOnce(Response.json({ results: [] }));

  await expect(geocodeCity('Atlantis')).rejects.toThrow('City "Atlantis" not found');
});

it('geocodes a city and requests the selected unit', async () => {
  const city = {
    name: 'New York',
    latitude: 40.7,
    longitude: -74,
  };

  request
    .mockResolvedValueOnce(Response.json({ results: [city] }))
    .mockResolvedValueOnce(Response.json(forecast));

  const weather = await fetchWeather(' New York ', 'fahrenheit');

  expect(request).toHaveBeenCalledTimes(2);

  const [search, weatherUrl] = request.mock.calls.map(([url]) => new URL(String(url)));

  expect(search.searchParams.get('name')).toBe('New York');
  expect(weatherUrl.searchParams.get('latitude')).toBe('40.7');
  expect(weatherUrl.searchParams.get('longitude')).toBe('-74');
  expect(weatherUrl.searchParams.get('temperature_unit')).toBe('fahrenheit');

  expect(weather).toMatchObject({
    city: 'New York',
    temperature: 9,
    condition: 'Rain',
  });
});

it('skips the forecast if geocoding returns after cancellation', async () => {
  const controller = new AbortController();
  const city = { name: 'London', latitude: 51.5, longitude: -0.12 };
  request.mockResolvedValueOnce(Response.json({ results: [city] }));

  const pending = fetchWeatherByCity(city.name, 'celsius', controller.signal);
  controller.abort();

  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(request).toHaveBeenCalledExactlyOnceWith(expect.any(String), {
    signal: controller.signal,
  });
});

it('uses the second IP service if the first fails', async () => {
  request
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(
      Response.json({
        city: 'Paris',
        latitude: 48.86,
        longitude: 2.35,
      }),
    )
    .mockResolvedValueOnce(Response.json(forecast));

  await expect(fetchWeather()).resolves.toMatchObject({
    city: 'Paris',
    unit: 'celsius',
  });
});

it('reports failure when both IP services fail', async () => {
  request.mockRejectedValue(new Error('Offline'));

  await expect(fetchLocation()).rejects.toThrow('Failed to determine user location');

  expect(request).toHaveBeenCalledTimes(2);
});

it('reports the HTTP status from the forecast API', async () => {
  request.mockResolvedValueOnce(new Response(null, { status: 503 }));

  await expect(fetchWeatherByCoords(51.5, -0.12, 'London')).rejects.toThrow(
    'Weather request failed: HTTP 503',
  );
});

it('rejects a forecast without a numeric temperature', async () => {
  request.mockResolvedValueOnce(Response.json({ current: {} }));

  await expect(fetchWeatherByCoords(51.5, -0.12, 'London')).rejects.toThrow(
    'No current weather data',
  );
});
