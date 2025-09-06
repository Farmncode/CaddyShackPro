import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, Star, DollarSign, Clock, MapPin, Users, MessageCircle, Phone, Filter, User } from 'lucide-react';
import { useLocation } from 'wouter';

interface CaddyProfile {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  totalReviews: number;
  hourlyRate: number;
  handicap: number;
  experience: 'Beginner' | 'Intermediate' | 'Expert' | 'Professional';
  specialties: string[];
  bio: string;
  location: string;
  distance: number;
  isAvailable: boolean;
  isOnline: boolean;
  nextAvailable?: string;
  profileImageUrl?: string;
  totalBookings: number;
}

export default function CaddyMarketplace() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('distance');
  const [caddies, setCaddies] = useState<CaddyProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);

  // Mock caddy data for demonstration
  const mockCaddies: CaddyProfile[] = [
    {
      id: '1',
      name: 'Mike Rodriguez',
      avatar: '🏌️‍♂️',
      rating: 4.9,
      totalReviews: 127,
      hourlyRate: 75,
      handicap: 2,
      experience: 'Professional',
      specialties: ['Course Management', 'Mental Game', 'Competition Prep'],
      bio: 'Former PGA Tour caddy with 15+ years experience. Helped 3 players reach top 50 world ranking.',
      location: 'Pebble Beach, CA',
      distance: 2.3,
      isAvailable: true,
      isOnline: true,
      totalBookings: 340
    },
    {
      id: '2',
      name: 'Sarah Chen',
      avatar: '🎯',
      rating: 4.8,
      totalReviews: 89,
      hourlyRate: 60,
      handicap: 5,
      experience: 'Expert',
      specialties: ['Short Game', 'Course Strategy', 'Beginner Friendly'],
      bio: 'LPGA certified instructor and experienced caddy. Great with new players and course management.',
      location: 'Augusta, GA',
      distance: 5.7,
      isAvailable: true,
      isOnline: true,
      totalBookings: 210
    },
    {
      id: '3',
      name: 'David Thompson',
      avatar: '⚡',
      rating: 4.7,
      totalReviews: 156,
      hourlyRate: 85,
      handicap: 1,
      experience: 'Professional',
      specialties: ['Tour Experience', 'Advanced Strategy', 'Equipment'],
      bio: 'Professional caddy for major championships. Expert in reading greens and wind conditions.',
      location: 'St. Andrews, Scotland',
      distance: 8.2,
      isAvailable: false,
      isOnline: false,
      nextAvailable: 'Tomorrow 8:00 AM',
      totalBookings: 420
    },
    {
      id: '4',
      name: 'Jessica Park',
      avatar: '🌟',
      rating: 4.6,
      totalReviews: 73,
      hourlyRate: 55,
      handicap: 8,
      experience: 'Intermediate',
      specialties: ['Local Knowledge', 'Encouragement', 'Rules Expert'],
      bio: 'Local course expert with great personality. Perfect for casual rounds and learning the game.',
      location: 'Torrey Pines, CA',
      distance: 12.1,
      isAvailable: true,
      isOnline: true,
      totalBookings: 150
    },
    {
      id: '5',
      name: 'Robert Johnson',
      avatar: '🏆',
      rating: 4.9,
      totalReviews: 203,
      hourlyRate: 95,
      handicap: 0,
      experience: 'Professional',
      specialties: ['Mental Coaching', 'Tournament Prep', 'Advanced Analytics'],
      bio: 'Sports psychologist and master caddy. Specializes in mental game and performance optimization.',
      location: 'Bethpage, NY',
      distance: 15.8,
      isAvailable: true,
      isOnline: false,
      totalBookings: 380
    }
  ];

  useEffect(() => {
    // Get user location and fetch real caddies
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setLocation(userLocation);

        try {
          const response = await fetch(
            `/api/caddies/marketplace?latitude=${userLocation.lat}&longitude=${userLocation.lng}&radius=25`
          );
          
          if (response.ok) {
            const realCaddies = await response.json();
            setCaddies(realCaddies);
          } else {
            setCaddies(mockCaddies);
          }
        } catch (error) {
          console.error('Error fetching caddies:', error);
          setCaddies(mockCaddies);
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        console.error('Location error:', error);
        setCaddies(mockCaddies);
        setLoading(false);
      }
    );
  }, []);

  const filteredCaddies = caddies.filter(caddy =>
    caddy.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    caddy.specialties.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
    caddy.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedCaddies = [...filteredCaddies].sort((a, b) => {
    switch (selectedFilter) {
      case 'distance':
        return a.distance - b.distance;
      case 'rating':
        return b.rating - a.rating;
      case 'price':
        return a.hourlyRate - b.hourlyRate;
      case 'availability':
        return a.isAvailable === b.isAvailable ? 0 : a.isAvailable ? -1 : 1;
      default:
        return 0;
    }
  });

  const getExperienceColor = (experience: string) => {
    switch (experience) {
      case 'Beginner': return 'bg-green-100 text-green-800';
      case 'Intermediate': return 'bg-blue-100 text-blue-800';
      case 'Expert': return 'bg-purple-100 text-purple-800';
      case 'Professional': return 'bg-gold-100 text-gold-800 bg-gradient-to-r from-yellow-100 to-orange-100';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleBookCaddy = async (caddyId: string) => {
    try {
      // Get selected caddy details
      const selectedCaddy = caddies.find(c => c.id === caddyId);
      if (!selectedCaddy) return;

      // Create booking with real API
      const response = await fetch('/api/caddy-bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          caddyId: caddyId,
          bookingDate: new Date().toISOString().split('T')[0], // Today
          startTime: '09:00',
          duration: 240, // 4 hours
          hourlyRate: selectedCaddy.hourlyRate,
          totalAmount: selectedCaddy.hourlyRate * 4,
          platformFee: selectedCaddy.hourlyRate * 4 * 0.15,
          caddyEarnings: selectedCaddy.hourlyRate * 4 * 0.85,
          notes: `Booking caddy ${selectedCaddy.name} through marketplace`
        })
      });

      if (response.ok) {
        const booking = await response.json();
        alert(`Successfully booked ${selectedCaddy.name}! Booking ID: ${booking.id}`);
        
        // Refresh page to update availability  
        window.location.reload();
      } else if (response.status === 401) {
        alert('Please log in to book a caddy');
        window.location.href = '/api/login';
      } else {
        const error = await response.json();
        alert(`Booking failed: ${error.message}`);
      }
    } catch (error) {
      console.error('Error booking caddy:', error);
      alert('Failed to book caddy. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/settings')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">Find Your Caddy</h1>
          </div>
        </div>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Finding caddies near you...</p>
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
            onClick={() => navigate('/settings')}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <ArrowLeft className="h-6 w-6 text-gray-700" />
          </button>
          <h1 className="text-xl font-bold text-gradient">CaddyShack Marketplace</h1>
        </div>
      </div>

      {/* Search */}
      <div className="px-4 py-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, specialty, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            data-testid="input-search-caddies"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 pb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">Sort by:</span>
          <span className="text-sm text-gray-500">{sortedCaddies.length} caddies available</span>
        </div>
        
        <div className="flex space-x-2 overflow-x-auto">
          {[
            { key: 'distance', label: 'Distance' },
            { key: 'rating', label: 'Rating' },
            { key: 'price', label: 'Price' },
            { key: 'availability', label: 'Available Now' }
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

      {/* Caddies List */}
      <div className="px-4 pb-24">
        <div className="space-y-4">
          {sortedCaddies.map((caddy) => (
            <div key={caddy.id} className="feed-card p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center space-x-3 flex-1">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-2xl">
                      {caddy.avatar}
                    </div>
                    {caddy.isOnline && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="font-bold text-gray-900">{caddy.name}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${getExperienceColor(caddy.experience)}`}>
                        {caddy.experience}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-600 mb-1">
                      <div className="flex items-center space-x-1">
                        <Star className="h-4 w-4 text-yellow-500 fill-current" />
                        <span>{caddy.rating}</span>
                        <span>({caddy.totalReviews})</span>
                      </div>
                      <span>HC: {caddy.handicap}</span>
                    </div>
                    
                    <div className="flex items-center space-x-1 text-xs text-gray-500">
                      <MapPin className="h-3 w-3" />
                      <span>{caddy.location} • {caddy.distance} mi</span>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="flex items-center space-x-1 mb-1">
                    <DollarSign className="h-4 w-4 text-green-600" />
                    <span className="text-lg font-bold text-green-600">${caddy.hourlyRate}</span>
                    <span className="text-sm text-gray-500">/hr</span>
                  </div>
                  <span className="text-xs text-gray-500">{caddy.totalBookings} bookings</span>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-3">{caddy.bio}</p>

              {/* Specialties */}
              <div className="flex flex-wrap gap-1 mb-3">
                {caddy.specialties.map((specialty, index) => (
                  <span key={index} className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                    {specialty}
                  </span>
                ))}
              </div>

              {/* Availability & Actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {caddy.isAvailable ? (
                    <div className="flex items-center space-x-1 text-green-600">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-medium">Available now</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1 text-orange-600">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-medium">{caddy.nextAvailable}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex space-x-2">
                  <button
                    className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                    data-testid={`button-message-${caddy.id}`}
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                  
                  <button
                    onClick={() => handleBookCaddy(caddy.id)}
                    disabled={!caddy.isAvailable}
                    className={`px-4 py-2 rounded-lg font-medium text-sm ${
                      caddy.isAvailable
                        ? 'bg-gradient-to-r from-green-500 to-blue-600 text-white hover:from-green-600 hover:to-blue-700'
                        : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    }`}
                    data-testid={`button-book-${caddy.id}`}
                  >
                    {caddy.isAvailable ? 'Book Now' : 'Book Later'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Become a Caddy CTA */}
        <div className="mt-8 p-6 bg-gradient-to-r from-green-500 to-blue-600 rounded-xl text-white text-center">
          <h3 className="text-xl font-bold mb-2">💰 Earn Money as a Caddy</h3>
          <p className="mb-4 opacity-90">Join the marketplace and earn $50-100+ per hour helping golfers improve their game!</p>
          <button 
            onClick={() => navigate('/become-caddy')}
            className="bg-white text-blue-600 px-6 py-3 rounded-lg font-bold hover:bg-gray-100"
            data-testid="button-become-caddy"
          >
            🎯 Start Earning Today
          </button>
        </div>
      </div>
    </div>
  );
}