import type { WeatherCondition, WeatherState } from '@winterdesk/shared';

function mapWmoToCondition(code: number): { condition: WeatherCondition; description: string } {
  if (code === 0 || code === 1) return { condition: 'clear_night', description: 'Clear & starry' };
  if (code === 45 || code === 48) return { condition: 'fog', description: 'Winter mist & fog' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { condition: 'snow', description: 'Snowfall' };
  }
  if (code >= 95) return { condition: 'storm', description: 'Thunderstorm' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'rain', description: 'Rain & drizzle' };
  }
  return { condition: 'clear_night', description: 'Crisp winter sky' };
}

export async function fetchCityWeather(cityQuery: string): Promise<WeatherState> {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl);
  if (!geoRes.ok) throw new Error('Geocoding failed');
  const geoJson = (await geoRes.json()) as {
    results?: { name: string; latitude: number; longitude: number; country?: string }[];
  };
  const place = geoJson.results?.[0];
  if (!place) throw new Error(`City not found: ${cityQuery}`);

  const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,wind_speed_10m`;
  const wxRes = await fetch(wxUrl);
  if (!wxRes.ok) throw new Error('Weather fetch failed');
  const wxJson = (await wxRes.json()) as {
    current: { temperature_2m: number; weather_code: number; wind_speed_10m: number };
  };

  const mapped = mapWmoToCondition(wxJson.current.weather_code);
  return {
    city: place.country ? `${place.name}, ${place.country}` : place.name,
    condition: mapped.condition,
    temperatureC: Math.round(wxJson.current.temperature_2m),
    windKmh: Math.round(wxJson.current.wind_speed_10m),
    description: mapped.description,
    updatedAt: new Date().toISOString(),
  };
}
