import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Activity, 
  Play,
  Square,
  RotateCcw,
  Eye,
  TrendingUp,
  Zap,
  Target,
  Clock,
  AlertTriangle,
  CheckCircle,
  Brain,
  Video
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { biomechanicsAnalyzer, type BiomechanicsData, type SwingPhase, type BiomechanicsRecommendation } from "@/lib/biomechanicsAnalysis";

export default function BiomechanicsAnalysis() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [captureActive, setCaptureActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<BiomechanicsData | null>(null);
  const [visualization3D, setVisualization3D] = useState<any>(null);
  const [selectedPhase, setSelectedPhase] = useState<SwingPhase['name'] | null>(null);

  const startMotionCapture = async () => {
    setIsProcessing(true);
    
    try {
      const success = await biomechanicsAnalyzer.startMotionCapture();
      
      if (success) {
        setCaptureActive(true);
        toast({
          title: "Motion Capture Active! 📹",
          description: "3D analysis is now tracking your swing biomechanics.",
        });
      } else {
        toast({
          title: "Capture Failed",
          description: "Unable to start motion capture. Check sensors.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error starting motion capture:', error);
      toast({
        title: "Sensor Error",
        description: "Motion capture sensors not responding.",
        variant: "destructive",
      });
    }
    
    setIsProcessing(false);
  };

  const stopMotionCapture = async () => {
    setIsProcessing(true);
    
    try {
      const analysis = await biomechanicsAnalyzer.stopMotionCapture();
      setCurrentAnalysis(analysis);
      setCaptureActive(false);
      
      // Get 3D visualization data
      const visualizationData = biomechanicsAnalyzer.get3DVisualizationData();
      setVisualization3D(visualizationData);
      
      toast({
        title: "Analysis Complete! ✅",
        description: "Your swing has been analyzed in 3D detail.",
      });
    } catch (error) {
      console.error('Error analyzing swing:', error);
      toast({
        title: "Analysis Failed",
        description: "Unable to complete swing analysis.",
        variant: "destructive",
      });
    }
    
    setIsProcessing(false);
  };

  const getPhaseColor = (phase: SwingPhase['name']) => {
    switch (phase) {
      case 'address': return 'bg-gray-100 text-gray-800';
      case 'takeaway': return 'bg-blue-100 text-blue-800';
      case 'backswing': return 'bg-green-100 text-green-800';
      case 'transition': return 'bg-yellow-100 text-yellow-800';
      case 'downswing': return 'bg-orange-100 text-orange-800';
      case 'impact': return 'bg-red-100 text-red-800';
      case 'follow_through': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRecommendationPriorityColor = (priority: BiomechanicsRecommendation['priority']) => {
    switch (priority) {
      case 'high': return 'border-red-200 bg-red-50';
      case 'medium': return 'border-yellow-200 bg-yellow-50';
      case 'low': return 'border-blue-200 bg-blue-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Please Log In</h1>
        <p>You need to be logged in to access Biomechanics Analysis features.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Activity className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Swing Biomechanics</h1>
            <p className="text-muted-foreground">Advanced 3D motion capture and analysis</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {captureActive && (
            <Badge variant="destructive" className="flex items-center gap-1 animate-pulse">
              <Activity className="h-3 w-3" />
              Recording Motion
            </Badge>
          )}
        </div>
      </div>

      <Tabs defaultValue="capture" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="capture">Motion Capture</TabsTrigger>
          <TabsTrigger value="analysis">Swing Analysis</TabsTrigger>
          <TabsTrigger value="3d-view">3D Visualization</TabsTrigger>
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
        </TabsList>

        {/* Motion Capture Tab */}
        <TabsContent value="capture">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Capture Control */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  3D Motion Capture
                  <div className="flex gap-2">
                    {!captureActive ? (
                      <Button
                        onClick={startMotionCapture}
                        disabled={isProcessing}
                        data-testid="button-start-capture"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Start Capture
                      </Button>
                    ) : (
                      <Button
                        onClick={stopMotionCapture}
                        variant="destructive"
                        disabled={isProcessing}
                        data-testid="button-stop-capture"
                      >
                        <Square className="h-4 w-4 mr-2" />
                        Stop & Analyze
                      </Button>
                    )}
                  </div>
                </CardTitle>
                <CardDescription>
                  Record your swing with advanced motion sensors
                </CardDescription>
              </CardHeader>
              <CardContent>
                {captureActive ? (
                  <div className="space-y-4">
                    {/* Real-time sensor status */}
                    <div className="grid grid-cols-2 gap-3">
                      {['Head', 'Shoulders', 'Arms', 'Torso', 'Hips', 'Club'].map((sensor) => (
                        <div key={sensor} className="flex items-center justify-between p-2 bg-muted rounded">
                          <span className="text-sm">{sensor}</span>
                          <div className="flex items-center gap-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            <span className="text-xs text-green-600">Active</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <Alert>
                      <Activity className="h-4 w-4" />
                      <AlertDescription>
                        Motion sensors are tracking your swing. Take your shot when ready, then stop capture for analysis.
                      </AlertDescription>
                    </Alert>
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="mb-2">Ready to capture swing motion</p>
                    <p className="text-sm">Advanced 3D sensors will track every aspect of your swing</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sensor Setup Guide */}
            <Card>
              <CardHeader>
                <CardTitle>Sensor Setup</CardTitle>
                <CardDescription>Ensure proper sensor placement for accurate analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="w-32 h-32 mx-auto mb-4 border-2 border-dashed rounded-lg flex items-center justify-center">
                      <Eye className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">3D Motion Tracking Visualization</p>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Stand in capture zone</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Ensure clear line of sight to sensors</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Take normal setup position</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm">Avoid loose clothing during capture</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Swing Analysis Tab */}
        <TabsContent value="analysis">
          {currentAnalysis ? (
            <div className="space-y-6">
              {/* Overall Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="text-center p-4">
                    <div className="text-2xl font-bold text-primary">{currentAnalysis.overallMetrics.maxClubheadSpeed.toFixed(0)}</div>
                    <div className="text-sm text-muted-foreground">Max Speed (mph)</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="text-center p-4">
                    <div className="text-2xl font-bold text-primary">{currentAnalysis.overallMetrics.tempoRatio.toFixed(1)}:1</div>
                    <div className="text-sm text-muted-foreground">Tempo Ratio</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="text-center p-4">
                    <div className="text-2xl font-bold text-primary">{currentAnalysis.overallMetrics.sequenceEfficiency.toFixed(0)}%</div>
                    <div className="text-sm text-muted-foreground">Sequence Score</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="text-center p-4">
                    <div className="text-2xl font-bold text-primary">{(currentAnalysis.overallMetrics.totalSwingTime / 1000).toFixed(1)}s</div>
                    <div className="text-sm text-muted-foreground">Swing Time</div>
                  </CardContent>
                </Card>
              </div>

              {/* Swing Phases */}
              <Card>
                <CardHeader>
                  <CardTitle>Swing Phase Breakdown</CardTitle>
                  <CardDescription>Detailed analysis of each swing phase</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Phase Timeline */}
                    <div className="relative">
                      <div className="flex gap-1 h-8 rounded-lg overflow-hidden">
                        {currentAnalysis.phases.map((phase, index) => (
                          <div
                            key={index}
                            className={`flex-1 cursor-pointer transition-all ${getPhaseColor(phase.name)} ${
                              selectedPhase === phase.name ? 'ring-2 ring-primary' : ''
                            }`}
                            onClick={() => setSelectedPhase(phase.name)}
                            title={`${phase.name}: ${phase.duration}ms`}
                          />
                        ))}
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>0ms</span>
                        <span>{currentAnalysis.overallMetrics.totalSwingTime}ms</span>
                      </div>
                    </div>

                    {/* Phase Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {currentAnalysis.phases.map((phase, index) => (
                        <div
                          key={index}
                          className={`p-3 border rounded-lg cursor-pointer transition-all ${
                            selectedPhase === phase.name ? 'ring-2 ring-primary' : ''
                          }`}
                          onClick={() => setSelectedPhase(phase.name)}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-xs px-2 py-1 rounded-full capitalize ${getPhaseColor(phase.name)}`}>
                              {phase.name.replace('_', ' ')}
                            </span>
                            <span className="text-xs text-muted-foreground">{phase.duration}ms</span>
                          </div>
                          
                          {phase.keyMetrics.clubheadSpeed && (
                            <div className="text-sm">
                              <span className="text-muted-foreground">Speed: </span>
                              <span className="font-medium">{phase.keyMetrics.clubheadSpeed.toFixed(0)} mph</span>
                            </div>
                          )}
                          
                          {phase.keyMetrics.sequenceScore && (
                            <div className="mt-1">
                              <div className="flex justify-between text-xs mb-1">
                                <span>Sequence</span>
                                <span>{phase.keyMetrics.sequenceScore.toFixed(0)}%</span>
                              </div>
                              <Progress value={phase.keyMetrics.sequenceScore} className="h-1" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Body Segment Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle>Body Segment Analysis</CardTitle>
                  <CardDescription>Individual body segment performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(currentAnalysis.bodySegmentAnalysis).map(([segment, data]) => (
                      <div key={segment} className="p-4 border rounded-lg">
                        <h4 className="font-semibold capitalize mb-3">{segment}</h4>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Efficiency</span>
                            <span>{data.efficiency.toFixed(0)}%</span>
                          </div>
                          <Progress value={data.efficiency} className="h-2" />
                          
                          <div className="flex justify-between text-sm">
                            <span>Power Contribution</span>
                            <span>{data.powerContribution.toFixed(0)}%</span>
                          </div>
                          <Progress value={data.powerContribution} className="h-2" />
                          
                          <div className="flex justify-between text-sm">
                            <span>Stability</span>
                            <span>{data.stabilityScore.toFixed(0)}%</span>
                          </div>
                          <Progress value={data.stabilityScore} className="h-2" />
                        </div>
                        
                        {data.commonIssues.length > 0 && (
                          <div className="mt-3">
                            <h5 className="text-xs font-medium text-muted-foreground mb-1">Issues:</h5>
                            {data.commonIssues.map((issue, index) => (
                              <div key={index} className="flex items-start gap-1 text-xs text-red-600">
                                <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                {issue}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12 text-muted-foreground">
                <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="mb-2">No analysis data available</p>
                <p className="text-sm">Capture a swing to see detailed biomechanics analysis</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* 3D Visualization Tab */}
        <TabsContent value="3d-view">
          {visualization3D ? (
            <Card>
              <CardHeader>
                <CardTitle>3D Swing Visualization</CardTitle>
                <CardDescription>Interactive 3D view of your swing motion</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* 3D Viewer Placeholder */}
                  <div className="h-96 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted">
                    <div className="text-center">
                      <Video className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <p className="font-medium">3D Swing Replay</p>
                      <p className="text-sm text-muted-foreground">Interactive 3D visualization of your swing motion</p>
                      <div className="flex gap-2 mt-4 justify-center">
                        <Button size="sm">
                          <Play className="h-4 w-4 mr-1" />
                          Play
                        </Button>
                        <Button size="sm" variant="outline">
                          <RotateCcw className="h-4 w-4 mr-1" />
                          Reset View
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Swing Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="text-center p-4">
                        <div className="text-lg font-bold text-primary">{visualization3D.swingPlane?.angle || 65}°</div>
                        <div className="text-sm text-muted-foreground">Swing Plane Angle</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="text-center p-4">
                        <div className="text-lg font-bold text-primary">{visualization3D.swingPlane?.consistency || 82}%</div>
                        <div className="text-sm text-muted-foreground">Plane Consistency</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="text-center p-4">
                        <div className="text-lg font-bold text-primary">{visualization3D.impactZone?.clubSpeed || 98}</div>
                        <div className="text-sm text-muted-foreground">Impact Speed</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Club Path Analysis */}
                  <Alert>
                    <Target className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Club Path Analysis:</strong> {visualization3D.impactZone?.clubPath > 0 ? 'In-to-out' : 'Out-to-in'} path of {Math.abs(visualization3D.impactZone?.clubPath || 0).toFixed(1)}°
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-12 text-muted-foreground">
                <Video className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="mb-2">No 3D data available</p>
                <p className="text-sm">Complete a swing capture to see 3D visualization</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations">
          {currentAnalysis?.recommendations ? (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">Biomechanics Recommendations</h3>
              
              {currentAnalysis.recommendations.map((rec, index) => (
                <Card key={index} className={getRecommendationPriorityColor(rec.priority)}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {rec.title}
                      <Badge variant={rec.priority === 'high' ? 'destructive' : rec.priority === 'medium' ? 'default' : 'secondary'}>
                        {rec.priority} priority
                      </Badge>
                    </CardTitle>
                    <CardDescription>{rec.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">Specific Drills:</h4>
                        <div className="space-y-3">
                          {rec.specificDrills.map((drill, drillIndex) => (
                            <div key={drillIndex} className="p-3 bg-white rounded-lg border">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="font-medium">{drill.name}</h5>
                                <Badge variant="outline">{drill.difficulty}</Badge>
                              </div>
                              <p className="text-sm text-muted-foreground mb-2">{drill.description}</p>
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {drill.duration}
                                </span>
                                <span>Equipment: {drill.equipment.join(', ')}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <Alert>
                        <TrendingUp className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Expected Improvement:</strong> {rec.expectedImprovement}
                        </AlertDescription>
                      </Alert>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12 text-muted-foreground">
                <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="mb-2">No recommendations available</p>
                <p className="text-sm">Complete swing analysis to get personalized biomechanics recommendations</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}