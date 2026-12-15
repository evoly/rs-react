import { StrictMode } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { App } from './App';
import {
  fetchCurrentLocationWeather,
  fetchWeatherByCity,
  fetchWeatherByCoords,
} from './api/openMeteo';
import ErrorBoundary from './components/ErrorBoundary';
import { SAVED_LOCATIONS_KEY } from './hooks/useSavedLocations';
import type { CurrentWeather } from './types/weather';

vi.mock('./api/openMeteo', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api/openMeteo')>()),
  fetchCurrentLocationWeather: vi.fn(),
  fetchWeatherByCity: vi.fn(),
  fetchWeatherByCoords: vi.fn(),
}));

const london: CurrentWeather = {
  city: 'London',
  lat: 51.5,
  lon: -0.12,
  temperature: 8,
  unit: 'celsius',
  weatherCode: 3,
  weatherType: 'cloudy',
  condition: 'Cloudy',
  updatedAt: '2026-01-26T14:00:00Z',
};

const input = () => screen.getByRole('textbox', { name: 'Search city' });

function setup() {
  const user = userEvent.setup();

  render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  );

  return user;
}

beforeEach(() => {
  vi.mocked(fetchCurrentLocationWeather).mockResolvedValue(london);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  localStorage.removeItem(SAVED_LOCATIONS_KEY);
});

it('starts one location request in Strict Mode and cancels it on unmount', async () => {
  vi.mocked(fetchCurrentLocationWeather).mockReturnValueOnce(new Promise(() => {}));
  const { unmount } = render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

  await waitFor(() => expect(fetchCurrentLocationWeather).toHaveBeenCalled());
  expect(fetchCurrentLocationWeather).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal));
  const signal = vi.mocked(fetchCurrentLocationWeather).mock.calls[0][0];
  expect(signal?.aborted).toBe(false);
  unmount();
  expect(signal?.aborted).toBe(true);
});

describe('Current location', () => {
  it('loads the current weather before enabling search', async () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Weather Dashboard' })).toBeVisible();

    expect(screen.getByText('Loading...')).toBeVisible();
    expect(input()).toBeDisabled();

    expect(await screen.findByText('8°C')).toBeVisible();
    expect(input()).toBeEnabled();
  });

  it('allows manual search after a location error', async () => {
    vi.mocked(fetchCurrentLocationWeather).mockRejectedValueOnce(new Error('Location denied'));

    vi.mocked(fetchWeatherByCity).mockResolvedValueOnce(london);

    const user = setup();

    expect(await screen.findByRole('alert')).toHaveTextContent('Location denied');

    await user.type(input(), 'London{Enter}');

    expect(fetchWeatherByCity).toHaveBeenCalledWith('London', 'celsius', expect.any(AbortSignal));

    expect(await screen.findByText('8°C')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('City search', () => {
  it('searches in Fahrenheit and saves the result', async () => {
    vi.mocked(fetchWeatherByCity).mockResolvedValueOnce({
      ...london,
      city: 'Paris',
      lat: 48.86,
      lon: 2.35,
      unit: 'fahrenheit',
      temperature: 50,
    });

    const user = setup();

    await screen.findByText('8°C');

    await user.click(screen.getByRole('button', { name: '°F' }));
    await user.type(input(), 'Paris{Enter}');

    expect(fetchWeatherByCity).toHaveBeenCalledWith('Paris', 'fahrenheit', expect.any(AbortSignal));

    expect(await screen.findByText('50°F')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save location' }));

    expect(
      screen.getByRole('button', {
        name: 'Refresh weather for Paris',
      }),
    ).toBeVisible();
  });

  it('clears stale weather after a failed search', async () => {
    vi.mocked(fetchWeatherByCity).mockRejectedValueOnce(new Error('City not found'));

    const user = setup();

    await screen.findByText('8°C');

    await user.type(input(), 'Unknown{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('City not found');

    expect(screen.queryByText('8°C')).not.toBeInTheDocument();
    expect(input()).toBeEnabled();
  });
});

it('keeps a newly saved reading when an older refresh finishes late', async () => {
  vi.mocked(fetchWeatherByCity).mockResolvedValueOnce({ ...london, temperature: 12 });
  let finishRefresh!: (weather: CurrentWeather) => void;
  vi.mocked(fetchWeatherByCoords).mockReturnValueOnce(
    new Promise((resolve) => {
      finishRefresh = resolve;
    }),
  );
  const user = setup();
  await user.click(await screen.findByRole('button', { name: 'Save location' }));
  await user.click(screen.getByRole('button', { name: 'Refresh weather for London' }));

  await user.type(input(), 'London{Enter}');
  await user.click(await screen.findByRole('button', { name: 'Save location' }));
  await act(() => finishRefresh({ ...london, temperature: 9 }));

  expect(screen.getByRole('listitem')).toHaveTextContent('12°C');
});

it('triggers the error boundary from the test button', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});

  const user = setup();

  await screen.findByText('8°C');

  await user.click(screen.getByRole('button', { name: 'Test error boundary' }));

  expect(screen.getByRole('heading', { name: 'Что-то пошло не так.' })).toBeVisible();
});
