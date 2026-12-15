import { useEffect, useState } from 'react';
import { type CurrentWeather } from './types/weather.ts';
import { fetchCurrentLocationWeather, fetchWeatherByCity } from './api/openMeteo.ts';
import { SearchBar } from './components/SearchBar/SearchBar';
import { WeatherCard } from './components/WeatherCard/WeatherCard';
import { SavedLocations } from './components/SavedLocations/SavedLocations.tsx';
import './app.css';
import { type SavedLocation, useSavedLocations } from './hooks/useSavedLocations.ts';

function WeatherSearch({ onSave }: { onSave: (location: SavedLocation) => void }) {
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState<'celsius' | 'fahrenheit'>('celsius');
  const [search, setSearch] = useState<{ city: string; unit: typeof unit } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    // Let Strict Mode clean up its first effect before starting network requests.
    queueMicrotask(async () => {
      if (signal.aborted) return;
      try {
        const result = search
          ? await fetchWeatherByCity(search.city, search.unit, signal)
          : await fetchCurrentLocationWeather(signal);
        if (!signal.aborted) setWeather(result);
      } catch (err) {
        if (signal.aborted) return;
        setWeather(null);
        setError(err instanceof Error ? err.message : 'Could not load weather. Try again.');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    });

    return () => controller.abort();
  }, [search]);

  const handleSearch = (city: string) => {
    setError(null);
    setLoading(true);
    setSearch({ city, unit });
  };

  return (
    <>
      <SearchBar onSearch={handleSearch} loading={loading} unit={unit} onUnitChange={setUnit} />
      <WeatherCard onSave={onSave} weather={weather} loading={loading} error={error} />
    </>
  );
}

export function App() {
  const [shouldThrow, setShouldThrow] = useState(false);
  const { locations, storageError, addLocation, deleteLocation, updateLocation } =
    useSavedLocations();

  if (shouldThrow) {
    throw new Error('Test error boundary');
  }

  return (
    <main className="app-container">
      <h1>Weather Dashboard</h1>
      <WeatherSearch onSave={addLocation} />
      <SavedLocations
        locations={locations}
        storageError={storageError}
        onDelete={deleteLocation}
        onRefreshed={updateLocation}
      />
      <button className="boundary-button" type="button" onClick={() => setShouldThrow(true)}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <rect x="7" y="6" width="10" height="15" rx="5" />
          <path d="M9 7 6 3m9 4 3-4M7 10 3 8m14 2 4-2M7 14H2m15 0h5M8 18l-5 3m13-3 5 3M7 11h10m-5 0v10" />
        </svg>
        Test error boundary
      </button>
    </main>
  );
}
