import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";

interface GolfCourse {
  id: string;
  name: string;
  location: string;
  city?: string;
  state?: string;
  zipCode?: string;
  latitude?: number;
  longitude?: number;
  imageUrl?: string;
  rating: number;
  price: number;
  holes?: number;
  difficulty?: string;
  phoneNumber?: string;
  website?: string;
  amenities?: string[];
  courseType?: string;
  driveTimeMinutes?: number;
  isOpen?: boolean;
  distance?: number; // calculated distance from user
}

interface UserLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

interface FilterOptions {
  maxDistance: number;
  maxPrice: number;
  minRating: number;
  states: string[];
  amenities: string[];
  courseTypes: string[];
  difficulties: string[];
}

interface TeeTimeBooking {
  id: string;
  bookingDate: string;
  timeSlot: string;
  playerCount: number;
  totalPrice: number;
  course?: GolfCourse;
}

const availableTimes = [
  "7:30 AM", "9:15 AM", "11:00 AM", "1:45 PM", "3:30 PM", "5:15 PM"
];

// Distance calculation utility
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

const amenityOptions = [
  { value: 'pro_shop', label: 'Pro Shop' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'cart_rental', label: 'Cart Rental' },
  { value: 'club_rental', label: 'Club Rental' },
  { value: 'practice_range', label: 'Practice Range' },
  { value: 'putting_green', label: 'Putting Green' },
  { value: 'locker_room', label: 'Locker Room' }
];

const difficultyOptions = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
  { value: 'championship', label: 'Championship' }
];

const courseTypeOptions = [
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
  { value: 'semi_private', label: 'Semi-Private' }
];

