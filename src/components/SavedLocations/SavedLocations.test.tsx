import { useState } from 'react';
import { updateRefetch, type SavedLocation } from '../../savedLocations';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { fetchWeatherByCoords } from '../../api/openMeteo';
import { SavedLocations } from './SavedLocations';

vi.mock('../../api/openMeteo', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/openMeteo')>()),
  fetchWeatherByCoords: vi.fn(),
}));

const fetchWeather = vi.mocked(fetchWeatherByCoords);

const city = {
  id: 'london',
  name: 'London',
  latitude: 51.5,
  longitude: -0.12,
  units: 'metric',
  status: 'success',
  weather: { tempC: 8, code: 3, fetchedAt: Date.parse('2026-01-26T14:00:00Z') },
} as const;
function setup(locations: SavedLocation[] = [city], storageError = false) {
  const user = userEvent.setup();
  const onDelete = vi.fn();
  const onRefreshed = vi.fn();

  function List() {
    const [items, setItems] = useState(locations);
    return (
      <SavedLocations
        locations={items}
        storageError={storageError}
        onDelete={onDelete}
        onRefreshed={(id, update) => {
          onRefreshed(id, update);
          setItems((prev) => updateRefetch(prev, id, update));
        }}
      />
    );
  }
  const { unmount } = render(<List />);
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

  it('lists a location with no cached weather without requesting an icon', () => {
    setup([{ ...city, weather: undefined, status: 'idle' }]);

    expect(screen.getByRole('list')).toContainElement(screen.getByRole('listitem'));
    expect(screen.getByText('Refresh for weather')).toBeVisible();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('removes only the selected location', async () => {
    const paris = {
      ...city,
      id: 'paris',
      name: 'Paris',
      latitude: 48.86,
      longitude: 2.35,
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

describe('Successful weather refresh', () => {
  it('requests the saved coordinates and passes updated weather to the parent', async () => {
    const changes = {
      temperature: 10,
      weatherType: 'rain' as const,
      updatedAt: '2026-01-26T15:00:00Z',
    };

    fetchWeather.mockResolvedValueOnce({
      city: city.name,
      lat: city.latitude,
      lon: city.longitude,
      unit: 'celsius',
      ...changes,
      weatherCode: 61,
      condition: 'Rain',
    });

    const { user, onRefreshed } = setup();

    await user.click(refresh());

    expect(fetchWeather).toHaveBeenCalledExactlyOnceWith(
      city.latitude,
      city.longitude,
      city.name,
      'celsius',
      expect.any(AbortSignal),
    );

    expect(onRefreshed).toHaveBeenLastCalledWith(city.id, {
      status: 'success',
      weather: { tempC: 10, code: 61, fetchedAt: Date.parse(changes.updatedAt) },
    });

    expect(refresh()).toHaveAttribute('aria-busy', 'false');
  });
});

describe('Failed and interrupted weather refreshes', () => {
  it('keeps the previous temperature on failure', async () => {
    fetchWeather.mockRejectedValueOnce(new Error('Offline'));

    const { user, onRefreshed } = setup();

    await user.click(refresh());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not refresh London. Try again.',
    );

    expect(screen.getByText('8°C')).toBeVisible();
    expect(onRefreshed).toHaveBeenLastCalledWith(
      city.id,
      expect.objectContaining({ status: 'error' }),
    );
  });

  it('aborts on unmount and ignores a late refresh failure', async () => {
    let rejectRefresh!: (error: Error) => void;
    fetchWeather.mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectRefresh = reject;
      }),
    );

    const { user, unmount, onRefreshed } = setup();

    await user.click(refresh());

    expect(refresh()).toHaveAttribute('aria-busy', 'true');
    expect(refresh()).toBeDisabled();
    expect(screen.getByText('Refreshing…')).toBeVisible();

    const signal = fetchWeather.mock.calls[0][4];

    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
    await act(() => rejectRefresh(new Error('Late response')));
    expect(onRefreshed).toHaveBeenCalledExactlyOnceWith(city.id, { status: 'loading' });
  });
});

it('derives the clear icon from code zero and displays imperial units', () => {
  setup([{ ...city, units: 'imperial', weather: { ...city.weather, tempC: 10, code: 0 } }]);
  expect(screen.getByAltText('clear')).toHaveAttribute('src', './images/clear.svg');
  expect(screen.getByText('50°F')).toBeVisible();
});
