import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, UserPlus, Calendar, Clock, MapPin, Users, Send, MessageCircle, Phone, Mail } from 'lucide-react';
import { useLocation } from 'wouter';

interface Friend {
  id: string;
  name: string;
  username: string;
  avatar: string;
  handicap: number;
  isAvailable: boolean;
  lastPlayed: string;
  preferredTimes: string[];
  location: string;
  isOnline: boolean;
}

interface RoundInvite {
  course: string;
  date: string;
  time: string;
  players: number;
  message: string;
}

export default function InviteFriends() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [roundDetails, setRoundDetails] = useState<RoundInvite>({
    course: 'Pebble Beach Golf Links',
    date: new Date().toISOString().split('T')[0],
    time: '9:00 AM',
    players: 4,
    message: 'Hey! Want to play a round of golf? Let\'s hit the links!'
  });
  const [showInviteForm, setShowInviteForm] = useState(false);

  const [friends] = useState<Friend[]>([
    {
      id: '1',
      name: 'Mike Chen',
      username: '@mikegolf',
      avatar: '⛳',
      handicap: 8,
      isAvailable: true,
      lastPlayed: '2 days ago',
      preferredTimes: ['7:00 AM', '8:00 AM', '9:00 AM'],
      location: '2.3 mi away',
      isOnline: true
    },
    {
      id: '2', 
      name: 'Sarah Johnson',
      username: '@sarahgolfs',
      avatar: '🏌️‍♀️',
      handicap: 12,
      isAvailable: true,
      lastPlayed: '1 week ago',
      preferredTimes: ['10:00 AM', '11:00 AM', '2:00 PM'],
      location: '4.1 mi away',
      isOnline: true
    },
    {
      id: '3',
      name: 'David Park',
      username: '@davep_golf',
      avatar: '🏆',
      handicap: 6,
      isAvailable: false,
      lastPlayed: '3 days ago',
      preferredTimes: ['6:00 AM', '7:00 AM'],
      location: '1.8 mi away',
      isOnline: false
    },
    {
      id: '4',
      name: 'Emily Rodriguez',
      username: '@emilyr_golf',
      avatar: '🌟',
      handicap: 15,
      isAvailable: true,
      lastPlayed: '5 days ago',
      preferredTimes: ['9:00 AM', '10:00 AM', '3:00 PM'],
      location: '3.7 mi away',
      isOnline: true
    },
    {
      id: '5',
      name: 'James Wilson',
      username: '@jwilson_golf',
      avatar: '⚡',
      handicap: 10,
      isAvailable: true,
      lastPlayed: '1 day ago',
      preferredTimes: ['8:00 AM', '1:00 PM', '4:00 PM'],
      location: '5.2 mi away',
      isOnline: false
    },
    {
      id: '6',
      name: 'Lisa Thompson',
      username: '@lisagolfer',
      avatar: '🎯',
      handicap: 14,
      isAvailable: false,
      lastPlayed: '1 week ago',
      preferredTimes: ['11:00 AM', '2:00 PM'],
      location: '6.8 mi away',
      isOnline: false
    }
  ]);

  const filteredFriends = friends.filter(friend =>
    friend.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    friend.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const availableFriends = filteredFriends.filter(friend => friend.isAvailable);
  const busyFriends = filteredFriends.filter(friend => !friend.isAvailable);

  const toggleFriendSelection = (friendId: string) => {
    setSelectedFriends(prev => 
      prev.includes(friendId) 
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
  };

  const sendInvites = () => {
    if (selectedFriends.length === 0) {
      alert('Please select at least one friend to invite');
      return;
    }

    // Simulate sending invites
    const selectedFriendNames = friends
      .filter(friend => selectedFriends.includes(friend.id))
      .map(friend => friend.name)
      .join(', ');

    alert(`Invites sent to: ${selectedFriendNames}\n\nRound Details:\n${roundDetails.course}\n${roundDetails.date} at ${roundDetails.time}\n${roundDetails.players} players\n\nMessage: "${roundDetails.message}"`);
    
    // Reset form
    setSelectedFriends([]);
    setShowInviteForm(false);
  };

  const renderFriendCard = (friend: Friend) => (
    <div key={friend.id} className="feed-card p-4 mb-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 flex-1">
          <div className="relative">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl">
              {friend.avatar}
            </div>
            {friend.isOnline && (
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
            )}
          </div>
          
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-gray-900">{friend.name}</h3>
              <span className="text-sm text-gray-500">{friend.username}</span>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <span>Handicap: {friend.handicap}</span>
              <span>•</span>
              <span>{friend.lastPlayed}</span>
            </div>
            <div className="flex items-center space-x-1 text-xs text-gray-500 mt-1">
              <MapPin className="h-3 w-3" />
              <span>{friend.location}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {friend.isAvailable && (
            <button
              onClick={() => toggleFriendSelection(friend.id)}
              className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                selectedFriends.includes(friend.id)
                  ? 'bg-blue-500 border-blue-500 text-white'
                  : 'border-gray-300 hover:border-blue-500'
              }`}
              data-testid={`button-select-${friend.id}`}
            >
              {selectedFriends.includes(friend.id) && (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          )}
          
          <div className="flex flex-col space-y-1">
            <button 
              className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
              data-testid={`button-message-${friend.id}`}
            >
              <MessageCircle className="h-4 w-4" />
            </button>
            <button 
              className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200"
              data-testid={`button-call-${friend.id}`}
            >
              <Phone className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {friend.isAvailable && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Preferred Times:</span>
            <div className="flex space-x-1">
              {friend.preferredTimes.map((time, index) => (
                <span key={index} className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                  {time}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {!friend.isAvailable && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center space-x-2 text-sm text-orange-600">
            <Clock className="h-4 w-4" />
            <span>Currently busy - try again later</span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/tee-times')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">Invite Friends</h1>
          </div>
          {selectedFriends.length > 0 && (
            <button
              onClick={() => setShowInviteForm(true)}
              className="px-3 py-1 bg-blue-500 text-white rounded-full text-sm font-medium flex items-center space-x-1"
              data-testid="button-send-invites"
            >
              <Send className="h-4 w-4" />
              <span>{selectedFriends.length}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-4 py-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search friends..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            data-testid="input-search-friends"
          />
        </div>
      </div>

      {/* Friends Lists */}
      <div className="px-4 pb-24">
        {/* Available Friends */}
        {availableFriends.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900">Available Now</h2>
              <span className="text-sm text-green-600 font-medium">{availableFriends.length} online</span>
            </div>
            {availableFriends.map(renderFriendCard)}
          </div>
        )}

        {/* Busy Friends */}
        {busyFriends.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900">Currently Busy</h2>
              <span className="text-sm text-orange-600 font-medium">{busyFriends.length} offline</span>
            </div>
            {busyFriends.map(renderFriendCard)}
          </div>
        )}

        {filteredFriends.length === 0 && (
          <div className="text-center py-12">
            <UserPlus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No friends found</h3>
            <p className="text-gray-500">Try adjusting your search or add more friends</p>
          </div>
        )}
      </div>

      {/* Invite Form Modal */}
      {showInviteForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end">
          <div className="bg-white w-full max-w-md mx-auto rounded-t-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Send Golf Invite</h3>
              <button
                onClick={() => setShowInviteForm(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* Course */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Course</label>
                <input
                  type="text"
                  value={roundDetails.course}
                  onChange={(e) => setRoundDetails(prev => ({ ...prev, course: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  data-testid="input-course"
                />
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    value={roundDetails.date}
                    onChange={(e) => setRoundDetails(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    data-testid="input-date"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Time</label>
                  <select
                    value={roundDetails.time}
                    onChange={(e) => setRoundDetails(prev => ({ ...prev, time: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    data-testid="select-time"
                  >
                    {['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM'].map(time => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                <textarea
                  value={roundDetails.message}
                  onChange={(e) => setRoundDetails(prev => ({ ...prev, message: e.target.value }))}
                  rows={3}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Add a personal message..."
                  data-testid="textarea-message"
                />
              </div>

              {/* Selected Friends */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Inviting ({selectedFriends.length})
                </label>
                <div className="flex flex-wrap gap-2">
                  {friends
                    .filter(friend => selectedFriends.includes(friend.id))
                    .map(friend => (
                      <div key={friend.id} className="flex items-center space-x-1 bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        <span className="text-sm">{friend.avatar} {friend.name}</span>
                        <button
                          onClick={() => toggleFriendSelection(friend.id)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setShowInviteForm(false)}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={sendInvites}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium hover:from-blue-600 hover:to-purple-700"
                  data-testid="button-confirm-send"
                >
                  Send Invites
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}