import { useEffect, useRef, useState } from 'react';
import { fetchWeatherByCoords } from '../../api/openMeteo';
import { type SavedLocation } from '../../hooks/useSavedLocations';

const formatTime = (dateStr: string) => {
  const d = new Date(dateStr);

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);

  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');

  return `${dd}.${mm}.${yy}, ${hh}.${min}`;
};

interface SavedLocationsItemProps extends SavedLocation {
  onDelete: (location: SavedLocation) => void;
  onRefreshed: (location: SavedLocation) => void;
}

const SavedLocationsItem = ({ onDelete, onRefreshed, ...location }: SavedLocationsItemProps) => {
  const active = useRef<AbortController | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  const handleRefresh = async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setRefreshing(true);
    setError(null);

    try {
      const { lat, lon, city, unit } = location;
      const result = await fetchWeatherByCoords(lat, lon, city, unit, controller.signal);
      if (controller.signal.aborted) return;

      onRefreshed({
        ...location,
        temperature: result.temperature,
        weatherType: result.weatherType,
        updatedAt: result.updatedAt,
      });
    } catch {
      if (!controller.signal.aborted) {
        setError('Could not refresh ' + location.city + '. Try again.');
      }
    } finally {
      if (!controller.signal.aborted) {
        active.current = null;
        setRefreshing(false);
      }
    }
  };

  const { city, temperature, weatherType, updatedAt, unit } = location;

  return (
    <div className="saved-locations-item">
      <img className="location-icon" src={`./images/${weatherType}.svg`} alt={weatherType} />

      <span className="location-city">{city}</span>

      <span className="location-temp">
        {temperature}°{unit === 'celsius' ? 'C' : 'F'}
      </span>

      <div className="location-updated">
        <span aria-live="polite">{refreshing ? 'Refreshing…' : 'Last updated:'}</span>
        {error && <span role="alert">{error}</span>}
        <span>{formatTime(updatedAt)}</span>
      </div>

      <button
        type="button"
        className="location-button location-refresh"
        onClick={handleRefresh}
        aria-busy={refreshing}
        aria-label={`Refresh weather for ${city}`}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 11a9 9 0 0 1 15-6l3 3m0-6v6h-6M21 13a9 9 0 0 1-15 6l-3-3m0 6v-6h6" />
        </svg>
      </button>

      <button
        type="button"
        className="location-button location-delete"
        aria-label={`Remove ${city} from saved locations`}
        onClick={() => onDelete(location)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
        </svg>
      </button>
    </div>
  );
};

interface SavedLocationsProps {
  locations: SavedLocation[];
  storageError: boolean;
  onDelete: (location: SavedLocation) => void;
  onRefreshed: (location: SavedLocation) => void;
}

export const SavedLocations = ({
  locations,
  storageError,
  onDelete,
  onRefreshed,
}: SavedLocationsProps) => {
  return (
    <section className="saved-locations">
      <div className="saved-locations-heading">
        <h2>Saved locations</h2>
      </div>
      {storageError && <p role="alert">Could not save changes.</p>}
      {locations.length === 0 ? (
        <div className="saved-locations-content saved-locations-empty">
          <img src="./images/no-location.png" alt="no saved locations yet" />
          <h3>No saved locations yet</h3>
          <p>Search for a city and save it to quickly check the weather later</p>
        </div>
      ) : (
        <div className="saved-locations-list">
          {locations.map((location) => (
            <SavedLocationsItem
              key={`${location.lat}-${location.lon}-${location.unit}`}
              {...location}
              onDelete={onDelete}
              onRefreshed={onRefreshed}
            />
          ))}
        </div>
      )}
    </section>
  );
};
