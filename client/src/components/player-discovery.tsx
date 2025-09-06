import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";

interface NearbyPlayer {
  id: string;
  name: string;
  profileImageUrl?: string;
  handicap: number;
  distance: number;
  availableToday: boolean;
  preferredTime: string;
  location: string;
  golfCourses: string[];
  playingStyle: 'competitive' | 'casual' | 'learning';
  verified: boolean;
}

const mockNearbyPlayers: NearbyPlayer[] = [
  {
    id: "1",
    name: "Mike Johnson",
    profileImageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60",
    handicap: 12,
    distance: 0.8,
    availableToday: true,
    preferredTime: "Morning",
    location: "Pebble Beach",
    golfCourses: ["Pebble Beach", "Spyglass Hill"],
    playingStyle: 'competitive',
    verified: true
  },
  {
    id: "2", 
    name: "Sarah Chen",
    profileImageUrl: "https://images.unsplash.com/photo-1494790108755-2616b612b786?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60",
    handicap: 8,
    distance: 1.2,
    availableToday: true,
    preferredTime: "Afternoon",
    location: "Monterey",
    golfCourses: ["Monterey Peninsula", "Pacific Grove"],
    playingStyle: 'casual',
    verified: true
  },
  {
    id: "3",
    name: "Alex Rodriguez",
    profileImageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60",
    handicap: 18,
    distance: 2.1,
    availableToday: false,
    preferredTime: "Evening",
    location: "Carmel",
    golfCourses: ["Carmel Valley Ranch"],
    playingStyle: 'learning',
    verified: false
  }
];

