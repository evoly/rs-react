import { useEffect, useState } from 'react';
import { type CurrentWeather } from './types/weather.ts';
import { fetchCurrentLocationWeather, fetchWeatherByCity } from './api/openMeteo.ts';
import { SearchBar } from './components/SearchBar/SearchBar';
import { WeatherCard } from './components/WeatherCard/WeatherCard';
import { SavedLocations } from './components/SavedLocations/SavedLocations.tsx';
import './app.css';
import { useSavedLocations } from './hooks/useSavedLocations.ts';

export function App() {
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState<'celsius' | 'fahrenheit'>('celsius');

  const { locations, storageError, addLocation, deleteLocation, updateLocation } =
    useSavedLocations();

  useEffect(() => {
    fetchCurrentLocationWeather()
      .then(setWeather)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = async (searchCity: string) => {
    setError(null);
    setLoading(true);
    try {
      const result = await fetchWeatherByCity(searchCity, unit);
      setWeather(result);
    } catch (err) {
      setWeather(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app-container">
      <h1>Weather Dashboard</h1>
      <SearchBar onSearch={handleSearch} loading={loading} unit={unit} onUnitChange={setUnit} />
      <WeatherCard onSave={addLocation} weather={weather} loading={loading} error={error} />
      <SavedLocations
        locations={locations}
        storageError={storageError}
        onDelete={deleteLocation}
        onRefreshed={updateLocation}
      />
    </main>
  );
}
