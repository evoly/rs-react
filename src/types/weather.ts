export type WeatherType =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rain'
  | 'snow'
  | 'thunderstorm'
  | 'unknown';

export interface CurrentWeather {
  city: string;
  lat: number;
  lon: number;
  temperature: number;
  weatherCode: number;
  weatherType: WeatherType;
  condition: string;
  updatedAt: string;
  unit: string;
}
