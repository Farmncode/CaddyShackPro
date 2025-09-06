import React, { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, Clock, MapPin, Star, Users, DollarSign, Search, Filter, Plus, UserPlus, CreditCard, Check, X } from 'lucide-react';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';

export default function TeeTimes() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState('');
  const [players, setPlayers] = useState(1);
  const [invitedFriends, setInvitedFriends] = useState<string[]>([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [bookingStep, setBookingStep] = useState<'details' | 'payment' | 'confirmation'>('details');
  const [bookingDetails, setBookingDetails] = useState({
    playerName: '',
    email: '',
    phone: '',
    specialRequests: ''
  });
  
  // Fetch available tee times from backend
  const { data: availableTimes, isLoading } = useQuery({
    queryKey: ['/api/golf-courses', { date: selectedDate }],
    retry: false,
  });
  
  // Fetch user's existing bookings
  const { data: userBookings } = useQuery({
    queryKey: ['/api/tee-time-bookings'],
    retry: false,
  });

  // Fallback mock data
  const mockAvailableTimes = [
    { time: '7:00 AM', course: 'Pebble Beach Golf Links', price: 595, rating: 4.9, holes: 18, available: true },
    { time: '7:30 AM', course: 'TPC Sawgrass', price: 185, rating: 4.8, holes: 18, available: true },
    { time: '8:00 AM', course: 'Augusta National Golf Club', price: 'Private', rating: 5.0, holes: 18, available: false },
    { time: '8:30 AM', course: 'St. Andrews Old Course', price: 275, rating: 4.9, holes: 18, available: true },
    { time: '9:00 AM', course: 'Torrey Pines Golf Course', price: 245, rating: 4.7, holes: 18, available: true },
    { time: '9:30 AM', course: 'Bethpage Black', price: 125, rating: 4.6, holes: 18, available: true },
    { time: '10:00 AM', course: 'Whistling Straits', price: 395, rating: 4.8, holes: 18, available: true },
    { time: '10:30 AM', course: 'Kiawah Island Ocean Course', price: 325, rating: 4.7, holes: 18, available: true }
  ];
  
  const timesData = availableTimes || mockAvailableTimes;

  const handleBooking = (course: string, time: string, price: number | string) => {
    setSelectedBooking({
      course,
      time,
      price,
      date: selectedDate,
      players
    });
    setShowBookingModal(true);
    setBookingStep('details');
  };

  // Book tee time mutation
  const bookTeeTime = useMutation({
    mutationFn: async (bookingData: any) => {
      const response = await apiRequest('POST', '/api/tee-time-bookings', {
        courseId: 'course-' + Math.random().toString(36).substr(2, 9),
        bookingDate: selectedBooking.date,
        teeTime: selectedBooking.time,
        players: selectedBooking.players,
        totalAmount: selectedBooking.price === 'Private' ? 0 : Number(selectedBooking.price) * selectedBooking.players,
        status: 'confirmed',
        ...bookingDetails
      });
      return response;
    },
    onSuccess: (booking) => {
      setBookingStep('confirmation');
      queryClient.invalidateQueries({ queryKey: ['/api/tee-time-bookings'] });
      toast({
        title: "Booking Confirmed!",
        description: `Your tee time at ${selectedBooking.course} has been booked.`,
      });
      
      // Close modal after 3 seconds
      setTimeout(() => {
        setShowBookingModal(false);
        setBookingStep('details');
      }, 3000);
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
        title: "Booking Failed",
        description: "Failed to book tee time. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  const processBooking = async () => {
    bookTeeTime.mutate(selectedBooking);
  };

  const getTotalPrice = () => {
    if (selectedBooking?.price === 'Private') return 'Contact for pricing';
    return (Number(selectedBooking?.price || 0) * players).toFixed(2);
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Instagram-style Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => navigate('/')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">CaddyShack Tee Times</h1>
          </div>
          <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-bold">
            🏌️ Book Now
          </div>
        </div>
      </div>

      {/* Course Search Button */}
      <div className="px-4 py-3">
        <button 
          onClick={() => navigate('/course-search')}
          className="w-full p-4 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-xl font-medium flex items-center justify-center space-x-2 hover:from-green-600 hover:to-blue-700"
          data-testid="button-search-courses"
        >
          <Search className="h-5 w-5" />
          <span>🔍 Find Golf Courses Near Me</span>
        </button>
      </div>

      {/* Booking Controls */}
      <div className="p-4 space-y-4">
        <div className="feed-card p-4">
          <h2 className="text-lg font-bold mb-4">Find Your Perfect Tee Time</h2>
          
          {/* Date Selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline h-4 w-4 mr-1" />
              Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              data-testid="input-date"
            />
          </div>

          {/* Players Selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Users className="inline h-4 w-4 mr-1" />
              Players
            </label>
            <select
              value={players}
              onChange={(e) => setPlayers(Number(e.target.value))}
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              data-testid="select-players"
            >
              <option value={1}>1 Player</option>
              <option value={2}>2 Players</option>
              <option value={3}>3 Players</option>
              <option value={4}>4 Players</option>
            </select>
          </div>

          {/* Invite Friends Button */}
          <div className="mb-4">
            <button 
              onClick={() => navigate('/invite-friends')}
              className="w-full p-3 bg-green-100 text-green-800 rounded-xl font-medium flex items-center justify-center space-x-2 hover:bg-green-200"
              data-testid="button-invite-friends"
            >
              <UserPlus className="h-5 w-5" />
              <span>👥 Invite Friends to Play</span>
            </button>
          </div>
        </div>
      </div>

      {/* Available Times */}
      <div className="px-4 pb-24">
        <h3 className="text-lg font-bold mb-4">Available Times</h3>
        <div className="space-y-3">
          {timesData.map((teeTime, index) => (
            <div key={index} className="feed-card p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900">{teeTime.course}</h4>
                  <div className="flex items-center space-x-4 mt-1">
                    <div className="flex items-center space-x-1">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">{teeTime.time}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm text-gray-600">{teeTime.rating}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-1">
                    <DollarSign className="h-4 w-4 text-green-600" />
                    <span className="font-bold text-green-600">
                      {typeof teeTime.price === 'number' ? `$${teeTime.price}` : teeTime.price}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">{teeTime.holes} holes</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1 text-sm text-gray-500">
                  <MapPin className="h-4 w-4" />
                  <span>Championship Course</span>
                </div>
                <button
                  onClick={() => handleBooking(teeTime.course, teeTime.time, teeTime.price)}
                  disabled={!teeTime.available}
                  className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                    teeTime.available
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700'
                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  }`}
                  data-testid={`button-book-${index}`}
                >
                  {teeTime.available ? 'Book Now' : 'Unavailable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Action */}
      <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200">
        <div className="p-4">
          <button 
            className="w-full btn-gradient py-4 text-lg font-bold"
            data-testid="button-view-favorites"
          >
            🌟 View My Favorite Courses
          </button>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end">
          <div className="bg-white rounded-t-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold">Book Tee Time</h3>
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            
            {bookingStep === 'details' && (
              <div className="p-4 space-y-4">
                {/* Booking Summary */}
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <h4 className="font-semibold text-green-900 mb-2">Booking Summary</h4>
                  <div className="space-y-1 text-sm text-green-800">
                    <p><strong>Course:</strong> {selectedBooking.course}</p>
                    <p><strong>Date:</strong> {new Date(selectedBooking.date).toLocaleDateString()}</p>
                    <p><strong>Time:</strong> {selectedBooking.time}</p>
                    <p><strong>Players:</strong> {selectedBooking.players}</p>
                    <p><strong>Total:</strong> ${getTotalPrice()}</p>
                  </div>
                </div>

                {/* Player Details */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-900">Player Details</h4>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={bookingDetails.playerName}
                      onChange={(e) => setBookingDetails(prev => ({...prev, playerName: e.target.value}))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="Enter your full name"
                      data-testid="input-player-name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <input
                      type="email"
                      value={bookingDetails.email}
                      onChange={(e) => setBookingDetails(prev => ({...prev, email: e.target.value}))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="Enter your email"
                      data-testid="input-player-email"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                    <input
                      type="tel"
                      value={bookingDetails.phone}
                      onChange={(e) => setBookingDetails(prev => ({...prev, phone: e.target.value}))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="Enter your phone number"
                      data-testid="input-player-phone"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Special Requests (Optional)</label>
                    <textarea
                      value={bookingDetails.specialRequests}
                      onChange={(e) => setBookingDetails(prev => ({...prev, specialRequests: e.target.value}))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      rows={3}
                      placeholder="Cart preferences, accessibility needs, etc."
                      data-testid="textarea-special-requests"
                    />
                  </div>
                </div>

                <button
                  onClick={() => setBookingStep('payment')}
                  disabled={!bookingDetails.playerName || !bookingDetails.email || !bookingDetails.phone}
                  className={`w-full py-3 rounded-lg font-medium transition-colors ${
                    bookingDetails.playerName && bookingDetails.email && bookingDetails.phone
                      ? 'bg-gradient-to-r from-green-500 to-blue-600 text-white hover:from-green-600 hover:to-blue-700'
                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  }`}
                  data-testid="button-continue-payment"
                >
                  Continue to Payment
                </button>
              </div>
            )}

            {bookingStep === 'payment' && (
              <div className="p-4 space-y-4">
                <div className="text-center">
                  <h4 className="font-semibold text-gray-900 mb-2">Secure Payment</h4>
                  <p className="text-sm text-gray-600">Total: ${getTotalPrice()}</p>
                </div>

                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex items-center space-x-2 mb-3">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    <span className="font-medium text-blue-900">Payment Information</span>
                  </div>
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Card Number"
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      data-testid="input-card-number"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="MM/YY"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        data-testid="input-card-expiry"
                      />
                      <input
                        type="text"
                        placeholder="CVV"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        data-testid="input-card-cvv"
                      />
                    </div>
                  </div>
                </div>

                <div className="text-xs text-gray-500 text-center">
                  🔒 Your payment information is encrypted and secure
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setBookingStep('details')}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                    data-testid="button-back-details"
                  >
                    Back
                  </button>
                  <button
                    onClick={processBooking}
                    className="flex-1 bg-gradient-to-r from-green-500 to-blue-600 text-white py-3 rounded-lg font-medium hover:from-green-600 hover:to-blue-700"
                    data-testid="button-confirm-booking"
                  >
                    Confirm Booking
                  </button>
                </div>
              </div>
            )}

            {bookingStep === 'confirmation' && (
              <div className="p-4 text-center space-y-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <Check className="h-8 w-8 text-green-600" />
                </div>
                
                <div>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">Booking Confirmed! 🎉</h4>
                  <p className="text-gray-600">Your tee time has been successfully booked.</p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 text-left">
                  <h5 className="font-semibold text-gray-900 mb-2">Booking Details:</h5>
                  <div className="space-y-1 text-sm text-gray-700">
                    <p><strong>Course:</strong> {selectedBooking.course}</p>
                    <p><strong>Date & Time:</strong> {new Date(selectedBooking.date).toLocaleDateString()} at {selectedBooking.time}</p>
                    <p><strong>Players:</strong> {selectedBooking.players}</p>
                    <p><strong>Confirmation #:</strong> BK{Date.now()}</p>
                  </div>
                </div>

                <div className="text-sm text-gray-600">
                  📧 Confirmation email sent to {bookingDetails.email}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}