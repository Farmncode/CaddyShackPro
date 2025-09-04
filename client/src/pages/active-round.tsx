import React, { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Target, Wind, Thermometer, Play, Pause, Music, Bluetooth, Settings, Users, Camera, Mic } from 'lucide-react';
import { useLocation } from 'wouter';

interface Hole {
  number: number;
  par: number;
  yardage: number;
  handicap: number;
  description: string;
  layout: {
    teeBox: { x: number; y: number };
    pin: { x: number; y: number };
    hazards: Array<{ type: 'water' | 'sand' | 'trees'; x: number; y: number; width: number; height: number }>;
    fairway: Array<{ x: number; y: number }>;
  };
}

interface RoundData {
  courseName: string;
  currentHole: number;
  scores: number[];
  shots: number[];
  weather: {
    temperature: number;
    windSpeed: number;
    windDirection: string;
  };
  gps: {
    distanceToPin: number;
    distanceToFairway: number;
  };
}

export default function ActiveRound() {
  const [, navigate] = useLocation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSong, setCurrentSong] = useState('No song playing');
  const [bluetoothConnected, setBluetoothConnected] = useState(false);
  const [showCourseMap, setShowCourseMap] = useState(true);
  const [currentScore, setCurrentScore] = useState(0);

  const [roundData] = useState<RoundData>({
    courseName: 'Pebble Beach Golf Links',
    currentHole: 7,
    scores: [4, 3, 5, 4, 2, 4, 0], // Current hole not scored yet
    shots: [1, 2, 1, 1, 3, 2, 0],
    weather: {
      temperature: 72,
      windSpeed: 8,
      windDirection: 'SW'
    },
    gps: {
      distanceToPin: 147,
      distanceToFairway: 0
    }
  });

  const [holes] = useState<Hole[]>([
    {
      number: 7,
      par: 4,
      yardage: 372,
      handicap: 8,
      description: 'Slight dogleg right with water hazard on the left side of the fairway.',
      layout: {
        teeBox: { x: 20, y: 80 },
        pin: { x: 80, y: 20 },
        hazards: [
          { type: 'water', x: 25, y: 50, width: 15, height: 8 },
          { type: 'sand', x: 70, y: 30, width: 8, height: 6 }
        ],
        fairway: [
          { x: 20, y: 75 }, { x: 35, y: 60 }, { x: 50, y: 45 }, 
          { x: 65, y: 35 }, { x: 75, y: 25 }
        ]
      }
    }
  ]);

  const currentHole = holes.find(h => h.number === roundData.currentHole);

  const connectBluetooth = async () => {
    try {
      // Simulate Bluetooth connection
      setBluetoothConnected(true);
      alert('🔗 Connected to Golf Watch Pro\n• Heart rate monitoring\n• Shot tracking\n• Distance measurements');
    } catch (error) {
      alert('Failed to connect to Bluetooth device');
    }
  };

  const toggleMusic = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying) {
      setCurrentSong('🎵 "Eye of the Tiger" - Survivor');
    } else {
      setCurrentSong('Music paused');
    }
  };

  const recordShot = () => {
    alert('📸 Shot recorded!\n• Ball tracking: Active\n• Distance: 147 yards\n• Club: 7 Iron\n• Accuracy: 85%');
  };

  const addVoiceNote = () => {
    alert('🎙️ Voice note recording...\n"Great approach shot, need to work on putting"');
  };

  const renderCourseLayout = () => {
    if (!currentHole) return null;

    return (
      <div className="bg-green-100 rounded-xl p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-lg">Hole {currentHole.number} Layout</h3>
          <button
            onClick={() => setShowCourseMap(!showCourseMap)}
            className="text-sm text-blue-600 font-medium"
          >
            {showCourseMap ? 'Hide Map' : 'Show Map'}
          </button>
        </div>
        
        {showCourseMap && (
          <div className="relative bg-green-200 rounded-lg h-48 mb-3 overflow-hidden">
            {/* Fairway */}
            <svg className="absolute inset-0 w-full h-full">
              {currentHole.layout.fairway.map((point, index) => (
                <circle
                  key={index}
                  cx={`${point.x}%`}
                  cy={`${point.y}%`}
                  r="3"
                  className="fill-green-400"
                />
              ))}
              
              {/* Fairway path */}
              <path
                d={`M ${currentHole.layout.fairway.map(p => `${p.x} ${p.y}`).join(' L ')}`}
                stroke="#22c55e"
                strokeWidth="8"
                fill="none"
                className="opacity-60"
              />
            </svg>

            {/* Tee Box */}
            <div 
              className="absolute w-4 h-4 bg-blue-500 rounded-full border-2 border-white transform -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${currentHole.layout.teeBox.x}%`, top: `${currentHole.layout.teeBox.y}%` }}
            >
              <span className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs font-bold text-blue-700">TEE</span>
            </div>

            {/* Pin */}
            <div 
              className="absolute w-4 h-4 bg-red-500 rounded-full border-2 border-white transform -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${currentHole.layout.pin.x}%`, top: `${currentHole.layout.pin.y}%` }}
            >
              <span className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs font-bold text-red-700">PIN</span>
            </div>

            {/* Hazards */}
            {currentHole.layout.hazards.map((hazard, index) => (
              <div
                key={index}
                className={`absolute transform -translate-x-1/2 -translate-y-1/2 rounded ${
                  hazard.type === 'water' ? 'bg-blue-400' : hazard.type === 'sand' ? 'bg-yellow-400' : 'bg-green-800'
                }`}
                style={{
                  left: `${hazard.x}%`,
                  top: `${hazard.y}%`,
                  width: `${hazard.width}%`,
                  height: `${hazard.height}%`
                }}
              >
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                  {hazard.type === 'water' ? '💧' : hazard.type === 'sand' ? '🏖️' : '🌲'}
                </span>
              </div>
            ))}

            {/* Player Position (estimated) */}
            <div 
              className="absolute w-3 h-3 bg-yellow-400 rounded-full border border-yellow-600 transform -translate-x-1/2 -translate-y-1/2 animate-pulse"
              style={{ left: '45%', top: '55%' }}
            >
              <span className="absolute -bottom-5 left-1/2 transform -translate-x-1/2 text-xs font-bold text-yellow-700">YOU</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="text-center">
            <div className="font-bold text-lg">Par {currentHole.par}</div>
            <div className="text-gray-600">{currentHole.yardage} yds</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-lg text-blue-600">{roundData.gps.distanceToPin}</div>
            <div className="text-gray-600">to pin</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-lg">#{currentHole.handicap}</div>
            <div className="text-gray-600">handicap</div>
          </div>
        </div>

        <p className="text-sm text-gray-700 mt-3 italic">{currentHole.description}</p>
      </div>
    );
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/scorecard')}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-gradient">{roundData.courseName}</h1>
              <p className="text-sm text-gray-600">Hole {roundData.currentHole} of 18</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${bluetoothConnected ? 'bg-blue-500' : 'bg-gray-300'}`}></div>
            <Bluetooth className={`h-5 w-5 ${bluetoothConnected ? 'text-blue-500' : 'text-gray-400'}`} />
          </div>
        </div>
      </div>

      <div className="px-4 py-4 pb-24">
        {/* Weather & Conditions */}
        <div className="feed-card p-3 mb-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="flex items-center justify-center space-x-1">
              <Thermometer className="h-4 w-4 text-red-500" />
              <span className="text-sm font-medium">{roundData.weather.temperature}°F</span>
            </div>
            <div className="flex items-center justify-center space-x-1">
              <Wind className="h-4 w-4 text-blue-500" />
              <span className="text-sm font-medium">{roundData.weather.windSpeed} mph {roundData.weather.windDirection}</span>
            </div>
            <div className="flex items-center justify-center space-x-1">
              <Target className="h-4 w-4 text-green-500" />
              <span className="text-sm font-medium">{roundData.gps.distanceToPin} yds</span>
            </div>
          </div>
        </div>

        {/* Course Layout */}
        {renderCourseLayout()}

        {/* Music Player */}
        <div className="feed-card p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg flex items-center space-x-2">
              <Music className="h-5 w-5 text-purple-600" />
              <span>YouTube Music</span>
            </h3>
            <button
              onClick={toggleMusic}
              className={`p-2 rounded-full ${isPlaying ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}
              data-testid="button-toggle-music"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
          </div>
          
          <div className="bg-gray-100 rounded-lg p-3 mb-3">
            <p className="text-sm font-medium text-gray-900">{currentSong}</p>
            <div className="flex items-center space-x-2 mt-2">
              <div className="flex-1 bg-gray-300 h-1 rounded">
                <div className={`h-1 rounded bg-purple-500 transition-all duration-300 ${isPlaying ? 'w-3/5' : 'w-0'}`}></div>
              </div>
              <span className="text-xs text-gray-500">{isPlaying ? '2:34' : '0:00'}</span>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-2">
            <button className="p-2 bg-gray-100 rounded-lg text-center text-sm font-medium hover:bg-gray-200">
              🔀 Shuffle
            </button>
            <button 
              onClick={() => navigate('/music-settings')}
              className="p-2 bg-gray-100 rounded-lg text-center text-sm font-medium hover:bg-gray-200"
            >
              📱 Golf Playlist
            </button>
            <button 
              onClick={() => navigate('/music-settings')}
              className="p-2 bg-gray-100 rounded-lg text-center text-sm font-medium hover:bg-gray-200"
            >
              🎵 Browse
            </button>
          </div>
        </div>

        {/* AI Commentary */}
        <div className="feed-card p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg flex items-center space-x-2">
              <Mic className="h-5 w-5 text-red-600" />
              <span>AI Commentator</span>
            </h3>
            <button 
              onClick={() => navigate('/commentator-settings')}
              className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
            <p className="text-sm font-medium text-red-900">🎙️ The Professional</p>
            <p className="text-sm text-red-700">"Excellent execution on that approach shot! The ball flight looks perfect from this angle."</p>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={() => alert('🎙️ Commentary: "Great shot selection! That 7-iron was perfect for this distance and wind condition."')}
              className="p-2 bg-green-100 text-green-800 rounded-lg text-center text-sm font-medium hover:bg-green-200"
            >
              🎯 Shot Analysis
            </button>
            <button 
              onClick={() => alert('🎙️ Commentary: "Stay confident! Every great player has shots like this. Focus on your next opportunity."')}
              className="p-2 bg-blue-100 text-blue-800 rounded-lg text-center text-sm font-medium hover:bg-blue-200"
            >
              💪 Encouragement
            </button>
          </div>
        </div>

        {/* Bluetooth Devices */}
        <div className="feed-card p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg flex items-center space-x-2">
              <Bluetooth className="h-5 w-5 text-blue-600" />
              <span>Connected Devices</span>
            </h3>
            <button
              onClick={connectBluetooth}
              className="text-sm text-blue-600 font-medium"
              data-testid="button-connect-bluetooth"
            >
              + Connect
            </button>
          </div>

          <div className="space-y-2">
            <div className={`flex items-center justify-between p-3 rounded-lg ${bluetoothConnected ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'}`}>
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${bluetoothConnected ? 'bg-blue-500' : 'bg-gray-300'}`}></div>
                <div>
                  <p className="font-medium text-sm">Golf Watch Pro</p>
                  <p className="text-xs text-gray-500">Heart rate • GPS • Shot tracking</p>
                </div>
              </div>
              <span className={`text-xs px-2 py-1 rounded ${bluetoothConnected ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
                {bluetoothConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 rounded-full bg-gray-300"></div>
                <div>
                  <p className="font-medium text-sm">AirPods Pro</p>
                  <p className="text-xs text-gray-500">Audio • Noise cancellation</p>
                </div>
              </div>
              <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600">
                Not connected
              </span>
            </div>
          </div>
        </div>

        {/* Round Actions */}
        <div className="feed-card p-4 mb-4">
          <h3 className="font-bold text-lg mb-3">Round Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={recordShot}
              className="p-3 bg-blue-100 text-blue-800 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-blue-200"
              data-testid="button-record-shot"
            >
              <Camera className="h-5 w-5" />
              <span>Record Shot</span>
            </button>
            
            <button 
              onClick={addVoiceNote}
              className="p-3 bg-green-100 text-green-800 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-green-200"
              data-testid="button-voice-note"
            >
              <Mic className="h-5 w-5" />
              <span>Voice Note</span>
            </button>
            
            <button 
              onClick={() => navigate('/ai-caddy')}
              className="p-3 bg-purple-100 text-purple-800 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-purple-200"
            >
              <span>🤖</span>
              <span>AI Caddy</span>
            </button>
            
            <button 
              onClick={() => navigate('/scorecard')}
              className="p-3 bg-yellow-100 text-yellow-800 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-yellow-200"
            >
              <span>📊</span>
              <span>Scorecard</span>
            </button>
          </div>
        </div>

        {/* Score Input */}
        <div className="feed-card p-4">
          <h3 className="font-bold text-lg mb-3">Hole {roundData.currentHole} Score</h3>
          <div className="flex items-center justify-between">
            <div className="flex space-x-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(score => (
                <button
                  key={score}
                  onClick={() => setCurrentScore(score)}
                  className={`w-10 h-10 rounded-full font-bold ${
                    currentScore === score
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  data-testid={`button-score-${score}`}
                >
                  {score}
                </button>
              ))}
            </div>
            
            <button 
              onClick={() => navigate('/scorecard')}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium hover:from-blue-600 hover:to-purple-700"
              data-testid="button-save-score"
            >
              Save & Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}