import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { isUnauthorizedError } from '@/lib/authUtils';
import { useToast } from '@/hooks/use-toast';
import { Heart, MessageCircle, Send, MoreHorizontal, Home, Search, PlusSquare, Activity, User, Camera, Play, Cloud, Calendar, Settings, MapPin } from 'lucide-react';
import { CommentsSection } from '@/components/social-feed';

export default function GolfFeed() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Fetch real posts from database using the default fetcher
  const { data: golfPosts = [], isLoading, error } = useQuery({
    queryKey: ['/api/posts']
  });
  
  // Like/unlike mutation with proper auth handling
  const likeMutation = useMutation({
    mutationFn: async (postId: string) => {
      return await apiRequest('POST', `/api/posts/${postId}/like`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts'] });
      toast({
        title: "Success",
        description: "Post liked!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You need to log in first. Redirecting...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to like post",
        variant: "destructive",
      });
    }
  });
  
  // Mock social feed data for fallback
  const [mockPosts] = useState([
    {
      id: 1,
      user: { name: "Sarah Johnson", username: "@sarahgolf", avatar: "🏌️‍♀️", handicap: 8 },
      course: "Pebble Beach Golf Links",
      hole: 18,
      score: "Eagle (-2)",
      distance: "165 yards",
      club: "7 Iron",
      timestamp: "2 hours ago",
      image: "🏌️‍♀️📸",
      likes: 147,
      comments: 23,
      shares: 8,
      isLiked: false,
      content: "Perfect iron shot on the famous 18th! The AI caddy was spot on with club selection. Wind was tricky but the biomechanics feedback helped me nail the swing plane.",
      aiInsights: "Optimal swing plane: 68°, Wind compensation: +5 yards"
    },
    {
      id: 2,
      user: { name: "Mike Torres", username: "@miketgolf", avatar: "⛳", handicap: 12 },
      course: "Augusta National Golf Club",
      hole: 12,
      score: "Birdie (-1)",
      distance: "142 yards",
      club: "9 Iron",
      timestamp: "4 hours ago",
      image: "⛳📱",
      likes: 89,
      comments: 15,
      shares: 5,
      isLiked: true,
      content: "The green reading AI called this break perfectly! 3-foot putt with subtle right-to-left slope. Mental game coach helped me stay calm under pressure.",
      aiInsights: "Break prediction: 2.3° left, Confidence: 94%"
    },
    {
      id: 3,
      user: { name: "Alex Chen", username: "@alexc_golf", avatar: "🎯", handicap: 4 },
      course: "St. Andrews Old Course",
      hole: 17,
      score: "Par (0)",
      distance: "461 yards",
      club: "Driver + 8 Iron",
      timestamp: "6 hours ago",
      image: "🎯⛳",
      likes: 203,
      comments: 31,
      shares: 12,
      isLiked: false,
      content: "Road Hole! The course intelligence AI suggested laying up short of the bunkers. Smart play paid off with a solid par. Apple Watch tracked my heart rate spike on this intimidating tee shot.",
      aiInsights: "Strategic play: 89% success rate, Heart rate: 142 BPM"
    },
    {
      id: 4,
      user: { name: "Emma Wilson", username: "@emmawgolf", avatar: "⭐", handicap: 6 },
      course: "TPC Sawgrass",
      hole: 17,
      score: "Birdie (-1)",
      distance: "124 yards",
      club: "Pitching Wedge",
      timestamp: "8 hours ago",
      image: "⭐🏌️",
      likes: 312,
      comments: 47,
      shares: 19,
      isLiked: true,
      content: "Island green conquered! The AR overlay showed the wind pattern perfectly. Ball tracking confirmed a 2-foot proximity to pin. This AI system is unreal! 🔥",
      aiInsights: "Wind analysis: 8mph crosswind, Landing zone: 95% accuracy"
    }
  ]);

  const [stories] = useState([
    { id: 1, user: "Your Story", avatar: "➕", isOwn: true },
    { id: 2, user: "Tiger Woods", avatar: "🐅", isLive: true },
    { id: 3, user: "Rory McIlroy", avatar: "🍀", hasNew: true },
    { id: 4, user: "Lydia Ko", avatar: "🌟", hasNew: true },
    { id: 5, user: "Jordan Spieth", avatar: "⭐", hasNew: false },
    { id: 6, user: "Local Pro", avatar: "🏆", hasNew: true }
  ]);

  const [likedPosts, setLikedPosts] = useState(new Set());
  const [expandedComments, setExpandedComments] = useState(new Set());
  
  // Track liked posts from real data
  useEffect(() => {
    if (Array.isArray(golfPosts) && golfPosts.length > 0) {
      const liked = new Set(golfPosts.filter((p: any) => p.isLiked).map((p: any) => p.id));
      setLikedPosts(liked);
    }
  }, [golfPosts]);

  const handleLike = async (postId: string) => {
    try {
      await likeMutation.mutateAsync(postId);
      // Optimistically update UI
      setLikedPosts(prev => {
        const newLiked = new Set(prev);
        if (newLiked.has(postId)) {
          newLiked.delete(postId);
        } else {
          newLiked.add(postId);
        }
        return newLiked;
      });
    } catch (error) {
      console.error('Failed to like post:', error);
    }
  };

  const handleComment = (postId: string) => {
    setExpandedComments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  const handleShare = (postId: string) => {
    console.log('Share post:', postId);
    // TODO: Implement sharing functionality
  };

  const handleStoryClick = (story: any) => {
    if (story.isOwn) {
      // Open story creation interface
      alert('Story creation coming soon! 📸');
      // TODO: Navigate to story creation page
    } else {
      // View story
      alert(`Viewing ${story.user}'s story! 👀`);
      // TODO: Open story viewer
    }
  };
  
  return (
    <div className="max-w-md mx-auto bg-white min-h-screen relative">
      {/* Instagram-style Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-gradient">CaddyShack</h1>
            <div className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">
              ⛳ LIVE
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Heart className="h-6 w-6 text-gray-700" />
            <MessageCircle className="h-6 w-6 text-gray-700" />
            <Send className="h-6 w-6 text-gray-700" />
          </div>
        </div>
      </div>

      {/* Stories Section */}
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex space-x-4 overflow-x-auto hide-scrollbar">
          {stories.map((story) => (
            <div key={story.id} className="flex flex-col items-center space-y-2 min-w-0">
              <button 
                onClick={() => handleStoryClick(story)}
                className={`relative w-16 h-16 rounded-full p-1 transition-transform hover:scale-105 ${
                  story.isOwn ? 'bg-gray-200' : 
                  story.isLive ? 'bg-gradient-to-tr from-purple-500 to-red-500' :
                  story.hasNew ? 'bg-gradient-to-tr from-yellow-400 to-pink-500' : 
                  'bg-gray-300'
                }`}
                data-testid={`button-story-${story.id}`}
              >
                <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-2xl">
                  {story.avatar}
                </div>
                {story.isLive && (
                  <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    LIVE
                  </div>
                )}
              </button>
              <span className="text-xs text-gray-600 text-center w-16 truncate">
                {story.user}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Feed */}
      <div className="pb-20">
        {isLoading && (
          <div className="p-8 text-center text-gray-500">
            Loading posts...
          </div>
        )}
        {error && (
          <div className="p-8 text-center text-red-500">
            Failed to load posts. Using sample data.
          </div>
        )}
        {(Array.isArray(golfPosts) && golfPosts.length > 0 ? golfPosts : mockPosts).map((post: any) => (
          <div key={post.id} className="border-b border-gray-100">
            {/* Post Header */}
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-yellow-400 to-pink-500 p-0.5">
                  <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-lg">
                    {post.user?.profileImageUrl ? (
                      <img src={post.user.profileImageUrl} alt="Profile" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      post.user?.avatar || "🏌️‍♀️"
                    )}
                  </div>
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-sm">
                      {post.user?.firstName && post.user?.lastName 
                        ? `${post.user.firstName} ${post.user.lastName}` 
                        : post.user?.name || 'Golf Player'
                      }
                    </span>
                    <span className="text-xs text-gray-500">
                      HCP {post.user?.handicap || post.user?.handicap || 'N/A'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {post.location || post.course || 'Golf Course'} • {post.timestamp || 'Recently'}
                  </div>
                </div>
              </div>
              <MoreHorizontal className="h-5 w-5 text-gray-400" />
            </div>

            {/* Post Image/Content Area */}
            <div className="relative">
              <div className="aspect-square bg-gradient-to-br from-green-100 to-blue-100 flex items-center justify-center text-6xl">
                {post.mediaUrls && post.mediaUrls.length > 0 ? (
                  <img src={post.mediaUrls[0]} alt="Post" className="w-full h-full object-cover" />
                ) : (
                  post.image || "🏌️‍♀️📸"
                )}
              </div>
              
              {/* Golf Stats Overlay */}
              {(post.golfScore || post.hole || post.score) && (
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-black bg-opacity-60 rounded-lg p-3 text-white">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-lg font-bold">
                        {post.hole ? `Hole ${post.hole}` : (post.golfScore ? `Score: ${post.golfScore}` : 'Golf Shot')}
                      </span>
                      {post.score && (
                        <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                          post.score.includes('Eagle') ? 'bg-yellow-500' :
                          post.score.includes('Birdie') ? 'bg-blue-500' :
                          post.score.includes('Par') ? 'bg-green-500' : 'bg-red-500'
                        }`}>
                          {post.score}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>📏 {post.distance || 'Distance logged'}</div>
                      <div>🏌️ {post.club || 'Club selected'}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center space-x-4">
                <button 
                  onClick={() => handleLike(post.id)}
                  className="flex items-center space-x-1"
                  data-testid={`button-like-${post.id}`}
                >
                  <Heart 
                    className={`h-6 w-6 ${
                      likedPosts.has(post.id) ? 'text-red-500 fill-current' : 'text-gray-700'
                    }`} 
                  />
                </button>
                <button 
                  onClick={() => handleComment(post.id)}
                  data-testid={`button-comment-${post.id}`}
                >
                  <MessageCircle className="h-6 w-6 text-gray-700" />
                </button>
                <button 
                  onClick={() => handleShare(post.id)}
                  data-testid={`button-share-${post.id}`}
                >
                  <Send className="h-6 w-6 text-gray-700" />
                </button>
              </div>
              <div className="text-xs text-gray-500">
                🤖 AI Insights
              </div>
            </div>

            {/* Like Count */}
            <div className="px-4 pb-2">
              <span className="font-semibold text-sm">{post.likes} likes</span>
            </div>

            {/* Caption */}
            <div className="px-4 pb-2">
              <span className="font-semibold text-sm mr-2">
                @{post.user?.username || post.user?.firstName?.toLowerCase() || 'golfer'}
              </span>
              <span className="text-sm">{post.content || 'Great round today!'}</span>
            </div>

            {/* AI Insights */}
            {(post.aiInsights || post.achievements?.length > 0) && (
              <div className="px-4 pb-3">
                <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
                      <span className="text-white text-xs">🤖</span>
                    </div>
                    <span className="text-sm font-semibold text-blue-900">AI Analysis</span>
                  </div>
                  <p className="text-xs text-blue-800">
                    {post.aiInsights || 'AI analysis completed for this shot'}
                    {post.achievements?.length > 0 && (
                      <span className="block mt-1">🏆 {post.achievements.join(', ')}</span>
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Comments Preview */}
            <div className="px-4 pb-3">
              <button 
                onClick={() => handleComment(post.id)}
                className="text-sm text-gray-500"
                data-testid={`button-view-comments-${post.id}`}
              >
                {expandedComments.has(post.id) ? 'Hide' : 'View all'} {post.comments} comments
              </button>
            </div>

            {/* Comments Section */}
            {expandedComments.has(post.id) && (
              <div className="px-4 pb-3">
                <CommentsSection postId={post.id} />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200">
        <div className="flex justify-around py-1">
          <button className="p-2 text-gray-900 flex flex-col items-center" data-testid="tab-home">
            <Home className="h-5 w-5" />
            <span className="text-xs mt-1">Home</span>
          </button>
          <button 
            className="p-2 text-gray-400 flex flex-col items-center" 
            data-testid="tab-ai-caddy"
            onClick={() => window.location.href = '/ai-caddy'}
          >
            <Activity className="h-5 w-5" />
            <span className="text-xs mt-1">AI Caddy</span>
          </button>
          <button 
            className="p-2 text-gray-400 flex flex-col items-center" 
            data-testid="tab-course-gps"
            onClick={() => window.location.href = '/live-gps-caddy'}
          >
            <MapPin className="h-5 w-5" />
            <span className="text-xs mt-1">Course GPS</span>
          </button>
          <button 
            className="p-2 text-gray-400 flex flex-col items-center" 
            data-testid="tab-tee-times"
            onClick={() => window.location.href = '/tee-times'}
          >
            <Calendar className="h-5 w-5" />
            <span className="text-xs mt-1">Tee Times</span>
          </button>
          <button 
            className="p-2 text-gray-400 flex flex-col items-center" 
            data-testid="tab-settings"
            onClick={() => window.location.href = '/settings'}
          >
            <Settings className="h-5 w-5" />
            <span className="text-xs mt-1">Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}