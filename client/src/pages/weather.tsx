import React, { useState, useEffect } from 'react';
import { ArrowLeft, Cloud, Sun, Wind, Eye, Droplets, Thermometer, Compass, MapPin, Calendar, Clock, RefreshCw } from 'lucide-react';
import { useLocation } from 'wouter';

interface WeatherData {
  weather: {
    current: {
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
    };
    hourly: Array<{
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
    }>;
  };
  golfConditions: {
    playability: 'excellent' | 'good' | 'fair' | 'poor' | 'unplayable';
    score: number;
    factors: {
      temperature: { score: number; reason: string };
      wind: { score: number; reason: string };
      precipitation: { score: number; reason: string };
      visibility: { score: number; reason: string };
      comfort: { score: number; reason: string };
    };
    recommendations: string[];
    bestTimeToPlay?: string;
  };
}

export default function Weather() {
  const [, navigate] = useLocation();
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchWeatherData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Get user's location
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        });
      });

      const { latitude, longitude } = position.coords;

      const response = await fetch(`/api/weather/golf-conditions?lat=${latitude}&lng=${longitude}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch weather data');
      }

      const data: WeatherData = await response.json();
      setWeatherData(data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Weather fetch error:', err);
      setError('Unable to get weather data. Please check location permissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeatherData();
  }, []);

  const getWeatherIcon = (weatherType: string, isDaytime: boolean) => {
    const iconClass = "h-12 w-12";
    
    switch (weatherType.toUpperCase()) {
      case 'CLEAR':
        return isDaytime ? <Sun className={`${iconClass} text-yellow-500`} /> : <span className="text-4xl">🌙</span>;
      case 'CLOUDS':
      case 'CLOUDY':
        return <Cloud className={`${iconClass} text-gray-500`} />;
      case 'RAIN':
        return <span className="text-4xl">🌧️</span>;
      case 'SNOW':
        return <span className="text-4xl">❄️</span>;
      case 'THUNDERSTORM':
        return <span className="text-4xl">⛈️</span>;
      default:
        return <Cloud className={`${iconClass} text-gray-500`} />;
    }
  };

  const getPlayabilityColor = (playability: string) => {
    switch (playability) {
      case 'excellent': return 'text-green-600 bg-green-100';
      case 'good': return 'text-blue-600 bg-blue-100';
      case 'fair': return 'text-yellow-600 bg-yellow-100';
      case 'poor': return 'text-orange-600 bg-orange-100';
      case 'unplayable': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/')}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <ArrowLeft className="h-6 w-6 text-gray-700" />
              </button>
              <h1 className="text-xl font-bold text-gradient">CaddyShack Weather</h1>
            </div>
            <RefreshCw className="h-5 w-5 text-gray-400 animate-spin" />
          </div>
        </div>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 text-blue-500 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Getting weather data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/')}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <ArrowLeft className="h-6 w-6 text-gray-700" />
              </button>
              <h1 className="text-xl font-bold text-gradient">CaddyShack Weather</h1>
            </div>
            <button
              onClick={fetchWeatherData}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <RefreshCw className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </div>
        <div className="flex items-center justify-center h-96">
          <div className="text-center px-4">
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchWeatherData}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!weatherData) return null;

  const { weather, golfConditions } = weatherData;

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">CaddyShack Weather</h1>
          </div>
          <button
            onClick={fetchWeatherData}
            className="p-2 hover:bg-gray-100 rounded-full"
            data-testid="button-refresh"
          >
            <RefreshCw className="h-5 w-5 text-gray-600" />
          </button>
        </div>
      </div>

      <div className="px-4 py-6 pb-24">
        {/* Current Weather */}
        <div className="feed-card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center space-x-2 text-sm text-gray-500 mb-1">
                <MapPin className="h-4 w-4" />
                <span>Current Location</span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-gray-400">
                <Clock className="h-3 w-3" />
                <span>Updated {lastUpdated.toLocaleTimeString()}</span>
              </div>
            </div>
            {getWeatherIcon(weather.current.weatherType, weather.current.isDaytime)}
          </div>
          
          <div className="flex items-baseline space-x-2 mb-2">
            <span className="text-3xl font-bold">{weather.current.temperature}°F</span>
            <span className="text-lg text-gray-600">feels like {weather.current.feelsLike}°F</span>
          </div>
          
          <p className="text-gray-600 capitalize mb-4">{weather.current.description}</p>

          {/* Golf Conditions */}
          <div className={`px-3 py-2 rounded-lg ${getPlayabilityColor(golfConditions.playability)} mb-4`}>
            <div className="flex items-center justify-between">
              <span className="font-semibold capitalize">Golf Conditions: {golfConditions.playability}</span>
              <span className="font-bold">{golfConditions.score}/100</span>
            </div>
          </div>

          {/* Weather Details Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <Wind className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-sm font-semibold">{weather.current.windSpeed} mph</div>
                <div className="text-xs text-gray-500">Wind Speed</div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Droplets className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-sm font-semibold">{weather.current.humidity}%</div>
                <div className="text-xs text-gray-500">Humidity</div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Eye className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-sm font-semibold">{weather.current.visibility} mi</div>
                <div className="text-xs text-gray-500">Visibility</div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Sun className="h-5 w-5 text-yellow-500" />
              <div>
                <div className="text-sm font-semibold">UV {weather.current.uvIndex}</div>
                <div className="text-xs text-gray-500">UV Index</div>
              </div>
            </div>
          </div>
        </div>

        {/* Golf Recommendations */}
        <div className="feed-card p-4 mb-6">
          <h3 className="font-bold text-lg mb-3">🏌️ Golf Recommendations</h3>
          <div className="space-y-2">
            {golfConditions.recommendations.map((rec, index) => (
              <div key={index} className="flex items-start space-x-2">
                <span className="text-green-600 mt-1">•</span>
                <span className="text-sm text-gray-700">{rec}</span>
              </div>
            ))}
          </div>
          {golfConditions.bestTimeToPlay && (
            <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-green-600" />
                <span className="text-sm font-semibold text-green-800">Best Time to Play:</span>
                <span className="text-sm text-green-700">{golfConditions.bestTimeToPlay}</span>
              </div>
            </div>
          )}
        </div>

        {/* Hourly Forecast */}
        <div className="feed-card p-4">
          <h3 className="font-bold text-lg mb-3">24-Hour Forecast</h3>
          <div className="overflow-x-auto">
            <div className="flex space-x-4" style={{ minWidth: 'max-content' }}>
              {weather.hourly.slice(0, 8).map((hour, index) => (
                <div key={index} className="text-center min-w-0" style={{ minWidth: '80px' }}>
                  <div className="text-xs text-gray-500 mb-1">
                    {new Date(hour.time).toLocaleTimeString([], { hour: 'numeric' })}
                  </div>
                  <div className="mb-2">
                    {getWeatherIcon(hour.weatherType, true)}
                  </div>
                  <div className="font-semibold text-sm">{Math.round(hour.temperature)}°</div>
                  <div className="text-xs text-gray-500">{hour.precipitation.probability}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}