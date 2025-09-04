import { useState } from 'react';
import { ArrowLeft, Brain, Target, Wind, Heart, TrendingUp, Zap, Mic } from 'lucide-react';
import AICaddy from '@/components/ai-caddy';
import { useLocation } from 'wouter';

export default function AICaddyPage() {
  const [activeFeature, setActiveFeature] = useState<string>('overview');
  const [, navigate] = useLocation();

  const features = [
    { id: 'overview', name: 'AI Overview', icon: Brain, description: 'Smart golf insights' },
    { id: 'ball-tracking', name: 'Ball Tracker', icon: Target, description: 'Real-time tracking' },
    { id: 'weather', name: 'Weather AI', icon: Wind, description: 'Conditions analysis' },
    { id: 'biometrics', name: 'Biometrics', icon: Heart, description: 'Performance data' },
    { id: 'strategy', name: 'Course Strategy', icon: TrendingUp, description: 'Smart recommendations' },
    { id: 'coaching', name: 'Live Coaching', icon: Zap, description: 'Real-time feedback' }
  ];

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
            <h1 className="text-xl font-bold text-gradient">CaddyShack AI</h1>
          </div>
          <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-bold">
            🤖 LIVE
          </div>
        </div>
      </div>

      {/* Feature Selector */}
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex space-x-2 overflow-x-auto hide-scrollbar">
          {features.map((feature) => {
            const IconComponent = feature.icon;
            return (
              <button
                key={feature.id}
                onClick={() => setActiveFeature(feature.id)}
                className={`flex flex-col items-center p-3 rounded-2xl min-w-0 flex-shrink-0 transition-all ${
                  activeFeature === feature.id
                    ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                data-testid={`feature-${feature.id}`}
              >
                <IconComponent className="h-6 w-6 mb-1" />
                <span className="text-xs font-medium">{feature.name}</span>
                <span className="text-xs opacity-75">{feature.description}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Caddy Component */}
      <div className="p-4">
        <AICaddy />
      </div>

      {/* Quick Actions */}
      <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200">
        <div className="flex justify-around py-3 px-4">
          <button 
            onClick={() => navigate('/commentator-settings')}
            className="flex flex-col items-center space-y-1"
            data-testid="action-voice-commentary"
          >
            <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center">
              <Mic className="h-6 w-6 text-white" />
            </div>
            <span className="text-xs text-gray-600">Voice</span>
          </button>
          <button 
            className="flex flex-col items-center space-y-1"
            data-testid="action-start-round"
          >
            <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
              <Target className="h-6 w-6 text-white" />
            </div>
            <span className="text-xs font-medium">Start Round</span>
          </button>
          <button 
            className="flex flex-col items-center space-y-1"
            data-testid="action-practice-mode"
          >
            <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <span className="text-xs font-medium">Practice</span>
          </button>
          <button 
            className="flex flex-col items-center space-y-1"
            data-testid="action-course-info"
          >
            <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
            <span className="text-xs font-medium">Course Info</span>
          </button>
        </div>
      </div>
    </div>
  );
}