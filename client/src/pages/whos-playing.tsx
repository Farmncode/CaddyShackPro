import React, { useState } from 'react';
import { ArrowLeft, Users, MapPin, Clock, Calendar, Plus, Star, MessageCircle, Golf, Filter, Search } from 'lucide-react';
import { useLocation } from 'wouter';

interface GolfPartnerPost {
  id: string;
  user: {
    name: string;
    avatar: string;
    handicap: number;
    verified: boolean;
    rating: number;
  };
  course: {
    name: string;
    location: string;
    distance: number;
  };
  date: string;
  time: string;
  spots: number;
  totalSpots: number;
  skill: 'Any' | 'Beginner' | 'Intermediate' | 'Advanced';
  type: 'Casual' | 'Competitive' | 'Practice' | 'Tournament';
  message: string;
  price?: number; // per person
  cart?: boolean;
  postedAt: string;
}

const mockPartnerPosts: GolfPartnerPost[] = [
  {
    id: '1',
    user: {
      name: 'Sarah Johnson',
      avatar: '/api/placeholder/100/100',
      handicap: 12,
      verified: true,
      rating: 4.8
    },
    course: {
      name: 'Pebble Beach Golf Links',
      location: 'Pebble Beach, CA',
      distance: 2.3
    },
    date: '2025-01-06',
    time: '8:00 AM',
    spots: 2,
    totalSpots: 4,
    skill: 'Intermediate',
    type: 'Casual',
    message: 'Looking for a fun, relaxed round! Great course for improving your game. Coffee after? ☕',
    price: 150,
    cart: true,
    postedAt: '2 hours ago'
  },
  {
    id: '2',
    user: {
      name: 'Mike Chen',
      avatar: '/api/placeholder/100/100',
      handicap: 8,
      verified: true,
      rating: 4.9
    },
    course: {
      name: 'Augusta National Golf Club',
      location: 'Augusta, GA',
      distance: 12.7
    },
    date: '2025-01-07',
    time: '6:30 AM',
    spots: 1,
    totalSpots: 4,
    skill: 'Advanced',
    type: 'Competitive',
    message: 'Early morning round at Augusta! Looking for serious players. Let\'s make it a memorable game! 🏌️‍♂️',
    price: 350,
    cart: false,
    postedAt: '4 hours ago'
  },
  {
    id: '3',
    user: {
      name: 'Emma Rodriguez',
      avatar: '/api/placeholder/100/100',
      handicap: 18,
      verified: false,
      rating: 4.6
    },
    course: {
      name: 'Torrey Pines Golf Course',
      location: 'La Jolla, CA',
      distance: 5.1
    },
    date: '2025-01-06',
    time: '2:00 PM',
    spots: 3,
    totalSpots: 4,
    skill: 'Beginner',
    type: 'Practice',
    message: 'New to golf and looking for patient partners to learn with! Tips and encouragement welcome 😊',
    price: 75,
    cart: true,
    postedAt: '1 day ago'
  }
];

