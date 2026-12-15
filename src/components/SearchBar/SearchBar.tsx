import { useState } from 'react';

interface SearchBarProps {
  onSearch: (city: string) => void;
  loading: boolean;
  unit: 'celsius' | 'fahrenheit';
  onUnitChange: (unit: 'celsius' | 'fahrenheit') => void;
}

export const SearchBar = ({ onSearch, loading, unit, onUnitChange }: SearchBarProps) => {
  const [city, setCity] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = city.trim();
    if (!trimmed) return;
    onSearch(trimmed);
  };

  return (
    <form className="card search-bar" onSubmit={handleSubmit}>
      <label className="search-label" htmlFor="city-input-1">
        Search city
      </label>
      <input
        id="city-input-1"
        className="search-input"
        type="text"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        placeholder="Enter a city name..."
        disabled={loading}
      />
      <UnitToggle unit={unit} onUnitChange={onUnitChange} />
      <button className="btn-primary" type="submit" disabled={loading || !city.trim()}>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="20" y1="20" x2="16.65" y2="16.65" />
        </svg>
        Search
      </button>
    </form>
  );
};

type UnitToggleProps = Pick<SearchBarProps, 'unit' | 'onUnitChange'>;

function UnitToggle({ unit, onUnitChange }: UnitToggleProps) {
  return (
    <fieldset className="unit-toggle" aria-label="Temperature unit">
      <button
        className={`unit-btn ${unit === 'celsius' ? 'active' : ''}`}
        type="button"
        onClick={() => onUnitChange('celsius')}
        aria-pressed={unit === 'celsius'}
      >
        °C
      </button>
      <button
        className={`unit-btn ${unit === 'fahrenheit' ? 'active' : ''}`}
        type="button"
        onClick={() => onUnitChange('fahrenheit')}
        aria-pressed={unit === 'fahrenheit'}
      >
        °F
      </button>
    </fieldset>
  );
}