export default function TeeTimeBooking() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState("11:00 AM");
  const [selectedCourse, setSelectedCourse] = useState<GolfCourse | null>(null);
  const [playerCount, setPlayerCount] = useState(4);
  
  // Location and filtering state
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('distance');
  const [filters, setFilters] = useState<FilterOptions>({
    maxDistance: 50,
    maxPrice: 200,
    minRating: 0,
    states: [],
    amenities: [],
    courseTypes: [],
    difficulties: []
  });

  // Get user location on component mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationError('Unable to get your location. Distance sorting unavailable.');
        }
      );
    } else {
      setLocationError('Geolocation not supported. Distance sorting unavailable.');
    }
  }, []);

  const { data: rawCourses, isLoading: coursesLoading } = useQuery<GolfCourse[]>({
    queryKey: ["/api/courses"],
    retry: false,
  });

  // Process courses with distance calculation and filtering
  const courses = rawCourses ? rawCourses
    .map(course => {
      // Calculate distance if user location and course coordinates are available
      let distance = undefined;
      if (userLocation && course.latitude && course.longitude) {
        distance = calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          Number(course.latitude),
          Number(course.longitude)
        );
      }
      return { ...course, distance };
    })
    .filter(course => {
      // Apply filters
      if (course.distance && course.distance > filters.maxDistance) return false;
      if (course.price && Number(course.price) > filters.maxPrice) return false;
      if (course.rating && Number(course.rating) < filters.minRating) return false;
      if (filters.states.length > 0 && course.state && !filters.states.includes(course.state)) return false;
      if (filters.courseTypes.length > 0 && course.courseType && !filters.courseTypes.includes(course.courseType)) return false;
      if (filters.difficulties.length > 0 && course.difficulty && !filters.difficulties.includes(course.difficulty)) return false;
      if (filters.amenities.length > 0 && course.amenities) {
        const hasRequiredAmenities = filters.amenities.every(amenity => 
          course.amenities?.includes(amenity)
        );
        if (!hasRequiredAmenities) return false;
      }
      return course.isOpen !== false; // Show only open courses
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'distance':
          if (!a.distance) return 1;
          if (!b.distance) return -1;
          return a.distance - b.distance;
        case 'price':
          return Number(a.price || 0) - Number(b.price || 0);
        case 'rating':
          return Number(b.rating || 0) - Number(a.rating || 0);
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    }) : [];

  const { data: bookings } = useQuery<TeeTimeBooking[]>({
    queryKey: ["/api/bookings"],
    retry: false,
  });

  const bookingMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/bookings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      toast({
        title: "Success",
        description: "Tee time booked successfully!",
      });
      setSelectedCourse(null);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to book tee time",
        variant: "destructive",
      });
    },
  });

  const handleConfirmBooking = () => {
    if (!selectedCourse) {
      toast({
        title: "Error",
        description: "Please select a golf course",
        variant: "destructive",
      });
      return;
    }

    bookingMutation.mutate({
      courseId: selectedCourse.id,
      bookingDate: new Date(`${selectedDate} ${selectedTime}`),
      timeSlot: selectedTime,
      playerCount,
      totalPrice: Number(selectedCourse.price || 0) * playerCount,
    });
  };

  const getUniqueStates = () => {
    if (!rawCourses) return [];
    const states = rawCourses.map(course => course.state).filter(Boolean) as string[];
    return Array.from(new Set(states));
  };

  if (coursesLoading) {
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20 p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">Book Tee Time</h2>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="p-4">
              <div className="flex">
                <div className="w-20 h-20 bg-muted rounded animate-pulse" />
                <div className="p-3 flex-1 space-y-2">
                  <div className="w-32 h-4 bg-muted rounded animate-pulse" />
                  <div className="w-24 h-3 bg-muted rounded animate-pulse" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="tee-time-booking">
      <div className="p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">Book Tee Time</h2>

        {/* Date Selection */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-foreground mb-2">Select Date</label>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full"
            data-testid="input-date"
          />
        </div>

        {/* Available Times */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-3">Available Times</label>
          <div className="grid grid-cols-3 gap-2">
            {availableTimes.map((time) => (
              <Button
                key={time}
                variant={selectedTime === time ? "default" : "outline"}
                className="text-sm font-medium"
                onClick={() => setSelectedTime(time)}
                data-testid={`button-time-${time.replace(/[: ]/g, '-').toLowerCase()}`}
              >
                {time}
              </Button>
            ))}
          </div>
        </div>

        {/* Player Count */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">Number of Players</label>
          <Input
            type="number"
            min="1"
            max="4"
            value={playerCount}
            onChange={(e) => setPlayerCount(parseInt(e.target.value) || 1)}
            className="w-full"
            data-testid="input-player-count"
          />
        </div>

        {/* Location Status */}
        {locationError && (
          <div className="mb-4 p-3 bg-yellow-100 dark:bg-yellow-900 border border-yellow-300 dark:border-yellow-700 rounded">
            <div className="flex items-center">
              <i className="fas fa-location-arrow text-yellow-500 mr-2"></i>
              <div className="text-sm text-yellow-700 dark:text-yellow-300">{locationError}</div>
            </div>
          </div>
        )}
        
        {userLocation && !locationError && (
          <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 border border-green-300 dark:border-green-700 rounded">
            <div className="flex items-center">
              <i className="fas fa-map-marker-alt text-green-500 mr-2"></i>
              <div className="text-sm text-green-700 dark:text-green-300">
                Location found! Showing courses near you.
              </div>
            </div>
          </div>
        )}

        {/* Filters and Sorting */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-foreground">Golf Courses</label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                data-testid="button-toggle-filters"
              >
                <i className="fas fa-filter mr-1"></i>
                Filters
              </Button>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="distance">Distance</SelectItem>
                  <SelectItem value="price">Price</SelectItem>
                  <SelectItem value="rating">Rating</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <Card className="p-4 mb-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Distance Filter */}
                {userLocation && (
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Max Distance: {filters.maxDistance} miles
                    </label>
                    <Slider
                      value={[filters.maxDistance]}
                      onValueChange={(value) => setFilters(prev => ({ ...prev, maxDistance: value[0] }))}
                      max={100}
                      min={5}
                      step={5}
                      className="w-full"
                    />
                  </div>
                )}
                
                {/* Price Filter */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Max Price: ${filters.maxPrice}
                  </label>
                  <Slider
                    value={[filters.maxPrice]}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, maxPrice: value[0] }))}
                    max={300}
                    min={20}
                    step={10}
                    className="w-full"
                  />
                </div>
                
                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Min Rating: {filters.minRating} stars
                  </label>
                  <Slider
                    value={[filters.minRating]}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, minRating: value[0] }))}
                    max={5}
                    min={0}
                    step={0.5}
                    className="w-full"
                  />
                </div>
                
                {/* State Filter */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">State</label>
                  <Select 
                    value={filters.states[0] || ""} 
                    onValueChange={(value) => setFilters(prev => ({ 
                      ...prev, 
                      states: value ? [value] : [] 
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Any state" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Any state</SelectItem>
                      {getUniqueStates().map(state => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {/* Course Type Filter */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Course Type</label>
                <div className="flex flex-wrap gap-2">
                  {courseTypeOptions.map(option => (
                    <Button
                      key={option.value}
                      variant={filters.courseTypes.includes(option.value) ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setFilters(prev => ({
                          ...prev,
                          courseTypes: prev.courseTypes.includes(option.value)
                            ? prev.courseTypes.filter(t => t !== option.value)
                            : [...prev.courseTypes, option.value]
                        }));
                      }}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
              
              {/* Amenities Filter */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Required Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {amenityOptions.map(option => (
                    <Button
                      key={option.value}
                      variant={filters.amenities.includes(option.value) ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setFilters(prev => ({
                          ...prev,
                          amenities: prev.amenities.includes(option.value)
                            ? prev.amenities.filter(a => a !== option.value)
                            : [...prev.amenities, option.value]
                        }));
                      }}
                    >
                      <i className={`fas ${option.value === 'pro_shop' ? 'fa-store' : 
                                          option.value === 'restaurant' ? 'fa-utensils' :
                                          option.value === 'cart_rental' ? 'fa-golf-cart' :
                                          option.value === 'club_rental' ? 'fa-golf-club' :
                                          option.value === 'practice_range' ? 'fa-target' :
                                          'fa-check'} mr-1`}></i>
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
              
              {/* Clear Filters */}
              <div className="pt-2 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilters({
                    maxDistance: 50,
                    maxPrice: 200,
                    minRating: 0,
                    states: [],
                    amenities: [],
                    courseTypes: [],
                    difficulties: []
                  })}
                >
                  Clear All Filters
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Course Selection */}
        <div className="mb-6">
          <div className="space-y-3">
            {!courses || courses.length === 0 ? (
              <div className="text-center p-6" data-testid="empty-state-courses">
                <i className="fas fa-golf-ball text-4xl text-muted-foreground mb-4"></i>
                <h3 className="text-lg font-semibold text-foreground mb-2">No courses available</h3>
                <p className="text-muted-foreground">Check back later for available courses.</p>
              </div>
            ) : (
              courses.map((course) => (
                <Card
                  key={course.id}
                  className={`cursor-pointer transition-colors ${
                    selectedCourse?.id === course.id ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setSelectedCourse(course)}
                  data-testid={`course-card-${course.id}`}
                >
                  <div className="flex">
                    <img
                      src={course.imageUrl || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=150"}
                      alt={course.name}
                      className="w-24 h-24 object-cover rounded-l-lg"
                      data-testid={`course-image-${course.id}`}
                    />
                    <div className="p-3 flex-1">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-foreground" data-testid={`course-name-${course.id}`}>
                            {course.name}
                          </div>
                          <div className="text-sm text-muted-foreground mb-1" data-testid={`course-location-${course.id}`}>
                            {course.city && course.state ? `${course.city}, ${course.state}` : course.location}
                          </div>
                          
                          {/* Distance and Drive Time */}
                          {course.distance && (
                            <div className="flex items-center text-xs text-blue-600 mb-1">
                              <i className="fas fa-route mr-1"></i>
                              <span>{course.distance.toFixed(1)} miles</span>
                              {course.driveTimeMinutes && (
                                <span className="ml-2">• {course.driveTimeMinutes} min drive</span>
                              )}
                            </div>
                          )}
                          
                          {/* Course Info */}
                          <div className="flex items-center gap-3 text-xs">
                            <div className="flex items-center text-accent">
                              <i className="fas fa-star mr-1"></i>
                              <span data-testid={`course-rating-${course.id}`}>
                                {Number(course.rating || 0).toFixed(1)}
                              </span>
                            </div>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-muted-foreground">
                              {course.holes || 18} holes
                            </span>
                            {course.difficulty && (
                              <>
                                <span className="text-muted-foreground">•</span>
                                <span className="text-muted-foreground capitalize">
                                  {course.difficulty}
                                </span>
                              </>
                            )}
                          </div>
                          
                          {/* Amenities */}
                          {course.amenities && course.amenities.length > 0 && (
                            <div className="flex items-center gap-1 mt-1">
                              {course.amenities.slice(0, 4).map(amenity => (
                                <i
                                  key={amenity}
                                  className={`fas text-xs text-muted-foreground ${
                                    amenity === 'pro_shop' ? 'fa-store' :
                                    amenity === 'restaurant' ? 'fa-utensils' :
                                    amenity === 'cart_rental' ? 'fa-golf-cart' :
                                    amenity === 'club_rental' ? 'fa-golf-club' :
                                    amenity === 'practice_range' ? 'fa-target' :
                                    'fa-check'
                                  }`}
                                  title={amenity.replace('_', ' ')}
                                ></i>
                              ))}
                              {course.amenities.length > 4 && (
                                <span className="text-xs text-muted-foreground">+{course.amenities.length - 4}</span>
                              )}
                            </div>
                          )}
                        </div>
                        
                        {/* Price */}
                        <div className="text-right">
                          <div className="text-lg font-semibold text-accent" data-testid={`course-price-${course.id}`}>
                            ${Number(course.price || 0)}
                          </div>
                          <div className="text-xs text-muted-foreground">per player</div>
                          {course.courseType && (
                            <div className="text-xs text-muted-foreground capitalize mt-1">
                              {course.courseType.replace('_', ' ')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Booking Summary */}
        {selectedCourse && (
          <Card className="p-4 mb-4 bg-muted" data-testid="booking-summary">
            <h3 className="font-medium text-foreground mb-3">Booking Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Course:</span>
                <span className="text-foreground" data-testid="summary-course">
                  {selectedCourse.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date:</span>
                <span className="text-foreground" data-testid="summary-date">
                  {new Date(selectedDate).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Time:</span>
                <span className="text-foreground" data-testid="summary-time">
                  {selectedTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Players:</span>
                <span className="text-foreground" data-testid="summary-players">
                  {playerCount}
                </span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="text-foreground">Total:</span>
                <span className="text-accent" data-testid="summary-total">
                  ${selectedCourse.price * playerCount}
                </span>
              </div>
            </div>
          </Card>
        )}

        <Button
          onClick={handleConfirmBooking}
          disabled={!selectedCourse || bookingMutation.isPending}
          className="w-full"
          data-testid="button-confirm-booking"
        >
          {bookingMutation.isPending ? "Booking..." : "Confirm Booking"}
        </Button>

        {/* Recent Bookings */}
        {bookings && bookings.length > 0 && (
          <div className="mt-8">
            <h3 className="font-semibold text-foreground mb-3">Recent Bookings</h3>
            <div className="space-y-3">
              {bookings.slice(0, 3).map((booking) => (
                <Card key={booking.id} className="p-3" data-testid={`booking-${booking.id}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-foreground">
                        {booking.course?.name || "Golf Course"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(booking.bookingDate).toLocaleDateString()} at {booking.timeSlot}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-accent">
                        ${booking.totalPrice}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {booking.playerCount} players
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
