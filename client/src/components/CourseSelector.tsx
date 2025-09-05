import { useState, useEffect } from 'react';
import { Search, MapPin, Star, Phone, Globe, ChevronRight } from 'lucide-react';

interface Course {
  id: string;
  name: string;
  address: string;
  location: {
    lat: number;
    lng: number;
  };
  rating?: number;
  phone?: string;
  website?: string;
  photoUrl?: string;
}

interface CourseSelectorProps {
  onCourseSelect: (course: Course) => void;
  selectedCourse?: Course | null;
}

export default function CourseSelector({ onCourseSelect, selectedCourse }: CourseSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState<'nearby' | 'nationwide'>('nearby');
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

  // Get user location for nearby search
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Location access denied:', error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    }
  }, []);

  // Search courses
  const searchCourses = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    try {
      let url = '/api/courses?';
      
      if (searchType === 'nearby' && userLocation) {
        // Search nearby courses
        url += `latitude=${userLocation.lat}&longitude=${userLocation.lng}&radius=50&search=${encodeURIComponent(searchQuery)}`;
      } else {
        // Nationwide search
        url += `search=${encodeURIComponent(searchQuery)}`;
      }

      const response = await fetch(url, { credentials: 'include' });
      
      if (response.ok) {
        const data = await response.json();
        setCourses(data.slice(0, 20)); // Limit to 20 results
      } else {
        console.error('Failed to search courses');
        setCourses([]);
      }
    } catch (error) {
      console.error('Error searching courses:', error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  // Load nearby courses on mount
  useEffect(() => {
    if (userLocation && !searchQuery) {
      loadNearbyCourses();
    }
  }, [userLocation]);

  const loadNearbyCourses = async () => {
    if (!userLocation) return;
    
    setLoading(true);
    try {
      const response = await fetch(
        `/api/courses?latitude=${userLocation.lat}&longitude=${userLocation.lng}&radius=25`,
        { credentials: 'include' }
      );
      
      if (response.ok) {
        const data = await response.json();
        setCourses(data.slice(0, 15));
      }
    } catch (error) {
      console.error('Error loading nearby courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      searchCourses();
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <div className="flex items-center space-x-2 mb-4">
        <MapPin className="h-5 w-5 text-green-500" />
        <h3 className="font-semibold text-white">Select Golf Course</h3>
      </div>

      {/* Search Type Toggle */}
      <div className="flex mb-3 bg-gray-700 rounded-lg p-1">
        <button
          onClick={() => setSearchType('nearby')}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            searchType === 'nearby' 
              ? 'bg-green-600 text-white' 
              : 'text-gray-300 hover:text-white'
          }`}
          data-testid="button-search-nearby"
        >
          Nearby
        </button>
        <button
          onClick={() => setSearchType('nationwide')}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            searchType === 'nationwide' 
              ? 'bg-green-600 text-white' 
              : 'text-gray-300 hover:text-white'
          }`}
          data-testid="button-search-nationwide"
        >
          Nationwide
        </button>
      </div>

      {/* Search Input */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={searchType === 'nearby' ? 'Search nearby courses...' : 'Search any US golf course...'}
          className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-transparent"
          data-testid="input-course-search"
        />
        <button
          onClick={searchCourses}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
          disabled={loading}
          data-testid="button-search-courses"
        >
          {loading ? '...' : 'Search'}
        </button>
      </div>

      {/* Selected Course Display */}
      {selectedCourse && (
        <div className="mb-4 p-3 bg-green-900 bg-opacity-50 border border-green-500 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-green-400">{selectedCourse.name}</div>
              <div className="text-xs text-gray-300">{selectedCourse.address}</div>
            </div>
            <div className="text-green-500">✓</div>
          </div>
        </div>
      )}

      {/* Course Results */}
      <div className="space-y-2 max-h-80 overflow-y-auto">
        {loading && (
          <div className="text-center py-8">
            <div className="text-gray-400">Searching {searchType === 'nationwide' ? 'all US' : 'nearby'} golf courses...</div>
          </div>
        )}
        
        {!loading && courses.length === 0 && searchQuery && (
          <div className="text-center py-8">
            <div className="text-gray-400">No golf courses found</div>
            <div className="text-xs text-gray-500 mt-1">Try a different search term</div>
          </div>
        )}

        {courses.map((course) => (
          <button
            key={course.id}
            onClick={() => onCourseSelect(course)}
            className={`w-full text-left p-3 rounded-lg border transition-colors hover:bg-gray-700 ${
              selectedCourse?.id === course.id
                ? 'border-green-500 bg-green-900 bg-opacity-30'
                : 'border-gray-600 bg-gray-750'
            }`}
            data-testid={`course-option-${course.id}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="font-medium text-white mb-1">{course.name}</div>
                <div className="text-xs text-gray-400 mb-2">{course.address}</div>
                
                <div className="flex items-center space-x-3">
                  {course.rating && (
                    <div className="flex items-center space-x-1">
                      <Star className="h-3 w-3 text-yellow-500 fill-current" />
                      <span className="text-xs text-gray-300">{course.rating.toFixed(1)}</span>
                    </div>
                  )}
                  {course.phone && (
                    <div className="flex items-center space-x-1">
                      <Phone className="h-3 w-3 text-gray-400" />
                      <span className="text-xs text-gray-400">Phone</span>
                    </div>
                  )}
                  {course.website && (
                    <div className="flex items-center space-x-1">
                      <Globe className="h-3 w-3 text-gray-400" />
                      <span className="text-xs text-gray-400">Website</span>
                    </div>
                  )}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0 mt-1" />
            </div>
          </button>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mt-4 flex space-x-2">
        <button
          onClick={() => {
            setSearchQuery('');
            if (userLocation) loadNearbyCourses();
          }}
          className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded-lg text-sm"
          data-testid="button-nearby-courses"
        >
          Show Nearby
        </button>
        <button
          onClick={() => {
            setSearchQuery('Pebble Beach');
            setSearchType('nationwide');
            searchCourses();
          }}
          className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded-lg text-sm"
          data-testid="button-famous-courses"
        >
          Famous Courses
        </button>
      </div>
    </div>
  );
}