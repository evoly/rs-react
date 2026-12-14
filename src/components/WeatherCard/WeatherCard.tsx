import { type CurrentWeather } from '../../types/weather';

interface WeatherCardProps {
  weather: CurrentWeather | null;
  loading: boolean;
  error: string | null;
}

export function WeatherCard({ weather, loading, error }: WeatherCardProps) {
  if (loading) return <div>Loading...</div>;
  if (error) return <div role="alert">{error}</div>;
  if (!weather) return null;

  return (
    <section>
      <h2>Current weather</h2>
      <div>
        <img src={`./images/${weather.condition.toLowerCase()}.svg`} alt="weather icon" />
      </div>
      <div>
        <h3>{weather.city}</h3>
        <p>{weather.temperature}°C</p>
        <p>{weather.condition}</p>
      </div>
    </section>
  );
}
