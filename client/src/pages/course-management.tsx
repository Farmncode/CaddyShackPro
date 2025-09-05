import { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Target, Wind, Thermometer, Compass, Zap, Brain, Navigation } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function CourseManagement() {
  const { isAuthenticated } = useAuth();
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [distanceUnit, setDistanceUnit] = useState('yards');
  const [currentHole, setCurrentHole] = useState(1);
  const [pinDistance, setPinDistance] = useState<number | null>(null);
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);

  // Load settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem('gpsSettings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      setDistanceUnit(settings.distanceUnit || 'yards');
      setWindSlopeEnabled(settings.windSlopeEnabled || false);
      setClubRecommendationsEnabled(settings.clubRecommendationsEnabled || false);
    }
  }, []);

  // Save settings to localStorage
  const saveSettings = () => {
    const settings = {
      distanceUnit,
      windSlopeEnabled,
      clubRecommendationsEnabled
    };
    localStorage.setItem('gpsSettings', JSON.stringify(settings));
  };

  const handlePlay = () => {
    saveSettings();
    // Navigate to course selection or active round
    window.location.href = '/courses';
  };

  return (
    <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white px-4 py-3 flex items-center justify-between border-b">
        <button 
          onClick={() => window.history.back()}
          className="p-2 hover:bg-gray-100 rounded-full"
          data-testid="button-back"
        >
          <ArrowLeft className="h-6 w-6 text-gray-700" />
        </button>
        <button 
          onClick={() => window.location.href = '/'}
          className="text-lg font-bold text-gray-900"
        >
          ✕
        </button>
      </div>

      {/* GPS Icon and Title */}
      <div className="bg-white px-6 py-8 text-center">
        <div className="mb-6">
          {/* GPS Map Icon */}
          <div className="mx-auto w-24 h-16 bg-green-100 rounded-2xl flex items-center justify-center mb-4">
            <div className="relative">
              <div className="w-16 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl"></div>
              <div className="absolute top-2 left-6">
                <MapPin className="h-6 w-6 text-blue-600 fill-blue-600" />
              </div>
            </div>
          </div>
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Set Your GPS</h1>
        <h2 className="text-2xl font-bold text-gray-900">Distance Preferences</h2>
      </div>

      {/* Settings */}
      <div className="px-6 space-y-6">
        {/* Distance Unit Selection */}
        <div>
          <label className="block text-lg font-semibold text-gray-900 mb-3">
            Distance
          </label>
          <div className="relative">
            <button
              onClick={() => setShowDistanceDropdown(!showDistanceDropdown)}
              className="w-full bg-white border border-gray-200 rounded-lg px-4 py-4 flex items-center justify-between text-left"
              data-testid="button-distance-unit"
            >
              <span className="text-lg text-gray-900 capitalize">{distanceUnit}</span>
              <ChevronDown className={`h-5 w-5 text-blue-600 transition-transform ${showDistanceDropdown ? 'rotate-180' : ''}`} />
            </button>
            
            {showDistanceDropdown && (
              <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg mt-1 shadow-lg z-10">
                <button
                  onClick={() => {
                    setDistanceUnit('yards');
                    setShowDistanceDropdown(false);
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 text-gray-900"
                  data-testid="option-yards"
                >
                  Yards
                </button>
                <button
                  onClick={() => {
                    setDistanceUnit('meters');
                    setShowDistanceDropdown(false);
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 text-gray-900 border-t border-gray-200"
                  data-testid="option-meters"
                >
                  Meters
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Wind & Slope Adjustments */}
        <div className="bg-white rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-900">Wind & Slope Adjustments</h3>
            <button
              onClick={() => setWindSlopeEnabled(!windSlopeEnabled)}
              className="p-1"
              data-testid="toggle-wind-slope"
            >
              {windSlopeEnabled ? (
                <ToggleRight className="h-8 w-8 text-blue-600" />
              ) : (
                <ToggleLeft className="h-8 w-8 text-gray-400" />
              )}
            </button>
          </div>
          <div className="flex items-start space-x-3">
            <div className="text-orange-500 mt-1">▶</div>
            <p className="text-sm text-gray-600 leading-relaxed">
              Includes real time adjustments for wind, slope, temperature, lie angle, rain & altitude.
            </p>
          </div>
        </div>

        {/* Club Recommendations */}
        <div className="bg-white rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-900">Club Recommendations</h3>
            <button
              onClick={() => setClubRecommendationsEnabled(!clubRecommendationsEnabled)}
              className="p-1"
              data-testid="toggle-club-recommendations"
            >
              {clubRecommendationsEnabled ? (
                <ToggleRight className="h-8 w-8 text-blue-600" />
              ) : (
                <ToggleLeft className="h-8 w-8 text-gray-400" />
              )}
            </button>
          </div>
          <div className="flex items-start space-x-3">
            <div className="text-orange-500 mt-1">▶</div>
            <p className="text-sm text-gray-600 leading-relaxed">
              Plays Like Distance Adjustments and Club Recommendations are Premium Features.
            </p>
          </div>
        </div>
      </div>

      {/* Play Button */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto p-6 bg-white border-t">
        <button
          onClick={handlePlay}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold py-4 rounded-lg transition-colors"
          data-testid="button-play"
        >
          Play
        </button>
      </div>
    </div>
  );
}