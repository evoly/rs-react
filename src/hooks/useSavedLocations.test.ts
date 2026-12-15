import { act, renderHook } from '@testing-library/react';
import { SAVED_LOCATIONS_KEY, type SavedLocation, useSavedLocations } from './useSavedLocations';

const london = {
  id: 'london',
  name: 'London',
  latitude: 51.5,
  longitude: -0.12,
  units: 'metric',
  status: 'success',
  weather: { tempC: 8, code: 3, fetchedAt: Date.parse('2026-01-26T14:00:00Z') },
} as const;
const updated = {
  ...london,
  weather: { tempC: 10, code: 61, fetchedAt: Date.parse('2026-01-26T15:00:00Z') },
};

function setup(...locations: SavedLocation[]) {
  if (locations.length > 0) {
    localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(locations));
  }

  return renderHook(useSavedLocations).result;
}

afterEach(() => {
  localStorage.removeItem(SAVED_LOCATIONS_KEY);
});

describe('useSavedLocations adding locations', () => {
  it('starts empty and restores a saved city on remount', () => {
    const { result, unmount } = renderHook(useSavedLocations);

    expect(result.current.locations).toEqual([]);

    act(() => result.current.addLocation(london));

    expect(result.current.locations).toEqual([london]);

    unmount();

    expect(setup().current.locations).toEqual([london]);
  });

  it('replaces a duplicate with the latest weather', () => {
    const result = setup(london);

    act(() => result.current.addLocation(updated));

    expect(result.current.locations).toEqual([updated]);
  });

  it.each([{ latitude: 51.6 }, { longitude: -0.2 }, { units: 'imperial' as const }])(
    'keeps a separate entry when %o changes',
    (change) => {
      const result = setup(london);
      const other = { ...london, id: 'other', ...change };

      act(() => result.current.addLocation(other));

      expect(result.current.locations).toEqual([london, other]);
    },
  );
});

describe('useSavedLocations updating and deleting locations', () => {
  it('updates only the matching entry and preserves its name', () => {
    const other = { ...london, id: 'imperial', units: 'imperial' as const };
    const result = setup(london, other);

    act(() =>
      result.current.updateLocation(london.id, { status: 'success', weather: updated.weather }),
    );

    expect(result.current.locations).toEqual([updated, other]);
  });

  it('deletes only the selected entry and persists the change', () => {
    const paris = {
      ...london,
      id: 'paris',
      name: 'Paris',
      latitude: 48.86,
      longitude: 2.35,
    };

    const result = setup(london, paris);

    act(() => result.current.deleteLocation(london));

    expect(result.current.locations).toEqual([paris]);

    expect(localStorage.getItem(SAVED_LOCATIONS_KEY)).toBe(JSON.stringify([paris]));
  });
});

it('restores legacy entries without guessing ambiguous codes', () => {
  localStorage.setItem(
    SAVED_LOCATIONS_KEY,
    JSON.stringify([
      {
        city: 'London',
        lat: 51.5,
        lon: -0.12,
        unit: 'celsius',
        weatherType: 'rain',
        temperature: 8,
        updatedAt: '2026-01-26T14:00:00Z',
      },
    ]),
  );
  expect(setup().current.locations).toEqual([
    {
      id: '51.5:-0.12:metric',
      name: 'London',
      latitude: 51.5,
      longitude: -0.12,
      units: 'metric',
      status: 'idle',
    },
  ]);
});
