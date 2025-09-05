import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, 
  Trophy, 
  Target,
  Crown,
  Play,
  Clock,
  Globe,
  TrendingUp,
  Zap,
  Star,
  Medal,
  Gamepad2
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { multiplayerGolf, type Challenge, type GlobalLeaderboard, type Player } from "@/lib/multiplayerGolf";

export default function MultiplayerGolf() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [availableChallenges, setAvailableChallenges] = useState<Challenge[]>([]);
  const [globalLeaderboards, setGlobalLeaderboards] = useState<GlobalLeaderboard[]>([]);
  const [currentChallenge, setCurrentChallenge] = useState<Challenge | null>(null);
  const [playerStats, setPlayerStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<string>('connecting');

  // Load multiplayer data on component mount
  useEffect(() => {
    loadMultiplayerData();
    
    // Check connection status
    const checkConnection = () => {
      setConnectionStatus(multiplayerGolf.isConnected() ? 'connected' : 'disconnected');
    };
    
    const interval = setInterval(checkConnection, 5000);
    return () => clearInterval(interval);
  }, []);

  // Listen for real-time events
  useEffect(() => {
    const handlePlayerShot = (event: CustomEvent) => {
      toast({
        title: `${event.detail.username} took a shot!`,
        description: `${event.detail.shotData.distance} yards • ${event.detail.shotData.accuracy}% accuracy`,
      });
    };

    const handleLeaderboardUpdate = (event: CustomEvent) => {
      // Update leaderboards with new data
      loadLeaderboards();
    };

    window.addEventListener('playerShot', handlePlayerShot as EventListener);
    window.addEventListener('leaderboardUpdate', handleLeaderboardUpdate as EventListener);

    return () => {
      window.removeEventListener('playerShot', handlePlayerShot as EventListener);
      window.removeEventListener('leaderboardUpdate', handleLeaderboardUpdate as EventListener);
    };
  }, [toast]);

  const loadMultiplayerData = async () => {
    setIsLoading(true);
    
    try {
      const [challenges, leaderboards, stats] = await Promise.all([
        multiplayerGolf.getAvailableChallenges(),
        multiplayerGolf.getGlobalLeaderboards('weekly'),
        multiplayerGolf.getPlayerStats()
      ]);
      
      setAvailableChallenges(challenges);
      setGlobalLeaderboards(leaderboards);
      setPlayerStats(stats);
      setCurrentChallenge(multiplayerGolf.getCurrentChallenge());
    } catch (error) {
      console.error('Error loading multiplayer data:', error);
      toast({
        title: "Loading Error",
        description: "Failed to load multiplayer data. Please try again.",
        variant: "destructive",
      });
    }
    
    setIsLoading(false);
  };

  const loadLeaderboards = async () => {
    try {
      const leaderboards = await multiplayerGolf.getGlobalLeaderboards('weekly');
      setGlobalLeaderboards(leaderboards);
    } catch (error) {
      console.error('Error loading leaderboards:', error);
    }
  };

  const joinChallenge = async (challengeId: string) => {
    const success = await multiplayerGolf.joinChallenge(challengeId);
    
    if (success) {
      setCurrentChallenge(multiplayerGolf.getCurrentChallenge());
      toast({
        title: "Joined Challenge! 🎯",
        description: "You're now competing with players worldwide.",
      });
      
      // Refresh challenges to show updated player count
      const challenges = await multiplayerGolf.getAvailableChallenges();
      setAvailableChallenges(challenges);
    } else {
      toast({
        title: "Join Failed",
        description: "Unable to join challenge. Please try again.",
        variant: "destructive",
      });
    }
  };

  const leaveChallenge = async () => {
    await multiplayerGolf.leaveChallenge();
    setCurrentChallenge(null);
    
    toast({
      title: "Left Challenge",
      description: "You have left the current challenge.",
    });
    
    // Refresh challenges
    const challenges = await multiplayerGolf.getAvailableChallenges();
    setAvailableChallenges(challenges);
  };

  const getDifficultyColor = (difficulty: Challenge['difficulty']) => {
    switch (difficulty) {
      case 'beginner': return 'text-green-500';
      case 'intermediate': return 'text-yellow-500';
      case 'advanced': return 'text-orange-500';
      case 'pro': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getDifficultyBadgeVariant = (difficulty: Challenge['difficulty']) => {
    switch (difficulty) {
      case 'beginner': return 'default';
      case 'intermediate': return 'secondary';
      case 'advanced': return 'destructive';
      case 'pro': return 'outline';
      default: return 'outline';
    }
  };

  const getChallengeIcon = (type: Challenge['type']) => {
    switch (type) {
      case 'distance': return Target;
      case 'accuracy': return Zap;
      case 'skills': return Star;
      case 'course_play': return Globe;
      case 'tournament': return Trophy;
      default: return Gamepad2;
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Please Log In</h1>
        <p>You need to be logged in to access Multiplayer Golf features.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
        <p>Loading multiplayer features...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Multiplayer Golf</h1>
            <p className="text-muted-foreground">Compete with players worldwide</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge 
            variant={connectionStatus === 'connected' ? 'default' : 'destructive'}
            className="flex items-center gap-1"
          >
            <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'}`} />
            {connectionStatus}
          </Badge>
          
          {currentChallenge && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Play className="h-3 w-3" />
              In Challenge: {currentChallenge.name}
            </Badge>
          )}
        </div>
      </div>

      <Tabs defaultValue="challenges" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="challenges">Live Challenges</TabsTrigger>
          <TabsTrigger value="leaderboards">Global Rankings</TabsTrigger>
          <TabsTrigger value="stats">Player Stats</TabsTrigger>
          <TabsTrigger value="live">Live Matches</TabsTrigger>
        </TabsList>

        {/* Live Challenges Tab */}
        <TabsContent value="challenges">
          {currentChallenge ? (
            // Currently in a challenge
            <div className="space-y-6">
              <Alert>
                <Play className="h-4 w-4" />
                <AlertDescription>
                  <strong>Active Challenge: {currentChallenge.name}</strong>
                  <br />
                  {currentChallenge.currentPlayers.length}/{currentChallenge.maxPlayers} players • Prize pool: ${currentChallenge.prizePool}
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Challenge in Progress
                    <Button
                      onClick={leaveChallenge}
                      variant="destructive"
                      size="sm"
                      data-testid="button-leave-challenge"
                    >
                      Leave Challenge
                    </Button>
                  </CardTitle>
                  <CardDescription>{currentChallenge.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-primary">${currentChallenge.prizePool}</div>
                      <div className="text-sm text-muted-foreground">Prize Pool</div>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-primary">{currentChallenge.currentPlayers.length}</div>
                      <div className="text-sm text-muted-foreground">Active Players</div>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-primary">{currentChallenge.duration}</div>
                      <div className="text-sm text-muted-foreground">Minutes Remaining</div>
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <Button 
                      className="w-full" 
                      data-testid="button-practice-shot"
                      onClick={() => {
                        // Simulate taking a shot
                        const shotData = {
                          distance: Math.random() * 50 + 200,
                          accuracy: Math.random() * 40 + 60,
                          clubUsed: '7-Iron',
                          conditions: { wind: 'light', temperature: 72 }
                        };
                        
                        multiplayerGolf.submitChallengeShot(shotData);
                        
                        toast({
                          title: "Shot Submitted! ⚡",
                          description: `${shotData.distance.toFixed(0)} yards • ${shotData.accuracy.toFixed(0)}% accuracy`,
                        });
                      }}
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      Take Practice Shot
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            // Available challenges to join
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-4">Available Challenges</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableChallenges.map((challenge) => {
                    const ChallengeIcon = getChallengeIcon(challenge.type);
                    return (
                      <Card 
                        key={challenge.id}
                        className="hover:shadow-lg transition-all cursor-pointer"
                        data-testid={`card-challenge-${challenge.id}`}
                      >
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <ChallengeIcon className="h-5 w-5 text-primary" />
                            {challenge.name}
                            <Badge 
                              variant={getDifficultyBadgeVariant(challenge.difficulty)}
                              className={getDifficultyColor(challenge.difficulty)}
                            >
                              {challenge.difficulty}
                            </Badge>
                          </CardTitle>
                          <CardDescription>{challenge.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                              <span>Players:</span>
                              <span>{challenge.currentPlayers.length}/{challenge.maxPlayers}</span>
                            </div>
                            
                            <Progress 
                              value={(challenge.currentPlayers.length / challenge.maxPlayers) * 100} 
                              className="h-2" 
                            />
                            
                            <div className="flex justify-between text-sm">
                              <span>Entry Fee:</span>
                              <span>${challenge.entryFee}</span>
                            </div>
                            
                            <div className="flex justify-between text-sm">
                              <span>Prize Pool:</span>
                              <span className="text-primary font-medium">${challenge.prizePool}</span>
                            </div>
                            
                            <div className="flex items-center justify-between text-sm">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Duration:
                              </span>
                              <span>{challenge.duration} min</span>
                            </div>
                          </div>
                          
                          <Button
                            className="w-full mt-4"
                            onClick={() => joinChallenge(challenge.id)}
                            disabled={challenge.currentPlayers.length >= challenge.maxPlayers}
                            data-testid={`button-join-challenge-${challenge.id}`}
                          >
                            {challenge.currentPlayers.length >= challenge.maxPlayers ? 'Challenge Full' : 'Join Challenge'}
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Global Leaderboards Tab */}
        <TabsContent value="leaderboards">
          <div className="space-y-6">
            <h3 className="text-xl font-semibold">Global Rankings</h3>
            
            {globalLeaderboards.map((leaderboard, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-yellow-500" />
                    {leaderboard.category} - {leaderboard.type.replace('_', ' ')}
                  </CardTitle>
                  <CardDescription>
                    Updated {leaderboard.lastUpdated.toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {leaderboard.entries.slice(0, 10).map((entry, rankIndex) => (
                      <div 
                        key={entry.playerId}
                        className={`flex items-center justify-between p-3 rounded-lg ${
                          rankIndex < 3 ? 'bg-gradient-to-r from-yellow-50 to-yellow-100 border border-yellow-200' : 'bg-muted'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            rankIndex === 0 ? 'bg-yellow-500 text-white' :
                            rankIndex === 1 ? 'bg-gray-400 text-white' :
                            rankIndex === 2 ? 'bg-orange-600 text-white' :
                            'bg-muted-foreground text-white'
                          }`}>
                            {entry.rank}
                          </div>
                          
                          <div>
                            <div className="font-medium">{entry.username}</div>
                            <div className="text-sm text-muted-foreground flex items-center gap-2">
                              {entry.country && <span>🏁 {entry.country}</span>}
                              <span>{entry.stats.gamesPlayed} games</span>
                              <span>{(entry.stats.winRate * 100).toFixed(0)}% wins</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="text-lg font-bold text-primary">{entry.score}</div>
                          <div className="text-sm flex items-center gap-1">
                            {entry.change > 0 && (
                              <>
                                <TrendingUp className="h-3 w-3 text-green-500" />
                                <span className="text-green-500">+{entry.change}</span>
                              </>
                            )}
                            {entry.change < 0 && (
                              <>
                                <TrendingUp className="h-3 w-3 text-red-500 transform rotate-180" />
                                <span className="text-red-500">{entry.change}</span>
                              </>
                            )}
                            {entry.change === 0 && (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Player Stats Tab */}
        <TabsContent value="stats">
          {playerStats && (
            <div className="space-y-6">
              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="text-center p-6">
                    <div className="text-3xl font-bold text-primary mb-2">{playerStats.totalWins}</div>
                    <div className="text-sm text-muted-foreground">Total Wins</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="text-center p-6">
                    <div className="text-3xl font-bold text-primary mb-2">{(playerStats.winRate * 100).toFixed(0)}%</div>
                    <div className="text-sm text-muted-foreground">Win Rate</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="text-center p-6">
                    <div className="text-3xl font-bold text-primary mb-2">{playerStats.currentStreak}</div>
                    <div className="text-sm text-muted-foreground">Current Streak</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="text-center p-6">
                    <div className="text-3xl font-bold text-primary mb-2">{playerStats.skillRating}</div>
                    <div className="text-sm text-muted-foreground">Skill Rating</div>
                  </CardContent>
                </Card>
              </div>

              {/* Achievements */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Medal className="h-5 w-5 text-yellow-500" />
                    Achievements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {playerStats.achievements.map((achievement: any, index: number) => (
                      <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                        <Medal className="h-6 w-6 text-yellow-500" />
                        <div>
                          <div className="font-medium">{achievement.name}</div>
                          <div className="text-sm text-muted-foreground">{achievement.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Matches */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Match History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {playerStats.recentMatches.map((match: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <Badge variant={match.result === 'Win' ? 'default' : 'destructive'}>
                            {match.result}
                          </Badge>
                          <span className="text-sm">vs {match.opponent}</span>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">Score: {match.score}</div>
                          <div className="text-sm text-muted-foreground">
                            {match.date.toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Live Matches Tab */}
        <TabsContent value="live">
          <Card>
            <CardHeader>
              <CardTitle>Live Match Features</CardTitle>
              <CardDescription>Real-time golf matches with friends</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <Play className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="mb-2">Live matches coming soon!</p>
                <p className="text-sm">Challenge friends to real-time golf matches</p>
                <Button className="mt-4" disabled>
                  Create Live Match
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}