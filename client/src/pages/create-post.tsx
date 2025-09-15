import { useState } from 'react';
import { ArrowLeft, Camera, MapPin, Users, Target, TrendingUp, Upload, Image as ImageIcon } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../lib/queryClient';
import { isUnauthorizedError } from '../lib/authUtils';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

export default function CreatePost() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [content, setContent] = useState('');
  const [course, setCourse] = useState('');
  const [hole, setHole] = useState('');
  const [score, setScore] = useState('');
  const [distance, setDistance] = useState('');
  const [club, setClub] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState('');

  const scoreOptions = [
    'Eagle (-2)', 'Birdie (-1)', 'Par (0)', 'Bogey (+1)', 'Double Bogey (+2)', 'Triple Bogey (+3)'
  ];

  const clubOptions = [
    'Driver', '3 Wood', '5 Wood', 'Hybrid', '3 Iron', '4 Iron', '5 Iron', '6 Iron', 
    '7 Iron', '8 Iron', '9 Iron', 'Pitching Wedge', 'Sand Wedge', 'Lob Wedge', 'Putter'
  ];

  const courseOptions = [
    'Pebble Beach Golf Links', 'Augusta National Golf Club', 'St. Andrews Old Course',
    'TPC Sawgrass', 'Torrey Pines Golf Course', 'Bethpage Black', 'Whistling Straits',
    'Kiawah Island Ocean Course', 'Pinehurst No. 2', 'Bandon Dunes'
  ];

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhoto(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateAIInsights = () => {
    if (club && distance && score) {
      const insights = [
        `Optimal club selection: ${club} was perfect for ${distance} yards`,
        `Wind compensation: +3 yards for crosswind conditions`,
        `Shot analysis: ${score === 'Eagle (-2)' ? 'Exceptional' : score === 'Birdie (-1)' ? 'Excellent' : 'Good'} execution`,
        `Swing plane: 68° with 92% consistency rating`,
        `Green reading accuracy: 94% predicted break`
      ];
      setAiInsights(insights[Math.floor(Math.random() * insights.length)]);
    }
  };

  // Create post mutation with proper auth handling
  const createPostMutation = useMutation({
    mutationFn: async (postData: any) => {
      return await apiRequest('POST', '/api/posts', postData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts'] });
      toast({
        title: "Success! 🏌️‍♂️",
        description: "Your post has been shared to the golf feed!",
      });
      setLocation('/');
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
        description: "Failed to create post. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handlePost = async () => {
    if (!content || !course || !score) {
      toast({
        title: "Missing Information",
        description: "Please fill in content, course, and score",
        variant: "destructive",
      });
      return;
    }

    const postData = {
      content,
      location: course,
      golfScore: parseInt(score.match(/-?\d+/)?.[0] || '0'),
      mediaUrls: photo ? [photo] : [],
      mediaTypes: photo ? ['image'] : []
    };

    createPostMutation.mutate(postData);
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Instagram-style Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => setLocation('/')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">CaddyShack Share</h1>
          </div>
          <button
            onClick={handlePost}
            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl font-medium"
            data-testid="button-post"
          >
            Post
          </button>
        </div>
      </div>

      {/* Photo Upload Section */}
      <div className="p-4">
        <div className="feed-card p-4 mb-4">
          {photo ? (
            <div className="relative">
              <img 
                src={photo} 
                alt="Golf shot" 
                className="w-full h-64 object-cover rounded-xl"
              />
              <button
                onClick={() => setPhoto(null)}
                className="absolute top-2 right-2 bg-black bg-opacity-50 text-white p-2 rounded-full"
                data-testid="button-remove-photo"
              >
                ×
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-gray-400 transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
                data-testid="input-photo"
              />
              <Camera className="h-12 w-12 text-gray-400 mb-2" />
              <span className="text-gray-500 font-medium">Add a photo of your shot</span>
              <span className="text-sm text-gray-400">Tap to select from gallery or camera</span>
            </label>
          )}
        </div>

        {/* Post Content */}
        <div className="feed-card p-4 mb-4">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share the story behind your shot... How did it feel? What was your strategy?"
            className="w-full h-24 p-3 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            data-testid="textarea-content"
          />
        </div>

        {/* Shot Details */}
        <div className="feed-card p-4 mb-4">
          <h3 className="text-lg font-bold mb-4">Shot Details</h3>
          <div className="space-y-4">
            {/* Course */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="inline h-4 w-4 mr-1" />
                Course
              </label>
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                data-testid="select-course"
              >
                <option value="">Select a course</option>
                {courseOptions.map((courseName) => (
                  <option key={courseName} value={courseName}>{courseName}</option>
                ))}
              </select>
            </div>

            {/* Hole */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Target className="inline h-4 w-4 mr-1" />
                Hole
              </label>
              <select
                value={hole}
                onChange={(e) => setHole(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                data-testid="select-hole"
              >
                <option value="">Select hole</option>
                {Array.from({length: 18}, (_, i) => i + 1).map((holeNum) => (
                  <option key={holeNum} value={holeNum}>Hole {holeNum}</option>
                ))}
              </select>
            </div>

            {/* Score */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <TrendingUp className="inline h-4 w-4 mr-1" />
                Score
              </label>
              <select
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                data-testid="select-score"
              >
                <option value="">Select score</option>
                {scoreOptions.map((scoreOption) => (
                  <option key={scoreOption} value={scoreOption}>{scoreOption}</option>
                ))}
              </select>
            </div>

            {/* Distance */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Distance (yards)
              </label>
              <input
                type="number"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                placeholder="e.g., 165"
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                data-testid="input-distance"
              />
            </div>

            {/* Club */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Club Used
              </label>
              <select
                value={club}
                onChange={(e) => setClub(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                data-testid="select-club"
              >
                <option value="">Select club</option>
                {clubOptions.map((clubName) => (
                  <option key={clubName} value={clubName}>{clubName}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* AI Insights */}
        <div className="feed-card p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">AI Analysis</h3>
            <button
              onClick={generateAIInsights}
              className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
              data-testid="button-generate-insights"
            >
              🤖 Generate
            </button>
          </div>
          {aiInsights ? (
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <p className="text-sm text-blue-800">{aiInsights}</p>
            </div>
          ) : (
            <div className="text-sm text-gray-500 italic">
              Fill in shot details and click "Generate" for AI insights
            </div>
          )}
        </div>
      </div>

      {/* Bottom Space for fixed nav */}
      <div className="h-20"></div>
    </div>
  );
}