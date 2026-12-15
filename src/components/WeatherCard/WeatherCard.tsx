import { type CurrentWeather } from '../../types/weather';
import { type SavedLocation, toSavedLocation } from '../../savedLocations';
interface WeatherCardProps {
  weather: CurrentWeather | null;
  loading: boolean;
  error: string | null;
  onSave: (location: SavedLocation) => void;
}

export function WeatherCard({ weather, loading, error, onSave }: WeatherCardProps) {
  if (loading) return <div>Loading...</div>;
  if (error) return <div role="alert">{error}</div>;
  if (!weather) return null;

  const handleSaveClick = () => {
    onSave(toSavedLocation(weather));
  };

  return (
    <section>
      <h2>Current weather</h2>
      <div>
        <img src={`./images/${weather.condition.toLowerCase()}.svg`} alt="weather icon" />
      </div>
      <div>
        <h3>{weather.city}</h3>
        <p>
          {weather.temperature}°{weather.unit === 'celsius' ? 'C' : 'F'}
        </p>
        <p>{weather.condition}</p>
        <button className="btn-primary save-location" type="button" onClick={handleSaveClick}>
          Save location
        </button>
      </div>
    </section>
  );
}
