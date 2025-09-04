import { useState } from 'react';
import { ArrowLeft, Settings, Award, TrendingUp, Target, Calendar, Users, Share2 } from 'lucide-react';

export default function Profile() {
  const [activeTab, setActiveTab] = useState('stats');

  const [userStats] = useState({
    handicap: 8.2,
    roundsPlayed: 47,
    averageScore: 84,
    bestScore: 76,
    fairwayPercentage: 68,
    greensInRegulation: 42,
    averagePutts: 1.8,
    birdiesThisYear: 23,
    eaglesThisYear: 2,
    holesInOne: 1
  });

  const [recentRounds] = useState([
    { date: '2024-01-03', course: 'Pebble Beach', score: 82, par: 72 },
    { date: '2024-01-01', course: 'TPC Sawgrass', score: 79, par: 72 },
    { date: '2023-12-28', course: 'Augusta National', score: 88, par: 72 },
    { date: '2023-12-25', course: 'St. Andrews', score: 76, par: 72 },
    { date: '2023-12-22', course: 'Torrey Pines', score: 84, par: 72 }
  ]);

  const [achievements] = useState([
    { id: 1, title: 'Eagle Master', description: 'Score 2 eagles in a round', earned: true, icon: '🦅' },
    { id: 2, title: 'Ace Club', description: 'Hole in one achievement', earned: true, icon: '🎯' },
    { id: 3, title: 'Sub-80 Club', description: 'Break 80 for the first time', earned: true, icon: '🏆' },
    { id: 4, title: 'Consistency King', description: '5 rounds within 3 strokes', earned: false, icon: '📊' },
    { id: 5, title: 'Course Conqueror', description: 'Play 10 different courses', earned: false, icon: '🗺️' },
    { id: 6, title: 'Putting Machine', description: 'Average under 1.5 putts per hole', earned: false, icon: '⛳' }
  ]);

  const handleLogout = () => {
    window.location.href = '/api/logout';
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Instagram-style Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => window.location.href = '/'}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">CaddyShack Profile</h1>
          </div>
          <button 
            className="p-2 hover:bg-gray-100 rounded-full"
            data-testid="button-settings"
          >
            <Settings className="h-6 w-6 text-gray-700" />
          </button>
        </div>
      </div>

      {/* Profile Header */}
      <div className="p-4">
        <div className="feed-card p-6 text-center mb-4">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-4xl text-white mx-auto mb-4">
            🏌️‍♂️
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Golf Pro Player</h2>
          <p className="text-gray-500 mb-3">@golfpro • HCP {userStats.handicap}</p>
          
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="text-center">
              <div className="text-xl font-bold text-gradient">{userStats.roundsPlayed}</div>
              <div className="text-sm text-gray-500">Rounds</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-gradient">{userStats.averageScore}</div>
              <div className="text-sm text-gray-500">Avg Score</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-gradient">{userStats.bestScore}</div>
              <div className="text-sm text-gray-500">Best Round</div>
            </div>
          </div>

          <div className="flex space-x-3 mt-4">
            <button className="flex-1 btn-gradient py-2 text-sm font-medium">
              Share Profile
            </button>
            <button 
              onClick={handleLogout}
              className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50"
              data-testid="button-logout"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 mb-4">
          {[
            { id: 'stats', label: 'Stats', icon: TrendingUp },
            { id: 'rounds', label: 'Rounds', icon: Calendar },
            { id: 'achievements', label: 'Awards', icon: Award }
          ].map((tab) => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center space-x-1 py-3 px-4 rounded-xl transition-colors ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                data-testid={`tab-${tab.id}`}
              >
                <IconComponent className="h-4 w-4" />
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'stats' && (
          <div className="space-y-4">
            <div className="feed-card p-4">
              <h3 className="text-lg font-bold mb-4">Performance Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Fairway Percentage</span>
                  <span className="font-bold text-green-600">{userStats.fairwayPercentage}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Greens in Regulation</span>
                  <span className="font-bold text-blue-600">{userStats.greensInRegulation}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Average Putts per Hole</span>
                  <span className="font-bold text-purple-600">{userStats.averagePutts}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Birdies This Year</span>
                  <span className="font-bold text-yellow-600">{userStats.birdiesThisYear}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Eagles This Year</span>
                  <span className="font-bold text-orange-600">{userStats.eaglesThisYear}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Holes in One</span>
                  <span className="font-bold text-red-600">{userStats.holesInOne}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'rounds' && (
          <div className="space-y-3">
            {recentRounds.map((round, index) => (
              <div key={index} className="feed-card p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-gray-900">{round.course}</h4>
                    <p className="text-sm text-gray-500">{new Date(round.date).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <div className={`text-lg font-bold ${
                      round.score - round.par < 0 ? 'text-green-600' :
                      round.score - round.par > 0 ? 'text-red-600' : 'text-gray-900'
                    }`}>
                      {round.score}
                    </div>
                    <div className="text-sm text-gray-500">
                      {round.score - round.par > 0 ? '+' : ''}{round.score - round.par}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="space-y-3">
            {achievements.map((achievement) => (
              <div key={achievement.id} className={`feed-card p-4 ${
                achievement.earned ? 'border-2 border-yellow-300 bg-yellow-50' : ''
              }`}>
                <div className="flex items-center space-x-3">
                  <div className={`text-3xl ${achievement.earned ? '' : 'grayscale opacity-50'}`}>
                    {achievement.icon}
                  </div>
                  <div className="flex-1">
                    <h4 className={`font-bold ${achievement.earned ? 'text-yellow-800' : 'text-gray-900'}`}>
                      {achievement.title}
                    </h4>
                    <p className={`text-sm ${achievement.earned ? 'text-yellow-600' : 'text-gray-500'}`}>
                      {achievement.description}
                    </p>
                  </div>
                  {achievement.earned && (
                    <div className="px-2 py-1 bg-yellow-200 text-yellow-800 rounded-full text-xs font-bold">
                      ✓ Earned
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Space */}
      <div className="h-20"></div>
    </div>
  );
}