export default function PlayerDiscovery() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [searchRadius, setSearchRadius] = useState(5);
  const [timeFilter, setTimeFilter] = useState("any");
  const [skillFilter, setSkillFilter] = useState("any");

  // Fetch nearby players from backend
  const { data: nearbyPlayers, isLoading } = useQuery<NearbyPlayer[]>({
    queryKey: ["/api/players/nearby", { radius: searchRadius }],
    retry: false,
  });

  const sendRoundInvite = useMutation({
    mutationFn: async (playerId: string) => {
      await apiRequest("POST", `/api/players/${playerId}/invite`, {});
      return { success: true };
    },
    onSuccess: () => {
      toast({
        title: "Invitation Sent!",
        description: "Your round invitation has been sent to the player.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/players/nearby"] });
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
        description: "Failed to send invitation. Please try again.",
        variant: "destructive",
      });
    },
  });

  const startConversation = useMutation({
    mutationFn: async (playerId: string) => {
      const response = await apiRequest("POST", "/api/conversations", {
        otherUserId: playerId,
      });
      return response;
    },
    onSuccess: (conversation) => {
      navigate(`/messages/${conversation.id}`);
      toast({
        title: "Conversation Started",
        description: "You can now message this player directly.",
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
        description: "Failed to start conversation. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getPlayingStyleColor = (style: string) => {
    switch (style) {
      case 'competitive': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'casual': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'learning': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const playersData = nearbyPlayers || mockNearbyPlayers;
  const filteredPlayers = playersData.filter(player => {
    if (timeFilter !== "any" && player.preferredTime.toLowerCase() !== timeFilter) return false;
    if (skillFilter !== "any") {
      if (skillFilter === "beginner" && player.handicap < 15) return false;
      if (skillFilter === "intermediate" && (player.handicap < 8 || player.handicap > 18)) return false;
      if (skillFilter === "advanced" && player.handicap > 10) return false;
    }
    return player.distance <= searchRadius;
  });

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="player-discovery">
      <div className="p-4">
        <h2 className="text-xl font-bold text-foreground mb-4 flex items-center">
          <i className="fas fa-users text-primary mr-2"></i>
          Find Golf Partners
        </h2>
        
        {/* Search Filters */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Search Radius</label>
            <div className="flex items-center space-x-3">
              <Input
                type="range"
                min="1"
                max="25"
                value={searchRadius}
                onChange={(e) => setSearchRadius(parseInt(e.target.value))}
                className="flex-1"
                data-testid="slider-radius"
              />
              <span className="text-sm text-muted-foreground w-16">{searchRadius} miles</span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Preferred Time</label>
              <Select value={timeFilter} onValueChange={setTimeFilter} data-testid="select-time-filter">
                <SelectTrigger>
                  <SelectValue placeholder="Any time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any time</SelectItem>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="afternoon">Afternoon</SelectItem>
                  <SelectItem value="evening">Evening</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Skill Level</label>
              <Select value={skillFilter} onValueChange={setSkillFilter} data-testid="select-skill-filter">
                <SelectTrigger>
                  <SelectValue placeholder="Any skill" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any skill</SelectItem>
                  <SelectItem value="beginner">Beginner (15+ HCP)</SelectItem>
                  <SelectItem value="intermediate">Intermediate (8-18 HCP)</SelectItem>
                  <SelectItem value="advanced">Advanced (Under 10 HCP)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Quick Filters */}
        <div className="flex space-x-2 mb-6 overflow-x-auto hide-scrollbar">
          <Button 
            variant="outline" 
            size="sm" 
            className="whitespace-nowrap"
            data-testid="filter-available-now"
          >
            <i className="fas fa-clock mr-1"></i>
            Available Now
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="whitespace-nowrap"
            data-testid="filter-verified"
          >
            <i className="fas fa-shield-alt mr-1"></i>
            Verified Players
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="whitespace-nowrap"
            data-testid="filter-nearby-courses"
          >
            <i className="fas fa-map-marker-alt mr-1"></i>
            Nearby Courses
          </Button>
        </div>

        {/* Players List */}
        <div className="space-y-4">
          {filteredPlayers.length === 0 ? (
            <div className="text-center p-8" data-testid="empty-state-players">
              <i className="fas fa-users text-4xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-semibold text-foreground mb-2">No players found</h3>
              <p className="text-muted-foreground">Try adjusting your search filters to find more golf partners.</p>
            </div>
          ) : (
            filteredPlayers.map((player) => (
              <Card key={player.id} className="p-4" data-testid={`player-card-${player.id}`}>
                <div className="flex items-start space-x-4">
                  <div className="relative">
                    <img
                      src={player.profileImageUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"}
                      alt={`${player.name} avatar`}
                      className="w-14 h-14 rounded-full object-cover"
                      data-testid={`avatar-${player.id}`}
                    />
                    {player.verified && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                        <i className="fas fa-check text-white text-xs"></i>
                      </div>
                    )}
                    {player.availableToday && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background"></div>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-foreground" data-testid={`name-${player.id}`}>
                          {player.name}
                        </h3>
                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                          <span data-testid={`distance-${player.id}`}>{player.distance}mi away</span>
                          <span>•</span>
                          <span data-testid={`handicap-${player.id}`}>HCP {player.handicap}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge 
                          className={`text-xs ${getPlayingStyleColor(player.playingStyle)}`}
                          data-testid={`style-${player.id}`}
                        >
                          {player.playingStyle}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="space-y-2 mb-3">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <i className="fas fa-clock mr-2 w-4"></i>
                        <span data-testid={`time-${player.id}`}>Prefers {player.preferredTime.toLowerCase()} rounds</span>
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <i className="fas fa-map-marker-alt mr-2 w-4"></i>
                        <span data-testid={`location-${player.id}`}>{player.location}</span>
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <i className="fas fa-golf-ball mr-2 w-4"></i>
                        <span data-testid={`courses-${player.id}`}>
                          Plays at: {player.golfCourses.slice(0, 2).join(", ")}
                          {player.golfCourses.length > 2 && ` +${player.golfCourses.length - 2} more`}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => sendRoundInvite.mutate(player.id)}
                        disabled={sendRoundInvite.isPending || !player.availableToday}
                        className="flex-1"
                        data-testid={`button-invite-${player.id}`}
                      >
                        <i className="fas fa-paper-plane mr-1"></i>
                        {player.availableToday ? "Invite to Round" : "Not Available"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startConversation.mutate(player.id)}
                        disabled={startConversation.isPending}
                        data-testid={`button-message-${player.id}`}
                      >
                        <i className="fas fa-comment"></i>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        data-testid={`button-view-profile-${player.id}`}
                      >
                        <i className="fas fa-user"></i>
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Create Round Button */}
        <div className="mt-6">
          <Card className="p-4 bg-gradient-to-r from-primary/10 to-accent/10">
            <div className="text-center">
              <h3 className="font-semibold text-foreground mb-2">Host a Round</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Create a round and let others find you instead!
              </p>
              <Button className="w-full" data-testid="button-create-round">
                <i className="fas fa-plus mr-2"></i>
                Create New Round
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}