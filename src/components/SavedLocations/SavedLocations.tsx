import { useEffect, useEffectEvent } from 'react';
import { fetchWeatherByCoords, getWeatherType } from '../../api/openMeteo';
import { type SavedLocation, type RefetchUpdate, cacheWeather } from '../../savedLocations';

const formatTime = (dateStr: number) => {
  const d = new Date(dateStr);

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);

  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');

  return `${dd}.${mm}.${yy}, ${hh}.${min}`;
};

function LocationDetails({ location }: { location: SavedLocation }) {
  const { name: city, units, weather, status, error } = location;
  const weatherType = weather ? getWeatherType(weather.code) : 'unknown';
  const temperature =
    weather && Math.round(units === 'metric' ? weather.tempC : (weather.tempC * 9) / 5 + 32);

  return (
    <>
      {weatherType === 'unknown' ? (
        <span className="location-icon" />
      ) : (
        <img className="location-icon" src={`./images/${weatherType}.svg`} alt={weatherType} />
      )}

      <span className="location-city">{city}</span>

      <span className="location-temp">
        {weather ? `${temperature}°${units === 'metric' ? 'C' : 'F'}` : '—'}
      </span>

      <div className="location-updated">
        <span aria-live="polite">
          {status === 'loading' ? 'Refreshing…' : weather ? 'Last updated:' : 'Refresh for weather'}
        </span>
        {error && <span role="alert">{error}</span>}
        {weather && <span>{formatTime(weather.fetchedAt)}</span>}
      </div>
    </>
  );
}

const iconPaths = {
  refresh: 'M3 11a9 9 0 0 1 15-6l3 3m0-6v6h-6M21 13a9 9 0 0 1-15 6l-3-3m0 6v-6h6',
  delete: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
};

function ActionIcon({ action }: { action: keyof typeof iconPaths }) {
  return (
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
      <path d={iconPaths[action]} />
    </svg>
  );
}

interface SavedLocationsItemProps extends SavedLocation {
  onDelete: (location: SavedLocation) => void;
  onRefreshed: (id: string, update: RefetchUpdate) => void;
}

const SavedLocationsItem = ({ onDelete, onRefreshed, ...location }: SavedLocationsItemProps) => {
  const { name: city, latitude, longitude, units, status, id } = location;
  const refreshing = status === 'loading';
  const unit = units === 'metric' ? 'celsius' : 'fahrenheit';
  const reportResult = useEffectEvent(onRefreshed);

  useEffect(() => {
    if (!refreshing) return;
    const controller = new AbortController();
    const { signal } = controller;

    fetchWeatherByCoords(latitude, longitude, city, unit, signal).then(
      (result) => {
        if (!signal.aborted) reportResult(id, { status: 'success', weather: cacheWeather(result) });
      },
      () => {
        if (signal.aborted) return;
        const error = `Could not refresh ${city}. Try again.`;
        reportResult(id, { status: 'error', error });
      },
    );

    return () => controller.abort();
  }, [refreshing, id, latitude, longitude, city, unit]);

  return (
    <li className="saved-locations-item">
      <LocationDetails location={location} />
      <button
        type="button"
        className="location-button location-refresh"
        onClick={() => onRefreshed(id, { status: 'loading' })}
        disabled={refreshing}
        aria-busy={refreshing}
        aria-label={`Refresh weather for ${city}`}
      >
        <ActionIcon action="refresh" />
      </button>

      <button
        type="button"
        className="location-button location-delete"
        aria-label={`Remove ${city} from saved locations`}
        onClick={() => onDelete(location)}
      >
        <ActionIcon action="delete" />
      </button>
    </li>
  );
};

interface SavedLocationsProps {
  locations: SavedLocation[];
  storageError: boolean;
  onDelete: (location: SavedLocation) => void;
  onRefreshed: (id: string, update: RefetchUpdate) => void;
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
        <ul className="saved-locations-list">
          {locations.map((location) => (
            <SavedLocationsItem
              key={location.id}
              {...location}
              onDelete={onDelete}
              onRefreshed={onRefreshed}
            />
          ))}
        </ul>
      )}
    </section>
  );
};
