import axios from 'axios';

export interface WeatherCondition {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  uvIndex: number;
  visibility: number;
  precipitation: {
    probability: number;
    type?: 'RAIN' | 'SNOW' | 'ICE';
  };
  weatherType: string;
  description: string;
  isDaytime: boolean;
}

export interface HourlyForecast {
  time: string;
  temperature: number;
  feelsLike: number;
  precipitation: {
    probability: number;
    type?: 'RAIN' | 'SNOW' | 'ICE';
  };
  windSpeed: number;
  weatherType: string;
  description: string;
}

export interface DailyForecast {
  date: string;
  high: number;
  low: number;
  precipitation: {
    probability: number;
    type?: 'RAIN' | 'SNOW' | 'ICE';
  };
  windSpeed: number;
  weatherType: string;
  description: string;
  sunrise: string;
  sunset: string;
}

export interface WeatherData {
  current: WeatherCondition;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  location: {
    latitude: number;
    longitude: number;
    name?: string;
  };
}

export interface GolfConditions {
  playability: 'excellent' | 'good' | 'fair' | 'poor' | 'unplayable';
  score: number; // 0-100
  factors: {
    temperature: { score: number; reason: string };
    wind: { score: number; reason: string };
    precipitation: { score: number; reason: string };
    visibility: { score: number; reason: string };
    comfort: { score: number; reason: string };
  };
  recommendations: string[];
  bestTimeToPlay?: string;
}

export class WeatherService {
  private apiKey: string;
  private baseUrl = 'https://weather.googleapis.com/v1';

  constructor() {
    this.apiKey = process.env.GOOGLE_PLACES_API_KEY || '';
    if (!this.apiKey) {
      console.warn('Google API key not configured for weather service');
    }
  }

  // Get current weather conditions
  async getCurrentWeather(latitude: number, longitude: number): Promise<WeatherCondition | null> {
    try {
      const response = await axios.get(`${this.baseUrl}/current/conditions:lookup`, {
        params: {
          key: this.apiKey,
          'location.latitude': latitude,
          'location.longitude': longitude
        }
      });

      const data = response.data;
      return {
        temperature: this.convertToFahrenheit(data.temperature?.degrees || 0),
        feelsLike: this.convertToFahrenheit(data.feelsLikeTemperature?.degrees || 0),
        humidity: data.relativeHumidity || 0,
        windSpeed: this.convertToMph(data.wind?.speed?.value || 0),
        windDirection: data.wind?.direction?.degrees || 0,
        uvIndex: data.uvIndex || 0,
        visibility: data.visibility?.value || 10,
        precipitation: {
          probability: data.precipitation?.probability?.percent || 0,
          type: data.precipitation?.probability?.type || undefined
        },
        weatherType: data.weatherCondition?.type || 'CLEAR',
        description: data.weatherCondition?.description?.text || 'Clear',
        isDaytime: data.isDaytime || true
      };
    } catch (error) {
      console.error('Error fetching current weather:', error);
      return null;
    }
  }

  // Get hourly forecast (next 24 hours)
  async getHourlyForecast(latitude: number, longitude: number): Promise<HourlyForecast[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/forecast/hours:lookup`, {
        params: {
          key: this.apiKey,
          'location.latitude': latitude,
          'location.longitude': longitude,
          hours: 24
        }
      });

      return response.data.hourlyForecasts?.map((hour: any) => ({
        time: hour.time,
        temperature: this.convertToFahrenheit(hour.temperature?.degrees || 0),
        feelsLike: this.convertToFahrenheit(hour.feelsLikeTemperature?.degrees || 0),
        precipitation: {
          probability: hour.precipitation?.probability?.percent || 0,
          type: hour.precipitation?.probability?.type || undefined
        },
        windSpeed: this.convertToMph(hour.wind?.speed?.value || 0),
        weatherType: hour.weatherCondition?.type || 'CLEAR',
        description: hour.weatherCondition?.description?.text || 'Clear'
      })) || [];
    } catch (error) {
      console.error('Error fetching hourly forecast:', error);
      return [];
    }
  }

  // Get daily forecast (next 7 days)
  async getDailyForecast(latitude: number, longitude: number): Promise<DailyForecast[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/forecast/days:lookup`, {
        params: {
          key: this.apiKey,
          'location.latitude': latitude,
          'location.longitude': longitude,
          days: 7
        }
      });

