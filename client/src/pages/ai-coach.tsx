import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, 
  Target, 
  TrendingUp, 
  Play, 
  Square, 
  RotateCcw,
  Zap,
  Award,
  BookOpen,
  CheckCircle,
  Clock,
  MessageSquare
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { aiGolfCoach, type SwingData, type CoachingRecommendation, type SessionAnalysis, type PlayerProfile } from "@/lib/aiCoach";

export default function AICoach() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [sessionActive, setSessionActive] = useState(false);
  const [currentRecommendations, setCurrentRecommendations] = useState<CoachingRecommendation[]>([]);
  const [sessionAnalysis, setSessionAnalysis] = useState<SessionAnalysis | null>(null);
  const [swingCount, setSwingCount] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [playerProfile] = useState<PlayerProfile>({
    handicap: 15,
    averageDistance: {
      'driver': 240,
      '7-iron': 150,
      'wedge': 100
    },
    strengthAreas: ['Short game', 'Course management'],
    improvementAreas: ['Consistency', 'Distance'],
    playingStyle: 'strategic',
    goals: ['Lower handicap to 12', 'Improve driving accuracy']
  });

  const [currentSwing, setCurrentSwing] = useState<SwingData>({
    clubSpeed: 0,
    ballSpeed: 0,
    launchAngle: 0,
    distance: 0,
    accuracy: 0,
    tempo: 0,
    clubPath: 0,
    faceAngle: 0,
    attackAngle: 0,
    spinRate: 0
  });

  // Set up player profile on component mount
  useEffect(() => {
    aiGolfCoach.setPlayerProfile(playerProfile);
  }, [playerProfile]);

  const startCoachingSession = () => {
    setSessionActive(true);
    setSwingCount(0);
    setCurrentRecommendations([]);
    setSessionAnalysis(null);
    
    toast({
      title: "AI Coach Active! 🧠",
      description: "Your personalized golf coach is now analyzing every swing.",
    });
  };

  const endCoachingSession = async () => {
    setSessionActive(false);
    setIsAnalyzing(true);
    
    try {
      const analysis = await aiGolfCoach.generateSessionAnalysis();
      setSessionAnalysis(analysis);
      
      toast({
        title: "Session Complete! ✅",
        description: `Analyzed ${analysis.totalShots} shots. Check your insights below.`,
      });
    } catch (error) {
      console.error('Error generating session analysis:', error);
      toast({
        title: "Analysis Error",
        description: "Failed to generate session insights. Please try again.",
        variant: "destructive",
      });
    }
    
    setIsAnalyzing(false);
  };

  const simulateSwing = async () => {
    // Generate realistic swing data
    const swing: SwingData = {
      clubSpeed: Math.random() * 30 + 85, // 85-115 mph
      ballSpeed: Math.random() * 40 + 120, // 120-160 mph
      launchAngle: Math.random() * 8 + 10, // 10-18 degrees
      distance: Math.random() * 50 + 200, // 200-250 yards
      accuracy: Math.random() * 40 + 60, // 60-100%
      tempo: Math.random() * 0.4 + 1.0, // 1.0-1.4 seconds
      clubPath: (Math.random() - 0.5) * 6, // -3 to +3 degrees
      faceAngle: (Math.random() - 0.5) * 4, // -2 to +2 degrees
      attackAngle: Math.random() * 6 - 1, // -1 to +5 degrees
      spinRate: Math.random() * 1000 + 2000 // 2000-3000 rpm
    };

    setCurrentSwing(swing);
    setSwingCount(prev => prev + 1);
    
    // Add swing to coach analysis
    aiGolfCoach.addSwingData(swing);
    
    // Get real-time coaching
    setIsAnalyzing(true);
    try {
      const recommendations = await aiGolfCoach.getRealtimeCoaching(swing);
      setCurrentRecommendations(recommendations);
    } catch (error) {
      console.error('Error getting realtime coaching:', error);
    }
    setIsAnalyzing(false);

    toast({
      title: "Swing Analyzed! ⚡",
      description: `${swing.distance.toFixed(0)} yards • ${swing.accuracy.toFixed(0)}% accuracy`,
    });
  };

  const progressMetrics = aiGolfCoach.getProgressMetrics();

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Please Log In</h1>
        <p>You need to be logged in to access AI Coach features.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Brain className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">AI Golf Coach</h1>
            <p className="text-muted-foreground">Personalized coaching with real-time skill improvement</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {sessionActive && (
            <Badge variant="secondary" className="flex items-center gap-1 animate-pulse">
              <Brain className="h-3 w-3" />
              Analyzing ({swingCount} swings)
            </Badge>
          )}
        </div>
      </div>

      <Tabs defaultValue="coaching" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="coaching">Live Coaching</TabsTrigger>
          <TabsTrigger value="analysis">Session Analysis</TabsTrigger>
          <TabsTrigger value="progress">Progress Tracking</TabsTrigger>
          <TabsTrigger value="profile">Player Profile</TabsTrigger>
        </TabsList>

        {/* Live Coaching Tab */}
        <TabsContent value="coaching">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Coaching Session Control */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Real-time Coaching
                  <div className="flex gap-2">
                    {!sessionActive ? (
                      <Button
                        onClick={startCoachingSession}
                        data-testid="button-start-coaching"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Start Session
                      </Button>
                    ) : (
                      <Button
                        onClick={endCoachingSession}
                        variant="destructive"
                        disabled={isAnalyzing}
                        data-testid="button-end-coaching"
                      >
                        <Square className="h-4 w-4 mr-2" />
                        End Session
                      </Button>
                    )}
                  </div>
                </CardTitle>
                <CardDescription>
                  AI-powered real-time analysis and coaching recommendations
                </CardDescription>
              </CardHeader>
              <CardContent>
                {sessionActive ? (
                  <div className="space-y-4">
                    {/* Current Swing Display */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-xl font-bold text-primary">{currentSwing.distance.toFixed(0)}</div>
                        <div className="text-sm text-muted-foreground">Distance (yds)</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-xl font-bold text-primary">{currentSwing.accuracy.toFixed(0)}%</div>
                        <div className="text-sm text-muted-foreground">Accuracy</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-xl font-bold text-primary">{currentSwing.clubSpeed.toFixed(1)}</div>
                        <div className="text-sm text-muted-foreground">Club Speed</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-xl font-bold text-primary">{currentSwing.tempo.toFixed(2)}</div>
                        <div className="text-sm text-muted-foreground">Tempo</div>
                      </div>
                    </div>

                    {/* Swing Controls */}
                    <div className="flex gap-2">
                      <Button
                        onClick={simulateSwing}
                        disabled={isAnalyzing}
                        data-testid="button-take-swing"
                      >
                        <Zap className="h-4 w-4 mr-2" />
                        Take Swing
                      </Button>
                      
                      <Button
                        onClick={() => {
                          setCurrentRecommendations([]);
                          setCurrentSwing({
                            clubSpeed: 0, ballSpeed: 0, launchAngle: 0, distance: 0,
                            accuracy: 0, tempo: 0, clubPath: 0, faceAngle: 0,
                            attackAngle: 0, spinRate: 0
                          });
                        }}
                        variant="outline"
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Reset
                      </Button>
                    </div>

                    {/* Analysis Status */}
                    {isAnalyzing && (
                      <Alert>
                        <Brain className="h-4 w-4" />
                        <AlertDescription>
                          AI Coach is analyzing your swing pattern and generating recommendations...
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="mb-2">Ready to start coaching</p>
                    <p className="text-sm">Click "Start Session" to begin personalized AI coaching</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Real-time Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle>Live Recommendations</CardTitle>
                <CardDescription>AI coaching insights from your recent swings</CardDescription>
              </CardHeader>
              <CardContent>
                {currentRecommendations.length > 0 ? (
                  <div className="space-y-4">
                    {currentRecommendations.map((rec, index) => (
                      <div key={index} className={`p-4 border rounded-lg ${
                        rec.priority === 'high' ? 'border-red-200 bg-red-50' :
                        rec.priority === 'medium' ? 'border-yellow-200 bg-yellow-50' :
                        'border-blue-200 bg-blue-50'
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-sm">{rec.title}</h3>
                          <Badge variant={
                            rec.priority === 'high' ? 'destructive' :
                            rec.priority === 'medium' ? 'default' : 'secondary'
                          } className="text-xs">
                            {rec.priority}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{rec.description}</p>
                        
                        <div className="space-y-2">
                          <h4 className="text-xs font-medium text-muted-foreground">ACTION ITEMS:</h4>
                          <ul className="space-y-1">
                            {rec.actionItems.map((item, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs">
                                <CheckCircle className="h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                        
                        <div className="flex justify-between mt-3 text-xs text-muted-foreground">
                          <span>{rec.expectedImprovement}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {rec.timeframe}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="mb-2">No recommendations yet</p>
                    <p className="text-sm">Take some swings to get AI coaching insights</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Session Analysis Tab */}
        <TabsContent value="analysis">
          <Card>
            <CardHeader>
              <CardTitle>Session Analysis</CardTitle>
              <CardDescription>Comprehensive insights from your practice session</CardDescription>
            </CardHeader>
            <CardContent>
              {sessionAnalysis ? (
                <div className="space-y-6">
                  {/* Session Overview */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-muted rounded-lg">
                      <div className="text-2xl font-bold text-primary">{sessionAnalysis.totalShots}</div>
                      <div className="text-sm text-muted-foreground">Total Shots</div>
                    </div>
                    <div className="text-center p-3 bg-muted rounded-lg">
                      <div className="text-2xl font-bold text-primary">{sessionAnalysis.averageAccuracy.toFixed(0)}%</div>
                      <div className="text-sm text-muted-foreground">Avg Accuracy</div>
                    </div>
                    <div className="text-center p-3 bg-muted rounded-lg">
                      <div className="text-2xl font-bold text-primary">{sessionAnalysis.consistencyScore.toFixed(0)}%</div>
                      <div className="text-sm text-muted-foreground">Consistency</div>
                    </div>
                    <div className="text-center p-3 bg-muted rounded-lg">
                      <div className={`text-2xl font-bold ${
                        sessionAnalysis.improvementTrend === 'improving' ? 'text-green-500' :
                        sessionAnalysis.improvementTrend === 'declining' ? 'text-red-500' :
                        'text-yellow-500'
                      }`}>
                        {sessionAnalysis.improvementTrend === 'improving' ? '↗️' :
                         sessionAnalysis.improvementTrend === 'declining' ? '↘️' : '→'}
                      </div>
                      <div className="text-sm text-muted-foreground">Trend</div>
                    </div>
                  </div>

                  {/* Key Insights */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Key Insights</h3>
                    <div className="space-y-2">
                      {sessionAnalysis.keyInsights.map((insight, index) => (
                        <Alert key={index}>
                          <TrendingUp className="h-4 w-4" />
                          <AlertDescription>{insight}</AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Practice Recommendations</h3>
                    <div className="grid gap-4">
                      {sessionAnalysis.recommendations.map((rec, index) => (
                        <div key={index} className="p-4 border rounded-lg">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-semibold">{rec.title}</h4>
                            <Badge variant="outline">{rec.category.replace('_', ' ')}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">{rec.description}</p>
                          
                          <div className="space-y-2">
                            <h5 className="text-sm font-medium">Action Plan:</h5>
                            <ul className="space-y-1 ml-4">
                              {rec.actionItems.map((item, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                  <span className="text-primary">•</span>
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                          
                          <div className="mt-3 pt-3 border-t flex justify-between text-sm text-muted-foreground">
                            <span>{rec.expectedImprovement}</span>
                            <span>{rec.timeframe}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="mb-2">No session analysis available</p>
                  <p className="text-sm">Complete a coaching session to see detailed analysis</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Progress Tracking Tab */}
        <TabsContent value="progress">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Trends</CardTitle>
                <CardDescription>Your improvement over recent sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Accuracy Trend */}
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Accuracy Trend</span>
                      <span className="text-green-500">+12% this week</span>
                    </div>
                    <Progress value={75} className="h-2" />
                  </div>

                  {/* Consistency Trend */}
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Consistency</span>
                      <span className="text-blue-500">Stable</span>
                    </div>
                    <Progress value={68} className="h-2" />
                  </div>

                  {/* Distance Trend */}
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Distance Control</span>
                      <span className="text-yellow-500">+5% this week</span>
                    </div>
                    <Progress value={82} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Achievement Stats</CardTitle>
                <CardDescription>Your golf improvement milestones</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Award className="h-5 w-5 text-yellow-500" />
                      <span className="text-sm">Sessions Completed</span>
                    </div>
                    <Badge variant="secondary">{progressMetrics.sessionsPlayed}</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Target className="h-5 w-5 text-blue-500" />
                      <span className="text-sm">Best Accuracy</span>
                    </div>
                    <Badge variant="secondary">
                      {Math.max(...progressMetrics.accuracyTrend).toFixed(0)}%
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <TrendingUp className="h-5 w-5 text-green-500" />
                      <span className="text-sm">Improvement Streak</span>
                    </div>
                    <Badge variant="secondary">5 sessions</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Player Profile Tab */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Player Profile</CardTitle>
              <CardDescription>Your golfing profile and preferences for AI coaching</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Current Handicap</label>
                    <div className="text-2xl font-bold text-primary">{playerProfile.handicap}</div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Playing Style</label>
                    <Badge variant="outline" className="mt-1">{playerProfile.playingStyle}</Badge>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Strength Areas</label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {playerProfile.strengthAreas.map((area, index) => (
                        <Badge key={index} variant="secondary">{area}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Improvement Areas</label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {playerProfile.improvementAreas.map((area, index) => (
                        <Badge key={index} variant="destructive">{area}</Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Goals</label>
                    <div className="space-y-2 mt-2">
                      {playerProfile.goals.map((goal, index) => (
                        <div key={index} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          {goal}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}