export default function WhosPlaying() {
  const [, navigate] = useLocation();
  const [posts, setPosts] = useState<GolfPartnerPost[]>(mockPartnerPosts);
  const [filter, setFilter] = useState<'All' | 'Today' | 'Tomorrow' | 'This Week'>('All');
  const [skillFilter, setSkillFilter] = useState<'Any' | 'Beginner' | 'Intermediate' | 'Advanced'>('Any');
  const [showCreatePost, setShowCreatePost] = useState(false);

  const joinGroup = (postId: string) => {
    setPosts(prev => 
      prev.map(post => 
        post.id === postId 
          ? { ...post, spots: Math.max(0, post.spots - 1) }
          : post
      )
    );
    alert('🎉 Successfully joined the group! Check your messages for details.');
  };

  const getSkillColor = (skill: string) => {
    switch (skill) {
      case 'Beginner': return 'bg-green-100 text-green-800 border-green-300';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Advanced': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTypeEmoji = (type: string) => {
    switch (type) {
      case 'Casual': return '☕';
      case 'Competitive': return '🏆';
      case 'Practice': return '🎯';
      case 'Tournament': return '👑';
      default: return '⛳';
    }
  };

  const filteredPosts = posts.filter(post => {
    if (skillFilter !== 'Any' && post.skill !== skillFilter) return false;
    
    const postDate = new Date(post.date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    switch (filter) {
      case 'Today':
        return postDate.toDateString() === today.toDateString();
      case 'Tomorrow':
        return postDate.toDateString() === tomorrow.toDateString();
      case 'This Week':
        const weekFromNow = new Date(today);
        weekFromNow.setDate(weekFromNow.getDate() + 7);
        return postDate >= today && postDate <= weekFromNow;
      default:
        return true;
    }
  });

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/golf-feed')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">Who's Playing? ⛳</h1>
          </div>
          <button
            onClick={() => setShowCreatePost(true)}
            className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:from-green-600 hover:to-blue-700"
            data-testid="button-create-post"
          >
            <Plus className="h-4 w-4" />
            <span>Find Players</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex space-x-2 mb-3">
          {(['All', 'Today', 'Tomorrow', 'This Week'] as const).map((filterOption) => (
            <button
              key={filterOption}
              onClick={() => setFilter(filterOption)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === filterOption
                  ? 'bg-green-100 text-green-800 border border-green-300'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              data-testid={`filter-${filterOption.toLowerCase().replace(' ', '-')}`}
            >
              {filterOption}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-gray-500" />
          <span className="text-sm text-gray-600">Skill Level:</span>
          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value as any)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1 bg-white focus:ring-2 focus:ring-green-500"
            data-testid="select-skill-filter"
          >
            <option value="Any">Any Level</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      {/* Posts */}
      <div className="px-4 py-4 space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="text-center py-12">
            <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Players Found</h3>
            <p className="text-gray-600 mb-4">Try adjusting your filters or be the first to post!</p>
            <button
              onClick={() => setShowCreatePost(true)}
              className="bg-gradient-to-r from-green-500 to-blue-600 text-white px-6 py-2 rounded-full font-medium hover:from-green-600 hover:to-blue-700"
            >
              Create Post
            </button>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <div key={post.id} className="feed-card p-4">
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                      {post.user.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    {post.user.verified && (
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-semibold text-gray-900">{post.user.name}</h3>
                      <div className="flex items-center space-x-1">
                        <Star className="h-4 w-4 text-yellow-400 fill-current" />
                        <span className="text-sm text-gray-600">{post.user.rating}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">Handicap: {post.user.handicap}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getSkillColor(post.skill)}`}>
                    {post.skill}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{post.postedAt}</p>
                </div>
              </div>

              {/* Course Info */}
              <div className="bg-gray-50 rounded-lg p-3 mb-3">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-900">{post.course.name}</h4>
                  <span className="text-sm text-gray-600">{getTypeEmoji(post.type)} {post.type}</span>
                </div>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <MapPin className="h-4 w-4" />
                    <span>{post.course.distance} miles</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>{new Date(post.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4" />
                    <span>{post.time}</span>
                  </div>
                </div>
              </div>

              {/* Message */}
              <p className="text-gray-900 mb-3">{post.message}</p>

              {/* Details */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center space-x-1">
                    <Users className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">{post.spots}/{post.totalSpots} spots</span>
                  </div>
                  {post.price && (
                    <div className="font-semibold text-green-600">
                      ${post.price}/person
                    </div>
                  )}
                  {post.cart && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                      Cart Included
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2">
                <button
                  onClick={() => joinGroup(post.id)}
                  disabled={post.spots === 0}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                    post.spots === 0
                      ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-green-500 to-blue-600 text-white hover:from-green-600 hover:to-blue-700'
                  }`}
                  data-testid={`button-join-${post.id}`}
                >
                  {post.spots === 0 ? 'Full' : `Join Group (${post.spots} left)`}
                </button>
                <button
                  onClick={() => alert('💬 Opening chat with ' + post.user.name)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  data-testid={`button-message-${post.id}`}
                >
                  <MessageCircle className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Post Modal */}
      {showCreatePost && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end">
          <div className="bg-white rounded-t-3xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold">Find Playing Partners</h3>
                <button
                  onClick={() => setShowCreatePost(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Course</label>
                <input
                  type="text"
                  placeholder="Search for a golf course..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  data-testid="input-course"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    data-testid="input-date"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Time</label>
                  <input
                    type="time"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    data-testid="input-time"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Looking for</label>
                <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" data-testid="select-spots">
                  <option>1 player</option>
                  <option>2 players</option>
                  <option>3 players</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Skill Level</label>
                <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500" data-testid="select-skill">
                  <option>Any Level</option>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                <textarea
                  placeholder="Tell others what kind of round you're looking for..."
                  rows={3}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  data-testid="textarea-message"
                />
              </div>

              <button
                onClick={() => {
                  alert('🎉 Your post has been created! Other golfers can now join you.');
                  setShowCreatePost(false);
                }}
                className="w-full bg-gradient-to-r from-green-500 to-blue-600 text-white py-3 rounded-lg font-medium hover:from-green-600 hover:to-blue-700"
                data-testid="button-post"
              >
                Post & Find Players
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}