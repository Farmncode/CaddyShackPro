import React, { useState, useEffect } from 'react';
import { ArrowLeft, User, Bell, Shield, Palette, Volume2, Bluetooth, Wifi, Camera, Mic, MapPin, Battery, HelpCircle, LogOut, ChevronRight, Moon, Sun } from 'lucide-react';
import { useLocation } from 'wouter';
import { useTheme } from '@/hooks/useTheme';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";

interface SettingItem {
  id: string;
  label: string;
  description?: string;
  type: 'toggle' | 'select' | 'action' | 'navigation';
  value?: boolean | string;
  options?: string[];
  icon: React.ReactNode;
  action?: () => void;
}

export default function Settings() {
  const [, navigate] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch user settings from backend
  const { data: userSettings, isLoading } = useQuery({
    queryKey: ["/api/user/settings"],
    retry: false,
  });

  // Default settings merged with user settings
  const settings: Record<string, boolean | string> = {
    notifications: true,
    voiceCommentary: true,
    ballTracking: true,
    gpsLocation: true,
    bluetoothConnection: false,
    wifiConnection: true,
    cameraAccess: true,
    microphoneAccess: true,
    batteryOptimization: true,
    autoBackup: true,
    darkMode: theme === 'dark',
    units: 'imperial',
    language: 'english',
    commentaryStyle: 'professional',
    voiceVolume: 'medium',
    ...(userSettings || {}), // Override with user's saved settings if available
  };

  // Mutation to save settings
  const updateSettingsMutation = useMutation({
    mutationFn: async (settingData: Record<string, boolean | string>) => {
      await apiRequest("PATCH", "/api/user/settings", settingData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/settings"] });
      toast({
        title: "Settings Saved",
        description: "Your preferences have been updated.",
      });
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
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateSetting = (key: string, value: boolean | string) => {
    // Update settings in database
    updateSettingsMutation.mutate({ [key]: value });
  };

  const settingsSections = [
    {
      title: 'Account',
      items: [
        {
          id: 'profile',
          label: 'Profile Settings',
          description: 'Manage your profile information',
          type: 'navigation' as const,
          icon: <User className="h-5 w-5" />,
          action: () => navigate('/profile')
        },
        {
          id: 'logout',
          label: 'Sign Out',
          description: 'Sign out of your account',
          type: 'action' as const,
          icon: <LogOut className="h-5 w-5 text-red-500" />,
          action: () => window.location.href = '/api/logout'
        }
      ]
    },
    {
      title: 'Notifications & Sound',
      items: [
        {
          id: 'notifications',
          label: 'Push Notifications',
          description: 'Receive updates about rounds and friends',
          type: 'toggle' as const,
          value: settings.notifications,
          icon: <Bell className="h-5 w-5" />
        },
        {
          id: 'voiceCommentary',
          label: 'AI Voice Commentary',
          description: 'Enable AI caddy voice assistance',
          type: 'toggle' as const,
          value: settings.voiceCommentary,
          icon: <Volume2 className="h-5 w-5" />
        },
        {
          id: 'commentaryStyle',
          label: 'Commentary Style',
          description: 'Choose your preferred voice style',
          type: 'select' as const,
          value: settings.commentaryStyle,
          options: ['Professional', 'Casual', 'Energetic', 'Classic'],
          icon: <Mic className="h-5 w-5" />
        },
        {
          id: 'voiceVolume',
          label: 'Voice Volume',
          description: 'Adjust commentary volume level',
          type: 'select' as const,
          value: settings.voiceVolume,
          options: ['Low', 'Medium', 'High'],
          icon: <Volume2 className="h-5 w-5" />
        }
      ]
    },
    {
      title: 'Golf Features',
      items: [
        {
          id: 'ballTracking',
          label: 'Ball Tracking',
          description: 'Enable real-time ball tracking technology',
          type: 'toggle' as const,
          value: settings.ballTracking,
          icon: <Camera className="h-5 w-5" />
        },
        {
          id: 'gpsLocation',
          label: 'GPS Location',
          description: 'Use GPS for course mapping and distances',
          type: 'toggle' as const,
          value: settings.gpsLocation,
          icon: <MapPin className="h-5 w-5" />
        },
        {
          id: 'autoBackup',
          label: 'Auto-Save Scorecards',
          description: 'Automatically backup your round data',
          type: 'toggle' as const,
          value: settings.autoBackup,
          icon: <Shield className="h-5 w-5" />
        },
        {
          id: 'units',
          label: 'Distance Units',
          description: 'Choose measurement system',
          type: 'select' as const,
          value: settings.units,
          options: ['Imperial (yards)', 'Metric (meters)'],
          icon: <MapPin className="h-5 w-5" />
        }
      ]
    },
    {
      title: 'Device & Connectivity',
      items: [
        {
          id: 'bluetoothConnection',
          label: 'Bluetooth',
          description: 'Connect to golf devices and wearables',
          type: 'toggle' as const,
          value: settings.bluetoothConnection,
          icon: <Bluetooth className="h-5 w-5" />
        },
        {
          id: 'wifiConnection',
          label: 'Wi-Fi Data Sync',
          description: 'Sync data when connected to Wi-Fi',
          type: 'toggle' as const,
          value: settings.wifiConnection,
          icon: <Wifi className="h-5 w-5" />
        },
        {
          id: 'cameraAccess',
          label: 'Camera Access',
          description: 'Allow camera for shot analysis',
          type: 'toggle' as const,
          value: settings.cameraAccess,
          icon: <Camera className="h-5 w-5" />
        },
        {
          id: 'microphoneAccess',
          label: 'Microphone Access',
          description: 'Enable voice commands and notes',
          type: 'toggle' as const,
          value: settings.microphoneAccess,
          icon: <Mic className="h-5 w-5" />
        },
        {
          id: 'batteryOptimization',
          label: 'Battery Optimization',
          description: 'Optimize battery usage during rounds',
          type: 'toggle' as const,
          value: settings.batteryOptimization,
          icon: <Battery className="h-5 w-5" />
        }
      ]
    },
    {
      title: 'Appearance',
      items: [
        {
          id: 'darkMode',
          label: 'Dark Mode',
          description: 'Use dark theme for better visibility',
          type: 'toggle' as const,
          value: theme === 'dark',
          icon: theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />,
          action: () => {
            toggleTheme();
            updateSetting('darkMode', theme !== 'dark');
          }
        },
        {
          id: 'language',
          label: 'Language',
          description: 'Choose your preferred language',
          type: 'select' as const,
          value: settings.language,
          options: ['English', 'Spanish', 'French', 'German', 'Japanese'],
          icon: <User className="h-5 w-5" />
        },
        {
          id: 'commentator',
          label: 'AI Golf Commentator',
          description: 'Configure voice commentary and different commentator styles',
          type: 'navigation' as const,
          icon: <Mic className="h-5 w-5" />,
          action: () => navigate('/commentator-settings')
        }
      ]
    },
    {
      title: 'Support',
      items: [
        {
          id: 'help',
          label: 'Help & Support',
          description: 'Get help and contact support',
          type: 'navigation' as const,
          icon: <HelpCircle className="h-5 w-5" />,
          action: () => console.log('Opening help')
        }
      ]
    }
  ];

  const renderSettingItem = (item: SettingItem) => {
    return (
      <div key={item.id} className="flex items-center justify-between py-3 px-4 border-b border-gray-100 last:border-b-0">
        <div className="flex items-center space-x-3 flex-1">
          {item.icon}
          <div className="flex-1">
            <div className="font-medium text-gray-900">{item.label}</div>
            {item.description && (
              <div className="text-sm text-gray-500">{item.description}</div>
            )}
          </div>
        </div>
        
        <div className="ml-3">
          {item.type === 'toggle' && (
            <button
              onClick={() => updateSetting(item.id, !settings[item.id])}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings[item.id] ? 'bg-blue-500' : 'bg-gray-300'
              }`}
              data-testid={`toggle-${item.id}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings[item.id] ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          )}
          
          {item.type === 'select' && (
            <select
              value={settings[item.id] as string}
              onChange={(e) => updateSetting(item.id, e.target.value.toLowerCase())}
              className="text-sm border border-gray-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              data-testid={`select-${item.id}`}
            >
              {item.options?.map(option => (
                <option key={option} value={option.toLowerCase()}>
                  {option}
                </option>
              ))}
            </select>
          )}
          
          {(item.type === 'navigation' || item.type === 'action') && (
            <button
              onClick={item.action}
              className="p-1 hover:bg-gray-100 rounded-full"
              data-testid={`button-${item.id}`}
            >
              <ChevronRight className="h-5 w-5 text-gray-400" />
            </button>
          )}
        </div>
      </div>
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-gray-100 rounded-full"
              data-testid="button-back"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">CaddyShack Settings</h1>
          </div>
        </div>

        {/* Loading skeleton */}
        <div className="pb-24">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="mb-6">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <div className="h-4 bg-gray-300 rounded animate-pulse w-24"></div>
              </div>
              <div className="bg-white">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="flex items-center justify-between py-3 px-4 border-b border-gray-100 last:border-b-0">
                    <div className="flex items-center space-x-3 flex-1">
                      <div className="w-5 h-5 bg-gray-300 rounded animate-pulse"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-300 rounded animate-pulse w-32 mb-1"></div>
                        <div className="h-3 bg-gray-300 rounded animate-pulse w-48"></div>
                      </div>
                    </div>
                    <div className="w-8 h-4 bg-gray-300 rounded animate-pulse"></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen" data-testid="settings-page">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/')}
            className="p-2 hover:bg-gray-100 rounded-full"
            data-testid="button-back"
          >
            <ArrowLeft className="h-6 w-6 text-gray-700" />
          </button>
          <h1 className="text-xl font-bold text-gradient">CaddyShack Settings</h1>
          {updateSettingsMutation.isPending && (
            <div className="ml-auto">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
            </div>
          )}
        </div>
      </div>

      <div className="pb-24">
        {settingsSections.map((section) => (
          <div key={section.title} className="mb-6">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                {section.title}
              </h2>
            </div>
            <div className="bg-white">
              {section.items.map(renderSettingItem)}
            </div>
          </div>
        ))}
        
        {/* App Info */}
        <div className="px-4 py-6 text-center text-gray-500">
          <div className="text-sm mb-2">CaddyShack Golf AI</div>
          <div className="text-xs">Version 1.0.0</div>
          <div className="text-xs mt-2">© 2025 CaddyShack. All rights reserved.</div>
        </div>
      </div>
    </div>
  );
}