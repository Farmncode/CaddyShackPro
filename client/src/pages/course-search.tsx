import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, MapPin, Star, DollarSign, Clock, Filter, Navigation, Phone, Globe, Users, Calendar } from 'lucide-react';
import { useLocation } from 'wouter';

interface GolfCourse {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  rating: number;
  reviews: number;
  priceRange: string;
  distance: number;
  holes: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Championship';
  amenities: string[];
  phone: string;
  website: string;
  image: string;
  description: string;
  availableToday: boolean;
  nextAvailableTime?: string;
}

export default function CourseSearch() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('distance');
  const [showFilters, setShowFilters] = useState(false);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [courses, setCourses] = useState<GolfCourse[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock golf courses data
  const mockCourses: GolfCourse[] = [
    {
      id: '1',
      name: 'Pine Valley Golf Club',
      address: '2301 Pine Valley Road',
      city: 'Pine Valley',
      state: 'NJ',
      rating: 4.8,
      reviews: 1247,
      priceRange: '$200-$400',
      distance: 2.3,
      holes: 18,
      difficulty: 'Championship',
      amenities: ['Pro Shop', 'Restaurant', 'Driving Range', 'Putting Green', 'Caddies Available'],
      phone: '(856) 783-3000',
      website: 'pinevalley.com',
      image: '🏌️‍♂️',
      description: 'Consistently ranked as the world\'s best golf course with pristine conditions.',
      availableToday: true,
      nextAvailableTime: '2:30 PM'
    },
    {
      id: '2', 
      name: 'Augusta National Golf Club',
      address: '2604 Washington Road',
      city: 'Augusta',
      state: 'GA',
      rating: 4.9,
      reviews: 856,
      priceRange: '$300-$500',
      distance: 5.7,
      holes: 18,
      difficulty: 'Championship',
      amenities: ['Pro Shop', 'Restaurant', 'Caddies Available', 'Private Dining'],
      phone: '(706) 667-6000',
      website: 'masters.com',
      image: '🌸',
      description: 'Home of the Masters Tournament, featuring azaleas and pristine greens.',
      availableToday: false,
      nextAvailableTime: 'Tomorrow 8:00 AM'
    },
    {
      id: '3',
      name: 'Pebble Beach Golf Links',
      address: '1700 17 Mile Drive',
      city: 'Pebble Beach',
      state: 'CA',
      rating: 4.7,
      reviews: 2156,
      priceRange: '$400-$600',
      distance: 8.2,
      holes: 18,
      difficulty: 'Advanced',
      amenities: ['Pro Shop', 'Restaurant', 'Ocean Views', 'Lodge', 'Spa'],
      phone: '(831) 624-3811',
      website: 'pebblebeach.com',
      image: '🌊',
      description: 'Spectacular oceanfront golf with dramatic cliff-side holes.',
      availableToday: true,
      nextAvailableTime: '11:00 AM'
    },
    {
      id: '4',
      name: 'Bethpage Black',
      address: '99 Quaker Meeting House Road',
      city: 'Farmingdale',
      state: 'NY',
      rating: 4.5,
      reviews: 1832,
      priceRange: '$50-$150',
      distance: 12.1,
      holes: 18,
      difficulty: 'Championship',
      amenities: ['Pro Shop', 'Restaurant', 'Driving Range', 'Public Access'],
      phone: '(516) 249-0700',
      website: 'bethpage.com',
      image: '⚫',
      description: 'Challenging public course that hosts major championships.',
      availableToday: true,
      nextAvailableTime: '1:15 PM'
    },
    {
      id: '5',
      name: 'TPC Sawgrass',
      address: '110 Championship Way',
      city: 'Ponte Vedra Beach',
      state: 'FL',
      rating: 4.6,
      reviews: 1456,
      priceRange: '$250-$450',
      distance: 15.8,
      holes: 18,
      difficulty: 'Advanced',
      amenities: ['Pro Shop', 'Restaurant', 'Island Green', 'Training Facility'],
      phone: '(904) 273-3235',
      website: 'tpc.com',
      image: '🏝️',
      description: 'Famous for the iconic 17th hole island green.',
      availableToday: true,
      nextAvailableTime: '3:45 PM'
    },
    {
      id: '6',
      name: 'Harbour Town Golf Links',
      address: '11 Lighthouse Lane',
      city: 'Hilton Head',
      state: 'SC',
      rating: 4.4,
      reviews: 987,
      priceRange: '$150-$300',
      distance: 18.5,
      holes: 18,
      difficulty: 'Intermediate',
      amenities: ['Pro Shop', 'Restaurant', 'Lighthouse', 'Harbor Views'],
      phone: '(843) 363-4485',
      website: 'harbourtown.com',
      image: '🗼',
      description: 'Iconic lighthouse hole and host to PGA Tour events.',
      availableToday: false,
      nextAvailableTime: 'Tomorrow 9:30 AM'
    }
  ];

  useEffect(() => {
    // Get user's real GPS location
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setLocation(userLocation);
        
        try {
          // Fetch real golf courses from Google Places API
          const response = await fetch(
            `/api/courses?latitude=${userLocation.lat}&longitude=${userLocation.lng}&radius=25`
          );
          
          if (response.ok) {
            const realCourses = await response.json();
            setCourses(realCourses);
          } else {
            // Fallback to mock data if API fails
            setCourses(mockCourses);
          }
        } catch (error) {
          console.error('Error fetching real courses:', error);
          setCourses(mockCourses);
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        console.error('Location error:', error);
        // Fallback to mock courses if location fails
        setCourses(mockCourses);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const filteredCourses = courses.filter(course =>
    course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.state.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedCourses = [...filteredCourses].sort((a, b) => {
    switch (selectedFilter) {
      case 'distance':
        return a.distance - b.distance;
      case 'rating':
        return b.rating - a.rating;
      case 'price':
        return a.priceRange.localeCompare(b.priceRange);
      case 'availability':
        return a.availableToday === b.availableToday ? 0 : a.availableToday ? -1 : 1;
      default:
        return 0;
    }
  });

  const handleBookTeeTime = (courseId: string) => {
    navigate(`/tee-times?course=${courseId}`);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'bg-green-100 text-green-800';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'Advanced': return 'bg-orange-100 text-orange-800';
      case 'Championship': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/tee-times')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">Find Golf Courses</h1>
          </div>
        </div>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Finding nearby courses...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/tee-times')}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <ArrowLeft className="h-6 w-6 text-gray-700" />
          </button>
          <h1 className="text-xl font-bold text-gradient">Find Golf Courses</h1>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-4 py-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses by name or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            data-testid="input-search"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 pb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">Sort by:</span>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-1 text-blue-600 text-sm"
          >
            <Filter className="h-4 w-4" />
            <span>Filters</span>
          </button>
        </div>
        
        <div className="flex space-x-2 overflow-x-auto">
          {[
            { key: 'distance', label: 'Distance' },
            { key: 'rating', label: 'Rating' },
            { key: 'price', label: 'Price' },
            { key: 'availability', label: 'Available Today' }
          ].map(filter => (
            <button
              key={filter.key}
              onClick={() => setSelectedFilter(filter.key)}
              className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
                selectedFilter === filter.key
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              data-testid={`filter-${filter.key}`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="px-4 pb-4">
        <p className="text-sm text-gray-600">
          {sortedCourses.length} courses found
          {location && ` within 25 miles`}
        </p>
      </div>

      {/* Course List */}
      <div className="px-4 pb-24">
        <div className="space-y-4">
          {sortedCourses.map((course) => (
            <div key={course.id} className="feed-card p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-2xl">{course.image}</span>
                    <h3 className="font-bold text-gray-900">{course.name}</h3>
                  </div>
                  
                  <div className="flex items-center space-x-1 text-sm text-gray-600 mb-1">
                    <MapPin className="h-4 w-4" />
                    <span>{course.city}, {course.state}</span>
                    <span>•</span>
                    <span>{course.distance} mi</span>
                  </div>
                  
                  <div className="flex items-center space-x-1 mb-2">
                    <Star className="h-4 w-4 text-yellow-500 fill-current" />
                    <span className="text-sm font-medium">{course.rating}</span>
                    <span className="text-sm text-gray-500">({course.reviews})</span>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="flex items-center space-x-1 mb-1">
                    <DollarSign className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-600">{course.priceRange}</span>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${getDifficultyColor(course.difficulty)}`}>
                    {course.difficulty}
                  </span>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-3">{course.description}</p>

              {/* Amenities */}
              <div className="flex flex-wrap gap-1 mb-3">
                {course.amenities.slice(0, 3).map((amenity, index) => (
                  <span key={index} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                    {amenity}
                  </span>
                ))}
                {course.amenities.length > 3 && (
                  <span className="text-xs text-gray-500">+{course.amenities.length - 3} more</span>
                )}
              </div>

              {/* Availability & Actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {course.availableToday ? (
                    <div className="flex items-center space-x-1 text-green-600">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-medium">Next: {course.nextAvailableTime}</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1 text-orange-600">
                      <Calendar className="h-4 w-4" />
                      <span className="text-sm font-medium">{course.nextAvailableTime}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex space-x-2">
                  <button
                    onClick={() => window.open(`tel:${course.phone}`, '_blank')}
                    className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                    data-testid={`button-call-${course.id}`}
                  >
                    <Phone className="h-4 w-4 text-gray-600" />
                  </button>
                  
                  <button
                    onClick={() => handleBookTeeTime(course.id)}
                    disabled={!course.availableToday}
                    className={`px-4 py-2 rounded-lg font-medium text-sm ${
                      course.availableToday
                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700'
                        : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    }`}
                    data-testid={`button-book-${course.id}`}
                  >
                    {course.availableToday ? 'Book Now' : 'Book Tomorrow'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}