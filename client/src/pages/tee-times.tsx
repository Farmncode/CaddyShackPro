import React, { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, Clock, MapPin, Star, Users, DollarSign, Search, Filter, Plus, UserPlus } from 'lucide-react';
import { useLocation } from 'wouter';

export default function TeeTimes() {
  const [, navigate] = useLocation();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState('');
  const [players, setPlayers] = useState(1);
  const [invitedFriends, setInvitedFriends] = useState<string[]>([]);

  const [availableTimes] = useState([
    { time: '7:00 AM', course: 'Pebble Beach Golf Links', price: 595, rating: 4.9, holes: 18, available: true },
    { time: '7:30 AM', course: 'TPC Sawgrass', price: 185, rating: 4.8, holes: 18, available: true },
    { time: '8:00 AM', course: 'Augusta National Golf Club', price: 'Private', rating: 5.0, holes: 18, available: false },
    { time: '8:30 AM', course: 'St. Andrews Old Course', price: 275, rating: 4.9, holes: 18, available: true },
    { time: '9:00 AM', course: 'Torrey Pines Golf Course', price: 245, rating: 4.7, holes: 18, available: true },
    { time: '9:30 AM', course: 'Bethpage Black', price: 125, rating: 4.6, holes: 18, available: true },
    { time: '10:00 AM', course: 'Whistling Straits', price: 395, rating: 4.8, holes: 18, available: true },
    { time: '10:30 AM', course: 'Kiawah Island Ocean Course', price: 325, rating: 4.7, holes: 18, available: true }
  ]);

  const handleBooking = (course: string, time: string, price: number | string) => {
    alert(`Booking ${course} at ${time} for ${players} player(s) - $${price === 'Private' ? 'Contact for pricing' : price}`);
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
          {availableTimes.map((teeTime, index) => (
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
    </div>
  );
}