import React, { useState, useEffect } from 'react';
import { ArrowLeft, Play, Volume2, Mic, Settings, MessageCircle } from 'lucide-react';
import { useLocation } from 'wouter';

interface VoiceOption {
  id: string;
  name: string;
  description: string;
  style: string;
  preview: string;
}

interface CommentarySettings {
  isActive: boolean;
  selectedVoice: string;
  frequency: 'low' | 'moderate' | 'high';
  volume: number;
  situations: string[];
}

export default function CommentatorSettings() {
  const [, navigate] = useLocation();
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [settings, setSettings] = useState<CommentarySettings>({
    isActive: false,
    selectedVoice: 'professional',
    frequency: 'moderate',
    volume: 80,
    situations: ['shot_analysis', 'course_tips', 'encouragement']
  });
  const [loading, setLoading] = useState(true);
  const [playingPreview, setPlayingPreview] = useState<string | null>(null);

  useEffect(() => {
    // Fetch available voices from ElevenLabs
    const fetchVoices = async () => {
      try {
        const response = await fetch('/api/voices/commentators');
        if (response.ok) {
          const voiceOptions = await response.json();
          setVoices(voiceOptions);
        } else {
          // If API fails, use fallback voices
          setVoices([
            {
              id: 'professional',
              name: 'Bob Costas Style',
              description: 'Sophisticated, articulate sports broadcaster with decades of experience',
              style: 'Professional',
              preview: "Welcome to the 18th tee, where precision and nerves of steel will determine the champion."
            },
            {
              id: 'personality',
              name: 'David Feherty Style', 
              description: 'Witty Irish commentator with humor and golf expertise',
              style: 'Personality',
              preview: "Now that's a shot that would make a priest swear! Absolutely magnificent golf."
            },
            {
              id: 'traditional',
              name: 'Classic Tournament',
              description: 'Deep, commanding voice perfect for major championship moments',
              style: 'Traditional',
              preview: "Under the pressure of championship golf, we see true character revealed."
            },
            {
              id: 'analytical',
              name: 'Modern Analyst',
              description: 'Contemporary sports analyst with technical precision',
              style: 'Analytical',
              preview: "The wind is quartering from the southwest. Club selection will be critical here."
            },
            {
              id: 'energetic',
              name: 'Enthusiastic Play-by-Play',
              description: 'High-energy commentary for exciting golf moments',
              style: 'Energetic',
              preview: "OH MY GOODNESS! Did you see that shot?! That ball is tracking straight for the pin!"
            }
          ]);
        }
      } catch (error) {
        console.error('Error fetching voices:', error);
        // Use fallback voices when API is unavailable
        setVoices([
          {
            id: 'professional',
            name: 'Bob Costas Style',
            description: 'Sophisticated, articulate sports broadcaster with decades of experience',
            style: 'Professional',
            preview: "Welcome to the 18th tee, where precision and nerves of steel will determine the champion."
          },
          {
            id: 'personality',
            name: 'David Feherty Style', 
            description: 'Witty Irish commentator with humor and golf expertise',
            style: 'Personality',
            preview: "Now that's a shot that would make a priest swear! Absolutely magnificent golf."
          },
          {
            id: 'traditional',
            name: 'Classic Tournament',
            description: 'Deep, commanding voice perfect for major championship moments',
            style: 'Traditional',
            preview: "Under the pressure of championship golf, we see true character revealed."
          }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchVoices();
  }, []);

  const previewVoice = async (voiceId: string, text: string) => {
    setPlayingPreview(voiceId);
    
    try {
      // Use browser's speech synthesis for voice previews
      if ('speechSynthesis' in window) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Get the selected voice name for styling
        const selectedVoice = voices.find(v => v.id === voiceId);
        const voiceName = selectedVoice?.name || 'Default';
        
        // Configure utterance based on voice style
        switch (voiceId) {
          case 'professional':
            utterance.rate = 0.9;
            utterance.pitch = 0.8;
            utterance.volume = 0.9;
            break;
          case 'personality':
            utterance.rate = 1.1;
            utterance.pitch = 1.1;
            utterance.volume = 1.0;
            break;
          case 'traditional':
            utterance.rate = 0.8;
            utterance.pitch = 0.7;
            utterance.volume = 0.95;
            break;
          case 'analytical':
            utterance.rate = 0.95;
            utterance.pitch = 0.9;
            utterance.volume = 0.9;
            break;
          case 'energetic':
            utterance.rate = 1.2;
            utterance.pitch = 1.2;
            utterance.volume = 1.0;
            break;
          default:
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.volume = 0.9;
        }
        
        // Try to use a male voice for more authentic golf commentary
        const availableVoices = window.speechSynthesis.getVoices();
        const maleVoice = availableVoices.find(voice => 
          voice.name.includes('Male') || 
          voice.name.includes('David') || 
          voice.name.includes('Alex') ||
          voice.name.includes('Daniel')
        );
        if (maleVoice) {
          utterance.voice = maleVoice;
        }
        
        utterance.onend = () => {
          setPlayingPreview(null);
        };
        
        utterance.onerror = () => {
          setPlayingPreview(null);
          alert(`🎙️ ${voiceName} Commentary:\n\n"${text}"\n\n(Audio preview unavailable)`);
        };
        
        window.speechSynthesis.speak(utterance);
      } else {
        // Fallback for browsers without speech synthesis
        const selectedVoice = voices.find(v => v.id === voiceId);
        alert(`🎙️ ${selectedVoice?.name || 'Voice'} Commentary:\n\n"${text}"\n\n(Audio preview unavailable in this browser)`);
        setTimeout(() => setPlayingPreview(null), 1000);
      }
    } catch (error) {
      console.error('Error generating preview:', error);
      setPlayingPreview(null);
      alert('Error playing voice preview. Please try again.');
    }
  };

  const updateSetting = (key: keyof CommentarySettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const toggleSituation = (situation: string) => {
    setSettings(prev => ({
      ...prev,
      situations: prev.situations.includes(situation)
        ? prev.situations.filter(s => s !== situation)
        : [...prev.situations, situation]
    }));
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
          <div className="flex items-center space-x-3">
            <button onClick={() => navigate('/settings')} className="p-2 hover:bg-gray-100 rounded-full">
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">AI Commentator</h1>
          </div>
        </div>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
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
          <h1 className="text-xl font-bold text-gradient">🎙️ AI Golf Commentator</h1>
        </div>
      </div>

      <div className="px-4 py-4 pb-24">
        {/* Main Toggle */}
        <div className="feed-card p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-lg text-gray-900">Enable AI Commentary</h3>
              <p className="text-sm text-gray-600">Get real-time voice commentary during your rounds</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={settings.isActive}
                onChange={(e) => updateSetting('isActive', e.target.checked)}
                data-testid="toggle-commentary"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
            </label>
          </div>
        </div>

        {/* Voice Selection */}
        <div className="mb-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Choose Your Commentator</h3>
          <div className="space-y-3">
            {voices.map((voice) => (
              <div
                key={voice.id}
                className={`feed-card p-4 cursor-pointer transition-all ${
                  settings.selectedVoice === voice.id 
                    ? 'ring-2 ring-red-500 bg-red-50' 
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => updateSetting('selectedVoice', voice.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <input
                        type="radio"
                        name="voice"
                        value={voice.id}
                        checked={settings.selectedVoice === voice.id}
                        onChange={() => updateSetting('selectedVoice', voice.id)}
                        className="text-red-600 focus:ring-red-500"
                        data-testid={`voice-${voice.id}`}
                      />
                      <h4 className="font-semibold text-gray-900">{voice.name}</h4>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{voice.description}</p>
                    <p className="text-xs text-gray-500 italic">"{voice.preview}"</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      previewVoice(voice.id, voice.preview);
                    }}
                    disabled={playingPreview === voice.id}
                    className={`p-2 rounded-full ${
                      playingPreview === voice.id
                        ? 'bg-red-200 text-red-600'
                        : 'bg-red-500 text-white hover:bg-red-600'
                    }`}
                    data-testid={`preview-${voice.id}`}
                  >
                    {playingPreview === voice.id ? (
                      <div className="animate-spin w-4 h-4 border border-current border-t-transparent rounded-full" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Commentary Frequency */}
        <div className="feed-card p-4 mb-6">
          <h4 className="font-semibold text-gray-900 mb-3">Commentary Frequency</h4>
          <div className="space-y-2">
            {[
              { key: 'low', label: 'Minimal', description: 'Only for exceptional shots' },
              { key: 'moderate', label: 'Balanced', description: 'Good mix of analysis and encouragement' },
              { key: 'high', label: 'Frequent', description: 'Commentary on most shots and situations' }
            ].map((freq) => (
              <label key={freq.key} className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  name="frequency"
                  value={freq.key}
                  checked={settings.frequency === freq.key}
                  onChange={() => updateSetting('frequency', freq.key)}
                  className="text-red-600 focus:ring-red-500"
                  data-testid={`frequency-${freq.key}`}
                />
                <div>
                  <p className="font-medium text-gray-900">{freq.label}</p>
                  <p className="text-sm text-gray-600">{freq.description}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Commentary Volume */}
        <div className="feed-card p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Volume2 className="h-5 w-5 text-red-600" />
              <span className="font-semibold text-gray-900">Commentary Volume</span>
            </div>
            <span className="text-sm text-gray-600">{settings.volume}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={settings.volume}
            onChange={(e) => updateSetting('volume', Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider-red"
            data-testid="volume-slider"
          />
        </div>

        {/* Commentary Types */}
        <div className="feed-card p-4 mb-6">
          <h4 className="font-semibold text-gray-900 mb-3">Commentary Types</h4>
          <div className="space-y-3">
            {[
              { key: 'shot_analysis', label: 'Shot Analysis', description: 'Technical breakdown of your shots' },
              { key: 'course_tips', label: 'Course Strategy', description: 'Advice on course management' },
              { key: 'encouragement', label: 'Encouragement', description: 'Motivational support and confidence' },
              { key: 'rules_help', label: 'Rules Assistance', description: 'Golf rules and penalty explanations' },
              { key: 'equipment_tips', label: 'Club Selection', description: 'Recommendations on club choice' }
            ].map((type) => (
              <div key={type.key} className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{type.label}</p>
                  <p className="text-sm text-gray-600">{type.description}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={settings.situations.includes(type.key)}
                    onChange={() => toggleSituation(type.key)}
                    data-testid={`situation-${type.key}`}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Test Commentary */}
        <div className="feed-card p-4">
          <h4 className="font-semibold text-gray-900 mb-3">Test Your Settings</h4>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => previewVoice(settings.selectedVoice, "Great approach shot! That ball is tracking beautifully toward the pin.")}
              className="p-3 bg-green-100 text-green-800 rounded-lg font-medium hover:bg-green-200 flex items-center justify-center space-x-2"
              data-testid="test-good-shot"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Good Shot</span>
            </button>
            <button
              onClick={() => previewVoice(settings.selectedVoice, "That one got away from us a bit, but no worries! The next shot is a fresh start.")}
              className="p-3 bg-orange-100 text-orange-800 rounded-lg font-medium hover:bg-orange-200 flex items-center justify-center space-x-2"
              data-testid="test-bad-shot"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Recovery</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}