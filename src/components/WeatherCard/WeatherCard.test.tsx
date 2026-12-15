import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { CurrentWeather } from '../../types/weather';
import { WeatherCard } from './WeatherCard';

const weather: CurrentWeather = {
  city: 'Stockholm',
  lat: 59.33,
  lon: 18.07,
  temperature: 2,
  unit: 'celsius',
  condition: 'Cloudy',
  weatherCode: 3,
  weatherType: 'cloudy',
  updatedAt: '2026-01-26T14:20:00Z',
};

describe('WeatherCard', () => {
  it('hides previous weather while loading', () => {
    render(<WeatherCard weather={weather} loading error={null} onSave={vi.fn()} />);

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText(weather.city)).not.toBeInTheDocument();
  });

  it('shows an error as an alert', () => {
    render(<WeatherCard weather={null} loading={false} error="City not found" onSave={vi.fn()} />);

    expect(screen.getByRole('alert')).toHaveTextContent('City not found');
  });

  it('renders nothing without weather data', () => {
    const { container } = render(
      <WeatherCard weather={null} loading={false} error={null} onSave={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ['celsius', 2, '2°C'],
    ['fahrenheit', 36, '36°F'],
  ] as const)('shows the city, conditions and temperature in %s', (unit, temperature, expected) => {
    render(
      <WeatherCard
        weather={{ ...weather, unit, temperature }}
        loading={false}
        error={null}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: weather.city })).toBeInTheDocument();

    expect(screen.getByText(weather.condition)).toBeInTheDocument();
    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});

describe('WeatherCard saving', () => {
  it('passes the current location to onSave once on click', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(<WeatherCard weather={weather} loading={false} error={null} onSave={onSave} />);

    expect(onSave).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /save location/iu }));

    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      id: '59.33:18.07:metric',
      name: weather.city,
      latitude: weather.lat,
      longitude: weather.lon,
      units: 'metric',
      status: 'success',
      weather: { code: 3, tempC: 2, fetchedAt: Date.parse(weather.updatedAt) },
    });
  });
});
