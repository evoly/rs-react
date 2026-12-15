import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { fetchWeatherByCoords } from '../../api/openMeteo';
import { SavedLocations } from './SavedLocations';

vi.mock('../../api/openMeteo', () => ({
  fetchWeatherByCoords: vi.fn(),
}));

const fetchWeather = vi.mocked(fetchWeatherByCoords);

const city = {
  city: 'London',
  lat: 51.5,
  lon: -0.12,
  unit: 'celsius',
  temperature: 8,
  weatherType: 'cloudy',
  updatedAt: '2026-01-26T14:00:00Z',
};

function setup(locations = [city], storageError = false) {
  const user = userEvent.setup();
  const onDelete = vi.fn();
  const onRefreshed = vi.fn();

  const { unmount } = render(
    <SavedLocations
      locations={locations}
      storageError={storageError}
      onDelete={onDelete}
      onRefreshed={onRefreshed}
    />,
  );

  return { user, onDelete, onRefreshed, unmount };
}

beforeEach(() => {
  fetchWeather.mockReset();
});

describe('SavedLocations', () => {
  it('shows an empty state', () => {
    setup([]);

    expect(screen.getByRole('heading', { name: 'No saved locations yet' })).toBeVisible();
  });

  it('shows saved weather even when storage fails', () => {
    setup([city], true);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save changes.');
    expect(screen.getByText('London')).toBeVisible();
    expect(screen.getByText('8°C')).toBeVisible();
  });

  it('removes only the selected location', async () => {
    const paris = {
      ...city,
      city: 'Paris',
      lat: 48.86,
      lon: 2.35,
    };

    const { user, onDelete } = setup([city, paris]);

    await user.click(
      screen.getByRole('button', {
        name: 'Remove Paris from saved locations',
      }),
    );

    expect(onDelete).toHaveBeenCalledExactlyOnceWith(paris);
  });
});

const refresh = () => screen.getByRole('button', { name: 'Refresh weather for London' });

describe('Refreshing saved weather', () => {
  it('requests the saved coordinates and passes updated weather to the parent', async () => {
    const changes = {
      temperature: 10,
      weatherType: 'rain' as const,
      updatedAt: '2026-01-26T15:00:00Z',
    };

    fetchWeather.mockResolvedValueOnce({
      ...city,
      ...changes,
      weatherCode: 61,
      condition: 'Rain',
    });

    const { user, onRefreshed } = setup();

    await user.click(refresh());

    expect(fetchWeather).toHaveBeenCalledExactlyOnceWith(
      city.lat,
      city.lon,
      city.city,
      city.unit,
      expect.any(AbortSignal),
    );

    expect(onRefreshed).toHaveBeenCalledExactlyOnceWith({
      ...city,
      ...changes,
    });

    expect(refresh()).toHaveAttribute('aria-busy', 'false');
  });

  it('keeps the previous temperature on failure', async () => {
    fetchWeather.mockRejectedValueOnce(new Error('Offline'));

    const { user, onRefreshed } = setup();

    await user.click(refresh());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not refresh London. Try again.',
    );

    expect(screen.getByText('8°C')).toBeVisible();
    expect(onRefreshed).not.toHaveBeenCalled();
  });

  it('shows progress and aborts a pending request on unmount', async () => {
    fetchWeather.mockReturnValueOnce(new Promise(() => {}));

    const { user, unmount } = setup();

    await user.click(refresh());

    expect(refresh()).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Refreshing…')).toBeVisible();

    const signal = fetchWeather.mock.calls[0][4];

    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });
});
