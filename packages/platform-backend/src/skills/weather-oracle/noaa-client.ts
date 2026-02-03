/**
 * NOAA Weather API Client
 * Fetch weather forecasts from NOAA
 */

const NOAA_API = 'https://api.weather.gov';

interface NOAAForecast {
  temperature: number;
  temperatureUnit: string;
  shortForecast: string;
  detailedForecast: string;
  probabilityOfPrecipitation?: number;
}

/**
 * Get weather forecast for a location
 */
export async function getWeatherForecast(
  latitude: number,
  longitude: number
): Promise<NOAAForecast | null> {
  try {
    // Step 1: Get grid point data
    const pointResponse = await fetch(
      `${NOAA_API}/points/${latitude},${longitude}`,
      {
        headers: {
          'User-Agent': 'ZigmaPlatform/1.0',
        },
      }
    );
    
    if (!pointResponse.ok) {
      console.error(`[NOAA] Point lookup failed: ${pointResponse.status}`);
      return null;
    }
    
    const pointData = await pointResponse.json() as {
      properties: {
        forecast: string;
      };
    };
    
    // Step 2: Get forecast
    const forecastResponse = await fetch(pointData.properties.forecast, {
      headers: {
        'User-Agent': 'ZigmaPlatform/1.0',
      },
    });
    
    if (!forecastResponse.ok) {
      console.error(`[NOAA] Forecast fetch failed: ${forecastResponse.status}`);
      return null;
    }
    
    const forecastData = await forecastResponse.json() as {
      properties: {
        periods: Array<{
          temperature: number;
          temperatureUnit: string;
          shortForecast: string;
          detailedForecast: string;
          probabilityOfPrecipitation?: {
            value: number;
          };
        }>;
      };
    };
    
    // Return first period (current forecast)
    const period = forecastData.properties.periods[0];
    if (!period) return null;
    
    return {
      temperature: period.temperature,
      temperatureUnit: period.temperatureUnit,
      shortForecast: period.shortForecast,
      detailedForecast: period.detailedForecast,
      probabilityOfPrecipitation: period.probabilityOfPrecipitation?.value,
    };
  } catch (error) {
    console.error('[NOAA] Failed to fetch forecast:', error);
    return null;
  }
}

/**
 * Get temperature forecast for a city
 */
export async function getCityTemperature(city: string): Promise<number | null> {
  // Common US city coordinates
  const cityCoords: Record<string, [number, number]> = {
    'new york': [40.7128, -74.0060],
    'los angeles': [34.0522, -118.2437],
    'chicago': [41.8781, -87.6298],
    'houston': [29.7604, -95.3698],
    'phoenix': [33.4484, -112.0740],
    'philadelphia': [39.9526, -75.1652],
    'san antonio': [29.4241, -98.4936],
    'san diego': [32.7157, -117.1611],
    'dallas': [32.7767, -96.7970],
    'miami': [25.7617, -80.1918],
  };
  
  const coords = cityCoords[city.toLowerCase()];
  if (!coords) {
    console.warn(`[NOAA] Unknown city: ${city}`);
    return null;
  }
  
  const forecast = await getWeatherForecast(coords[0], coords[1]);
  return forecast?.temperature || null;
}

/**
 * Extract location from market question
 */
export function extractLocation(question: string): string | null {
  const lowerQuestion = question.toLowerCase();
  
  // Common cities
  const cities = [
    'new york', 'los angeles', 'chicago', 'houston', 'phoenix',
    'philadelphia', 'san antonio', 'san diego', 'dallas', 'miami'
  ];
  
  for (const city of cities) {
    if (lowerQuestion.includes(city)) {
      return city;
    }
  }
  
  return null;
}