      return response.data.dailyForecasts?.map((day: any) => ({
        date: day.date,
        high: this.convertToFahrenheit(day.temperatureHigh?.degrees || 0),
        low: this.convertToFahrenheit(day.temperatureLow?.degrees || 0),
        precipitation: {
          probability: day.precipitation?.probability?.percent || 0,
          type: day.precipitation?.probability?.type || undefined
        },
        windSpeed: this.convertToMph(day.wind?.speed?.value || 0),
        weatherType: day.weatherCondition?.type || 'CLEAR',
        description: day.weatherCondition?.description?.text || 'Clear',
        sunrise: day.sunrise || '',
        sunset: day.sunset || ''
      })) || [];
    } catch (error) {
      console.error('Error fetching daily forecast:', error);
      return [];
    }
  }

  // Get complete weather data
  async getWeatherData(latitude: number, longitude: number): Promise<WeatherData | null> {
    try {
      const [current, hourly, daily] = await Promise.all([
        this.getCurrentWeather(latitude, longitude),
        this.getHourlyForecast(latitude, longitude),
        this.getDailyForecast(latitude, longitude)
      ]);

      if (!current) return null;

      return {
        current,
        hourly,
        daily,
        location: { latitude, longitude }
      };
    } catch (error) {
      console.error('Error fetching complete weather data:', error);
      return null;
    }
  }

  // Analyze golf playing conditions
  analyzeGolfConditions(weather: WeatherCondition, forecast?: HourlyForecast[]): GolfConditions {
    const scores = {
      temperature: this.scoreTemperature(weather.temperature),
      wind: this.scoreWind(weather.windSpeed),
      precipitation: this.scorePrecipitation(weather.precipitation.probability),
      visibility: this.scoreVisibility(weather.visibility),
      comfort: this.scoreComfort(weather.feelsLike, weather.humidity, weather.uvIndex)
    };

    const overallScore = Math.round(
      (scores.temperature.score * 0.25) +
      (scores.wind.score * 0.2) +
      (scores.precipitation.score * 0.25) +
      (scores.visibility.score * 0.15) +
      (scores.comfort.score * 0.15)
    );

    let playability: GolfConditions['playability'];
    if (overallScore >= 85) playability = 'excellent';
    else if (overallScore >= 70) playability = 'good';
    else if (overallScore >= 50) playability = 'fair';
    else if (overallScore >= 30) playability = 'poor';
    else playability = 'unplayable';

    const recommendations = this.generateRecommendations(weather, scores);
    const bestTimeToPlay = this.findBestTimeToPlay(forecast);

    return {
      playability,
      score: overallScore,
      factors: scores,
      recommendations,
      bestTimeToPlay
    };
  }

  // Temperature scoring (optimal: 65-75°F)
  private scoreTemperature(temp: number): { score: number; reason: string } {
    if (temp >= 65 && temp <= 75) {
      return { score: 100, reason: 'Perfect temperature for golf' };
    } else if (temp >= 55 && temp <= 85) {
      return { score: 80, reason: 'Good temperature for golf' };
    } else if (temp >= 45 && temp <= 95) {
      return { score: 60, reason: 'Playable temperature with extra layers/hydration' };
    } else if (temp >= 35 && temp <= 105) {
      return { score: 30, reason: 'Challenging temperature conditions' };
    } else {
      return { score: 10, reason: 'Extreme temperature - not recommended' };
    }
  }

  // Wind scoring (optimal: <10 mph)
  private scoreWind(windSpeed: number): { score: number; reason: string } {
    if (windSpeed < 5) {
      return { score: 100, reason: 'Calm conditions, perfect for accurate shots' };
    } else if (windSpeed < 10) {
      return { score: 85, reason: 'Light breeze, minimal impact on ball flight' };
    } else if (windSpeed < 15) {
      return { score: 65, reason: 'Moderate wind, adjust club selection' };
    } else if (windSpeed < 25) {
      return { score: 40, reason: 'Strong wind, challenging conditions' };
    } else {
      return { score: 15, reason: 'Very windy, difficult to play accurately' };
    }
  }

  // Precipitation scoring
  private scorePrecipitation(probability: number): { score: number; reason: string } {
    if (probability < 10) {
      return { score: 100, reason: 'Clear skies, no rain expected' };
    } else if (probability < 30) {
      return { score: 80, reason: 'Low chance of rain, should stay dry' };
    } else if (probability < 50) {
      return { score: 60, reason: 'Possible light rain, bring rain gear' };
    } else if (probability < 70) {
      return { score: 30, reason: 'Likely rain, consider rescheduling' };
    } else {
      return { score: 10, reason: 'High chance of rain, not recommended' };
    }
  }

  // Visibility scoring
  private scoreVisibility(visibility: number): { score: number; reason: string } {
    if (visibility >= 10) {
      return { score: 100, reason: 'Excellent visibility' };
    } else if (visibility >= 5) {
      return { score: 75, reason: 'Good visibility' };
    } else if (visibility >= 2) {
      return { score: 50, reason: 'Reduced visibility, use caution' };
    } else {
      return { score: 20, reason: 'Poor visibility, safety concerns' };
    }
  }

  // Comfort scoring (feels like temp, humidity, UV)
  private scoreComfort(feelsLike: number, humidity: number, uvIndex: number): { score: number; reason: string } {
    let score = 100;
    let reasons = [];

    // Feels like temperature
    if (feelsLike < 50 || feelsLike > 85) score -= 20;
    if (feelsLike < 40 || feelsLike > 95) score -= 30;

    // Humidity
    if (humidity > 70) {
      score -= 15;
      reasons.push('high humidity');
    }
    if (humidity > 85) score -= 10;

    // UV Index
    if (uvIndex > 7) {
      score -= 10;
      reasons.push('high UV exposure');
    }
    if (uvIndex > 10) score -= 10;

    const reasonText = reasons.length > 0 
      ? `Consider sun protection due to ${reasons.join(' and ')}`
      : 'Comfortable conditions';

    return { score: Math.max(score, 0), reason: reasonText };
  }

  // Generate playing recommendations
  private generateRecommendations(weather: WeatherCondition, scores: any): string[] {
    const recommendations = [];

    if (weather.temperature < 50) {
      recommendations.push('Dress in warm layers and consider hand warmers');
    } else if (weather.temperature > 85) {
      recommendations.push('Stay hydrated and take breaks in shade');
    }

    if (weather.windSpeed > 15) {
      recommendations.push('Choose less lofted clubs and play the wind');
    }

    if (weather.precipitation.probability > 30) {
      recommendations.push('Bring rain gear and waterproof golf bag');
    }

    if (weather.uvIndex > 7) {
      recommendations.push('Apply sunscreen and wear a hat');
    }

    if (weather.humidity > 75) {
      recommendations.push('Bring extra towels to keep grips dry');
    }

    return recommendations;
  }

  // Find the best time to play from hourly forecast
  private findBestTimeToPlay(forecast?: HourlyForecast[]): string | undefined {
    if (!forecast || forecast.length === 0) return undefined;

    let bestTime = '';
    let bestScore = 0;

    forecast.forEach(hour => {
      const tempScore = this.scoreTemperature(hour.temperature).score;
      const windScore = this.scoreWind(hour.windSpeed).score;
      const precipScore = this.scorePrecipitation(hour.precipitation.probability).score;
      
      const hourScore = (tempScore + windScore + precipScore) / 3;
      
      if (hourScore > bestScore) {
        bestScore = hourScore;
        bestTime = new Date(hour.time).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
      }
    });

    return bestTime;
  }

  // Utility functions
  private convertToFahrenheit(celsius: number): number {
    return Math.round((celsius * 9/5) + 32);
  }

  private convertToMph(kmh: number): number {
    return Math.round(kmh * 0.621371);
  }
}

export const weatherService = new WeatherService();