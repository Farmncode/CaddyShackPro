import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, MapPin, Target, Wind, Thermometer, Compass, Zap, Brain, Navigation, Play, Square, RefreshCw, Map, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import GolfCourseMap from '@/components/GolfCourseMap';
import CourseSelector from '@/components/CourseSelector';

export default function LiveGPSCaddy() {
  const { isAuthenticated } = useAuth();
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [distanceUnit, setDistanceUnit] = useState('yards');
  const [currentHole, setCurrentHole] = useState(1);
  const [pinDistance, setPinDistance] = useState<number | null>(null);
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [elevation, setElevation] = useState<number | null>(null);
  const [lastUpdate, setLastUpdate] = useState<string>('');
  const [showMap, setShowMap] = useState(false);
  const [showCourseSelector, setShowCourseSelector] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const watchId = useRef<number | null>(null);

  // Golf course pin locations (example data - would come from course database)
  const courseData = {
    1: { lat: 34.8099, lng: -120.4225, par: 4, yardage: 385 },
    2: { lat: 34.8105, lng: -120.4230, par: 3, yardage: 165 },
    3: { lat: 34.8110, lng: -120.4235, par: 5, yardage: 520 },
    4: { lat: 34.8095, lng: -120.4220, par: 4, yardage: 420 },
    5: { lat: 34.8085, lng: -120.4215, par: 3, yardage: 180 },
    6: { lat: 34.8115, lng: -120.4240, par: 4, yardage: 390 }
  };

  // Calculate distance between two GPS points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    // Convert to yards if needed
    return distanceUnit === 'yards' ? distance * 1.09361 : distance;
  };

  // Start GPS tracking
  const startGPSTracking = () => {
    if (!navigator.geolocation) {
      alert('GPS not supported by this browser');
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0
    };

    setIsActive(true);
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setLocation(newLocation);
        setAccuracy(position.coords.accuracy);
        setSpeed(position.coords.speed);
        setHeading(position.coords.heading);
        setElevation(position.coords.altitude);
        setLastUpdate(new Date().toLocaleTimeString());

        // Calculate distance to current hole pin
        const holeData = courseData[currentHole as keyof typeof courseData];
        if (holeData) {
          const distance = calculateDistance(
            newLocation.lat, 
            newLocation.lng, 
            holeData.lat, 
            holeData.lng
          );
          setPinDistance(Math.round(distance));
        }

        // Get AI recommendation based on conditions
        generateAIRecommendation(newLocation, holeData);
      },
      (error) => {
        console.error('GPS Error:', error);
        alert('GPS tracking failed. Please enable location services.');
        setIsActive(false);
      },
      options
    );
  };

  // Stop GPS tracking
  const stopGPSTracking = () => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setIsActive(false);
  };

  // Generate AI recommendations
  const generateAIRecommendation = async (currentPos: {lat: number, lng: number}, holeData: any) => {
    if (!weatherData || !holeData) return;

    const distance = pinDistance || 0;
    const windSpeed = weatherData.current?.wind_mph || 0;
    const temp = weatherData.current?.temp_f || 70;
    const humidity = weatherData.current?.humidity || 50;
    
    let club = '';
    let strategy = '';

    // AI club selection logic
    if (distance < 100) {
      club = windSpeed > 10 ? 'Sand Wedge' : 'Pitching Wedge';
      strategy = 'Focus on accuracy over distance. Pin is close.';
    } else if (distance < 150) {
      club = windSpeed > 15 ? '8 Iron' : '9 Iron';
      strategy = 'Mid-range shot. Account for wind direction.';
    } else if (distance < 200) {
      club = temp > 80 ? '6 Iron' : '7 Iron';
      strategy = 'Consider elevation change and pin position.';
    } else {
      club = distance > 250 ? 'Driver' : '3 Wood';
      strategy = 'Long shot required. Check for hazards.';
    }

    // Wind adjustment
    if (windSpeed > 10) {
      strategy += ` Wind: ${windSpeed}mph - adjust aim accordingly.`;
    }

    setAiRecommendation(`${club} | ${strategy}`);
  };

  // Fetch weather data
  const fetchWeatherData = async () => {
    try {
      const response = await fetch('/api/weather/golf-conditions', {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setWeatherData(data.weather);
      }
    } catch (error) {
      console.error('Weather fetch failed:', error);
    }
  };

  // Load settings and fetch weather on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('gpsSettings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      setDistanceUnit(settings.distanceUnit || 'yards');
    }
    fetchWeatherData();
  }, []);

  return (
    <div className="max-w-md mx-auto bg-gray-900 text-white min-h-screen">
      {/* Header */}
      <div className="bg-gray-800 px-4 py-3 flex items-center justify-between border-b border-gray-700">
        <button 
          onClick={() => window.history.back()}
          className="p-2 hover:bg-gray-700 rounded-full"
          data-testid="button-back"
        >
          <ArrowLeft className="h-6 w-6 text-white" />
        </button>
        <div className="flex items-center space-x-2">
          <Navigation className="h-6 w-6 text-green-500" />
          <h1 className="text-lg font-bold">Live GPS Caddy</h1>
        </div>
        <button 
          onClick={fetchWeatherData}
          className="p-2 hover:bg-gray-700 rounded-full"
        >
          <RefreshCw className="h-5 w-5 text-gray-400" />
        </button>
      </div>

      {/* GPS Status */}
      <div className="px-4 py-3 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-sm">GPS {isActive ? 'ACTIVE' : 'INACTIVE'}</span>
          </div>
          {accuracy && (
            <span className="text-xs text-gray-400">±{accuracy.toFixed(0)}m accuracy</span>
          )}
        </div>
        {lastUpdate && (
          <div className="text-xs text-gray-400 mt-1">Last update: {lastUpdate}</div>
        )}
      </div>

      {/* Main GPS Controls */}
      <div className="px-4 py-6">
        <div className="text-center mb-6">
          {!isActive ? (
            <button
              onClick={startGPSTracking}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-4 rounded-2xl text-lg font-bold flex items-center space-x-3 mx-auto"
              data-testid="button-start-gps"
            >
              <Play className="h-6 w-6" />
              <span>Start Live Tracking</span>
            </button>
          ) : (
            <button
              onClick={stopGPSTracking}
              className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 rounded-2xl text-lg font-bold flex items-center space-x-3 mx-auto"
              data-testid="button-stop-gps"
            >
              <Square className="h-6 w-6" />
              <span>Stop Tracking</span>
            </button>
          )}
        </div>

        {/* Location Data */}
        {location && (
          <div className="bg-gray-800 rounded-xl p-4 mb-4">
            <div className="flex items-center space-x-2 mb-3">
              <MapPin className="h-5 w-5 text-blue-500" />
              <span className="font-semibold">Current Position</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-400">Latitude:</span>
                <br />
                <span className="font-mono">{location.lat.toFixed(6)}</span>
              </div>
              <div>
                <span className="text-gray-400">Longitude:</span>
                <br />
                <span className="font-mono">{location.lng.toFixed(6)}</span>
              </div>
              {elevation && (
                <div>
                  <span className="text-gray-400">Elevation:</span>
                  <br />
                  <span>{elevation.toFixed(0)}m</span>
                </div>
              )}
              {speed && (
                <div>
                  <span className="text-gray-400">Speed:</span>
                  <br />
                  <span>{(speed * 2.237).toFixed(1)} mph</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Current Hole Info */}
        <div className="bg-gray-800 rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Target className="h-5 w-5 text-yellow-500" />
              <span className="font-semibold">Hole {currentHole}</span>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentHole(Math.max(1, currentHole - 1))}
                className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded"
              >
                -
              </button>
              <button
                onClick={() => setCurrentHole(Math.min(18, currentHole + 1))}
                className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded"
              >
                +
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-400">Par:</span>
              <br />
              <span className="text-xl font-bold">{courseData[currentHole as keyof typeof courseData]?.par || 4}</span>
            </div>
            <div>
              <span className="text-gray-400">Total Yardage:</span>
              <br />
              <span className="text-xl font-bold">{courseData[currentHole as keyof typeof courseData]?.yardage || 400}</span>
            </div>
          </div>
          {pinDistance !== null && (
            <div className="mt-3 p-3 bg-green-900 rounded-lg">
              <div className="text-center">
                <div className="text-gray-400 text-xs">Distance to Pin</div>
                <div className="text-3xl font-bold text-green-400">
                  {pinDistance} {distanceUnit === 'yards' ? 'yds' : 'm'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Weather Conditions */}
        {weatherData && (
          <div className="bg-gray-800 rounded-xl p-4 mb-4">
            <div className="flex items-center space-x-2 mb-3">
              <Wind className="h-5 w-5 text-blue-500" />
              <span className="font-semibold">Live Conditions</span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="text-center">
                <Thermometer className="h-4 w-4 text-red-500 mx-auto mb-1" />
                <div className="text-gray-400">Temp</div>
                <div className="font-bold">{weatherData.current?.temp_f}°F</div>
              </div>
              <div className="text-center">
                <Wind className="h-4 w-4 text-blue-500 mx-auto mb-1" />
                <div className="text-gray-400">Wind</div>
                <div className="font-bold">{weatherData.current?.wind_mph} mph</div>
              </div>
              <div className="text-center">
                <Compass className="h-4 w-4 text-green-500 mx-auto mb-1" />
                <div className="text-gray-400">Direction</div>
                <div className="font-bold">{weatherData.current?.wind_dir}</div>
              </div>
            </div>
          </div>
        )}

        {/* Course Selection */}
        <div className="mb-4">
          <button
            onClick={() => setShowCourseSelector(!showCourseSelector)}
            className="w-full bg-green-600 hover:bg-green-700 text-white p-3 rounded-xl flex items-center justify-center space-x-2 mb-3"
            data-testid="button-select-course"
          >
            <Search className="h-5 w-5" />
            <span>{selectedCourse ? `${selectedCourse.name}` : 'Select Golf Course'}</span>
          </button>
          
          {showCourseSelector && (
            <CourseSelector
              onCourseSelect={(course) => {
                setSelectedCourse(course);
                setShowCourseSelector(false);
                // Reset to hole 1 for new course
                setCurrentHole(1);
              }}
              selectedCourse={selectedCourse}
            />
          )}
        </div>

        {/* Course Map Toggle */}
        {selectedCourse && (
          <div className="mb-4">
            <button
              onClick={() => setShowMap(!showMap)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl flex items-center justify-center space-x-2"
              data-testid="button-toggle-map"
            >
              <Map className="h-5 w-5" />
              <span>{showMap ? 'Hide Course Map' : 'Show Course Map'}</span>
            </button>
          </div>
        )}

        {/* Golf Course Map */}
        {showMap && selectedCourse && (
          <div className="mb-4">
            <GolfCourseMap
              playerLocation={location}
              currentHole={currentHole}
              onDistanceUpdate={(distance) => setPinDistance(distance)}
              distanceUnit={distanceUnit}
              courseData={selectedCourse}
            />
          </div>
        )}

        {/* AI Recommendation */}
        {aiRecommendation && (
          <div className="bg-gradient-to-r from-purple-900 to-blue-900 rounded-xl p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Brain className="h-5 w-5 text-purple-400" />
              <span className="font-semibold">AI Caddy Recommendation</span>
            </div>
            <div className="bg-black bg-opacity-30 rounded-lg p-3">
              <div className="text-sm text-purple-200">{aiRecommendation}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}