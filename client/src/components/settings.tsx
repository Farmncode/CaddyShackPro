import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  handicap?: number;
  membershipTier?: string;
}

interface VoiceOption {
  voice_id: string;
  name: string;
  description: string;
  category: string;
}

export default function Settings() {
  const { toast } = useToast();
  const { user, isLoading } = useAuth() as { user: User | null; isLoading: boolean };

  // Fetch available commentator voices
  const { data: voices = [], isLoading: voicesLoading } = useQuery<VoiceOption[]>({
    queryKey: ['/api/voices/commentators'],
    enabled: !!user,
  });

  const handleVoicePreview = async (voiceId: string, voiceName: string) => {
    try {
      const response = await fetch('/api/voices/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voiceId, voiceStyle: voiceName })
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audio.play();
        
        toast({
          title: "Voice Preview",
          description: `Playing ${voiceName} sample...`,
        });
      } else {
        throw new Error('Failed to generate preview');
      }
    } catch (error) {
      console.error('Voice preview error:', error);
      toast({
        title: "Preview Error",
        description: "Unable to play voice sample. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSignOut = () => {
    toast({
      title: "Signing out",
      description: "You will be redirected to the login page...",
    });
    setTimeout(() => {
      window.location.href = "/api/logout";
    }, 1000);
  };

  useEffect(() => {
    if (!isLoading && !user) {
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
  }, [user, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20 p-4">
        <h2 className="text-xl font-bold text-foreground mb-6">Settings</h2>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="p-4">
              <div className="space-y-3">
                <div className="w-32 h-4 bg-muted rounded animate-pulse" />
                <div className="w-48 h-3 bg-muted rounded animate-pulse" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="settings">
      <div className="p-4">
        <h2 className="text-xl font-bold text-foreground mb-6">Settings</h2>

        {/* Profile Section */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center space-x-4 mb-4">
              <img
                src={user.profileImageUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80"}
                alt="Profile avatar"
                className="w-16 h-16 rounded-full object-cover"
                data-testid="user-avatar"
              />
              <div>
                <h3 className="font-semibold text-foreground" data-testid="user-name">
                  {user.firstName && user.lastName 
                    ? `${user.firstName} ${user.lastName}`
                    : user.email || "Golf Player"
                  }
                </h3>
                <div className="text-sm text-muted-foreground" data-testid="user-handicap">
                  Handicap: {user.handicap || "Not set"}
                </div>
                <div className="text-xs text-accent" data-testid="user-membership">
                  {user.membershipTier === "pro" ? "Pro Member" : "Standard Member"}
                </div>
              </div>
            </div>
            <Button variant="outline" className="w-full" data-testid="button-edit-profile">
              Edit Profile
            </Button>
          </CardContent>
        </Card>

        {/* Subscription Status */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-foreground">Subscription</h3>
              <span className="text-xs bg-accent text-accent-foreground px-2 py-1 rounded-full">
                Active
              </span>
            </div>
            <div className="text-sm text-muted-foreground mb-3" data-testid="subscription-plan">
              CaddyShack Pro - $4.99/month
            </div>
            <div className="text-xs text-muted-foreground mb-3" data-testid="next-billing">
              Next billing: {new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()}
            </div>
            <Button variant="ghost" className="text-accent p-0" data-testid="button-manage-subscription">
              Manage Subscription
            </Button>
          </CardContent>
        </Card>

        {/* AI Caddy Settings */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>AI Caddy Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm text-foreground mb-2">Coaching Style</label>
              <Select defaultValue="encouraging" data-testid="select-coaching-style">
                <SelectTrigger>
                  <SelectValue placeholder="Select coaching style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="encouraging">Encouraging</SelectItem>
                  <SelectItem value="analytical">Analytical</SelectItem>
                  <SelectItem value="direct">Direct</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-foreground">Voice Assistant</span>
                <div className="text-xs text-muted-foreground">Enable voice commands</div>
              </div>
              <Switch defaultChecked data-testid="switch-voice-assistant" />
            </div>
          </CardContent>
        </Card>

        {/* Commentator Mode */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Commentator Mode</CardTitle>
          </CardHeader>
          <CardContent>
            <div>
              <label className="block text-sm text-foreground mb-2">Professional Announcer Voices</label>
              {voicesLoading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="p-3 border border-border rounded-lg">
                      <div className="w-32 h-4 bg-muted rounded animate-pulse mb-2" />
                      <div className="w-48 h-3 bg-muted rounded animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {voices.map((voice, index) => (
                    <div
                      key={voice.voice_id}
                      className={`flex items-center justify-between p-3 border border-border rounded-lg cursor-pointer ${
                        index === 0 ? "bg-primary/10 border-primary" : ""
                      }`}
                      data-testid={`voice-option-${voice.voice_id}`}
                    >
                      <div>
                        <div className="text-sm font-medium text-foreground">{voice.name}</div>
                        <div className="text-xs text-muted-foreground">{voice.description}</div>
                        <div className="text-xs text-accent mt-1 capitalize">{voice.category}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {index === 0 ? (
                          <div className="flex items-center text-primary">
                            <span className="text-xs mr-1">Selected</span>
                            <i className="fas fa-check"></i>
                          </div>
                        ) : (
                          <Button variant="ghost" size="sm" data-testid={`button-select-${voice.voice_id}`}>
                            Select
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleVoicePreview(voice.voice_id, voice.name)}
                          data-testid={`button-preview-${voice.voice_id}`}
                        >
                          Preview
                        </Button>
                      </div>
                    </div>
                  ))}
                  {voices.length === 0 && (
                    <div className="text-center text-muted-foreground py-4">
                      No professional voices available. Check your connection.
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* App Settings */}
        <div className="space-y-3">
          <div className="flex items-center justify-between py-3 border-b border-border">
            <span className="text-foreground">Notifications</span>
            <i className="fas fa-chevron-right text-muted-foreground"></i>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-border">
            <span className="text-foreground">Privacy Settings</span>
            <i className="fas fa-chevron-right text-muted-foreground"></i>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-border">
            <span className="text-foreground">Help & Support</span>
            <i className="fas fa-chevron-right text-muted-foreground"></i>
          </div>
          <Button
            variant="ghost"
            className="w-full py-3 text-red-500 font-medium justify-start"
            onClick={handleSignOut}
            data-testid="button-sign-out"
          >
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}
