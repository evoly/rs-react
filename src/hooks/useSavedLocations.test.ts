import { act, renderHook } from '@testing-library/react';
import { SAVED_LOCATIONS_KEY, type SavedLocation, useSavedLocations } from './useSavedLocations';

const london: SavedLocation = {
  city: 'London',
  lat: 51.5,
  lon: -0.12,
  unit: 'celsius',
  temperature: 8,
  weatherType: 'cloudy',
  updatedAt: '2026-01-26T14:00:00Z',
};

const updated = {
  ...london,
  temperature: 10,
  weatherType: 'rain',
  updatedAt: '2026-01-26T15:00:00Z',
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

describe('useSavedLocations', () => {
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

  it.each([{ lat: 51.6 }, { lon: -0.2 }, { unit: 'fahrenheit' }])(
    'keeps a separate entry when %o changes',
    (change) => {
      const result = setup(london);
      const other = { ...london, ...change };

      act(() => result.current.addLocation(other));

      expect(result.current.locations).toEqual([london, other]);
    },
  );

  it('updates only the matching entry and preserves its name', () => {
    const other = { ...london, unit: 'fahrenheit' };
    const result = setup(london, other);

    act(() =>
      result.current.updateLocation({
        ...updated,
        city: 'London, UK',
      }),
    );

    expect(result.current.locations).toEqual([updated, other]);
  });

  it('deletes only the selected entry and persists the change', () => {
    const paris = {
      ...london,
      city: 'Paris',
      lat: 48.86,
      lon: 2.35,
    };

    const result = setup(london, paris);

    act(() => result.current.deleteLocation(london));

    expect(result.current.locations).toEqual([paris]);

    expect(localStorage.getItem(SAVED_LOCATIONS_KEY)).toBe(JSON.stringify([paris]));
  });
});
