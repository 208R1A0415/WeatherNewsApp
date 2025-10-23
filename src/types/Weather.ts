export interface WeatherData {
  temperature: number;
  condition: 'cold' | 'hot' | 'cool';
  windspeed: number;
}

export interface DailyForecast {
  date: string;
  maxTemp: number;
  minTemp: number;
  condition: 'cold' | 'hot' | 'cool';
}

export interface WeatherResponse {
  current: WeatherData;
  forecast: DailyForecast[];
  locationName: string; 
}