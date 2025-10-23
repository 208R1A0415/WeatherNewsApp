import axios from 'axios';
import { DailyForecast, WeatherData, WeatherResponse } from '../types/Weather';

export const getWeather = async (
  latitude: number,
  longitude: number
): Promise<WeatherResponse | null> => {
  try {
   
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
    const weatherResponse = await axios.get(weatherUrl);

    const current = weatherResponse.data.current_weather;
    const daily = weatherResponse.data.daily;

    if (!current || !daily || !daily.time || !daily.temperature_2m_max || !daily.temperature_2m_min) {
      console.warn('Weather API missing data');
      return null;
    }

  
    const currentCondition: WeatherData['condition'] =
      current.temperature <= 10 ? 'cold' : current.temperature >= 25 ? 'hot' : 'cool';

   
    const forecast: DailyForecast[] = daily.time.slice(0, 5).map((date: string, i: number) => {
      const max = daily.temperature_2m_max[i];
      const min = daily.temperature_2m_min[i];
      let condition: DailyForecast['condition'] = 'cool';

      if (max <= 10) condition = 'cold';
      else if (max >= 25) condition = 'hot';

      return {
        date,
        maxTemp: max,
        minTemp: min,
        condition,
      };
    });

    
    let locationName = '';
    try {
      const geoResponse = await axios.get(
        `https://geocode.maps.co/reverse?lat=${latitude}&lon=${longitude}`
      );
      const address = geoResponse.data?.address || {};

      locationName =
        address.city || address.town || address.village || address.county || '';
    } catch (err) {
      console.warn('Failed to fetch city name for weather:', err);
    }

    return {
      current: {
        temperature: current.temperature,
        windspeed: current.windspeed,
        condition: currentCondition,
      },
      forecast,
      locationName,
    };
  } catch (error: any) {
    console.error('Failed to fetch weather:', error.message);
    return null;
  }
};


