import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { 
  Target, 
  TrendingUp, 
  BarChart3, 
  Crosshair, 
  Timer, 
  Zap,
  Eye,
  GitCompare,
  Trophy,
  Settings,
  Brain,
  Gauge
} from 'lucide-react';

interface ShotComparisonData {
  shot1: any;
  shot2: any;
  differences: {
    ballSpeed: number;
    launchAngle: number;
    distance: number;
    accuracy: number;
  };
  recommendation: string;
}

interface PressureScenario {
  name: string;
  description: string;
  target: number;
  pressure_level: number;
  success_criteria: string;
}

export function ShotAnalysisHub({ 
  shotHistory, 
  currentShot, 
  onScenarioSelect,
  onComparisonSelect 
}: {
  shotHistory: any[];
  currentShot: any;
  onScenarioSelect: (scenario: string) => void;
  onComparisonSelect: (shots: any[]) => void;
}) {
  const [activeTab, setActiveTab] = useState('dispersion');
  const [selectedShots, setSelectedShots] = useState<any[]>([]);
  const [pressureMode, setPressureMode] = useState(false);
  const [replayMode, setReplayMode] = useState(false);
  
  // Shot Dispersion Analysis
  const analyzeShotDispersion = useCallback(() => {
    if (shotHistory.length < 5) return null;
    
    const recentShots = shotHistory.slice(-20); // Last 20 shots
    
    // Calculate center point
    const avgDistance = recentShots.reduce((sum, shot) => sum + shot.distance, 0) / recentShots.length;
    const avgLateral = recentShots.reduce((sum, shot) => sum + (shot.lateral || 0), 0) / recentShots.length;
    
    // Calculate dispersion radius
    const dispersions = recentShots.map(shot => 
      Math.sqrt(Math.pow(shot.distance - avgDistance, 2) + Math.pow((shot.lateral || 0) - avgLateral, 2))
    );
    const avgDispersion = dispersions.reduce((sum, d) => sum + d, 0) / dispersions.length;
    
    // Consistency score
    const consistency = Math.max(0, 100 - avgDispersion * 1.5);
    
    // Pattern analysis
    const pattern = avgDispersion < 15 ? 'Excellent' : 
                   avgDispersion < 25 ? 'Good' : 
                   avgDispersion < 35 ? 'Fair' : 'Needs Work';
    
    return {
      avgDistance,
      avgLateral,
      avgDispersion,
      consistency,
      pattern,
      shots: recentShots
    };
  }, [shotHistory]);
  
  // Pressure Scenarios
  const pressureScenarios: PressureScenario[] = [
    {
      name: 'Sunday Back Nine',
      description: 'Final round pressure with leaderboard position on the line',
      target: 200,
      pressure_level: 9,
      success_criteria: 'Hit fairway within 20 yards of target'
    },
    {
      name: 'Match Play Closer',
      description: 'Must hit green to stay alive in match',
      target: 150,
      pressure_level: 8,
      success_criteria: 'Hit green or get up-and-down'
    },
    {
      name: 'Course Record Attempt',
      description: 'Need birdie to break course record',
      target: 175,
      pressure_level: 7,
      success_criteria: 'Hit within 15 feet of pin'
    },
    {
      name: 'Club Championship',
      description: 'Opening drive in club championship',
      target: 280,
      pressure_level: 6,
      success_criteria: 'Find fairway for scoring opportunity'
    }
  ];
  
  // Shot Clustering Analysis
  const analyzeShots = useCallback(() => {
    const clusters = {
      excellent: shotHistory.filter(s => s.accuracy > 90),
      good: shotHistory.filter(s => s.accuracy > 75 && s.accuracy <= 90),
      average: shotHistory.filter(s => s.accuracy > 60 && s.accuracy <= 75),
      poor: shotHistory.filter(s => s.accuracy <= 60)
    };
    
    return {
      excellent: { count: clusters.excellent.length, percentage: (clusters.excellent.length / shotHistory.length) * 100 },
      good: { count: clusters.good.length, percentage: (clusters.good.length / shotHistory.length) * 100 },
      average: { count: clusters.average.length, percentage: (clusters.average.length / shotHistory.length) * 100 },
      poor: { count: clusters.poor.length, percentage: (clusters.poor.length / shotHistory.length) * 100 }
    };
  }, [shotHistory]);
  
  const dispersionData = analyzeShotDispersion();
  const clusterData = analyzeShots();
  
  const handleShotSelect = (shot: any) => {
    if (selectedShots.includes(shot)) {
      setSelectedShots(prev => prev.filter(s => s !== shot));
    } else if (selectedShots.length < 2) {
      setSelectedShots(prev => [...prev, shot]);
    }
  };
  
  const compareSelectedShots = () => {
    if (selectedShots.length !== 2) return;
    
    const [shot1, shot2] = selectedShots;
    const comparison: ShotComparisonData = {
      shot1,
      shot2,
      differences: {
        ballSpeed: shot2.ballSpeed - shot1.ballSpeed,
        launchAngle: shot2.launchAngle - shot1.launchAngle,
        distance: shot2.distance - shot1.distance,
        accuracy: shot2.accuracy - shot1.accuracy
      },
      recommendation: generateComparisonRecommendation(shot1, shot2)
    };
    
    onComparisonSelect(selectedShots);
  };
  
  const generateComparisonRecommendation = (shot1: any, shot2: any): string => {
    const ballSpeedDiff = shot2.ballSpeed - shot1.ballSpeed;
    const angleDiff = shot2.launchAngle - shot1.launchAngle;
    const distanceDiff = shot2.distance - shot1.distance;
    
    if (Math.abs(ballSpeedDiff) > 5) {
      return ballSpeedDiff > 0 ? 
        `Shot 2 had ${ballSpeedDiff.toFixed(1)} mph more ball speed - focus on swing tempo and center contact` :
        `Shot 1 had better ball speed - maintain that swing rhythm`;
    }
    
    if (Math.abs(angleDiff) > 2) {
      return angleDiff > 0 ?
        `Shot 2 launched ${angleDiff.toFixed(1)}° higher - check ball position and angle of attack` :
        `Shot 1 had better launch angle - replicate that setup`;
    }
    
    return 'Both shots show consistent fundamentals - maintain current technique';
  };
  
  return (
    <div className="space-y-4">
      {/* Navigation Tabs */}
      <div className="flex space-x-2 overflow-x-auto">
        {[
          { id: 'dispersion', label: 'Shot Pattern', icon: Target },
          { id: 'clusters', label: 'Performance', icon: BarChart3 },
          { id: 'comparison', label: 'Compare', icon: GitCompare },
          { id: 'pressure', label: 'Pressure', icon: Timer },
          { id: 'replay', label: 'Replay', icon: Eye }
        ].map(tab => (
          <Button
            key={tab.id}
            size="sm"
            variant={activeTab === tab.id ? 'default' : 'outline'}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center space-x-1"
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </Button>
        ))}
      </div>
      
      {/* Shot Dispersion Analysis */}
      {activeTab === 'dispersion' && dispersionData && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <Target className="h-5 w-5 text-green-600" />
              <span>Shot Dispersion Analysis</span>
              <Badge variant="outline" className="bg-green-100 text-green-800">
                {dispersionData.pattern}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {dispersionData.avgDistance.toFixed(0)}y
                </div>
                <div className="text-xs text-gray-600">Avg Distance</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  ±{dispersionData.avgDispersion.toFixed(1)}y
                </div>
                <div className="text-xs text-gray-600">Dispersion</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {dispersionData.consistency.toFixed(0)}%
                </div>
                <div className="text-xs text-gray-600">Consistency</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {dispersionData.shots.length}
                </div>
                <div className="text-xs text-gray-600">Shots</div>
              </div>
            </div>
            
            {/* Dispersion Heat Map Visualization */}
            <div className="relative bg-green-100 rounded-lg p-4 h-32">
              <div className="text-xs text-center mb-2 font-medium">Shot Pattern (Last 20 Shots)</div>
              <div className="relative h-20">
                {dispersionData.shots.map((shot, index) => {
                  const x = ((shot.distance - dispersionData.avgDistance + 50) / 100) * 100;
                  const y = (((shot.lateral || 0) - dispersionData.avgLateral + 25) / 50) * 100;
                  return (
                    <div
                      key={index}
                      className="absolute w-2 h-2 bg-red-500 rounded-full opacity-70"
                      style={{
                        left: `${Math.max(0, Math.min(95, x))}%`,
                        top: `${Math.max(0, Math.min(95, y))}%`
                      }}
                    />
                  );
                })}
                {/* Target center */}
                <div 
                  className="absolute w-4 h-4 border-2 border-blue-600 rounded-full"
                  style={{ left: '48%', top: '48%' }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Performance Clusters */}
      {activeTab === 'clusters' && clusterData && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              <span>Performance Distribution</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(clusterData).map(([category, data]) => (
              <div key={category} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium capitalize">
                    {category === 'excellent' ? '🎯 Excellent (90%+)' :
                     category === 'good' ? '👍 Good (75-90%)' :
                     category === 'average' ? '🎪 Average (60-75%)' :
                     '⚠️ Needs Work (<60%)'}
                  </span>
                  <span className="text-sm text-gray-600">
                    {data.count} shots ({data.percentage.toFixed(1)}%)
                  </span>
                </div>
                <Progress 
                  value={data.percentage} 
                  className={`h-2 ${
                    category === 'excellent' ? 'bg-green-200' :
                    category === 'good' ? 'bg-blue-200' :
                    category === 'average' ? 'bg-yellow-200' :
                    'bg-red-200'
                  }`}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      
      {/* Shot Comparison */}
      {activeTab === 'comparison' && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <GitCompare className="h-5 w-5 text-purple-600" />
              <span>Shot Comparison Lab</span>
              <Badge variant="outline" className="bg-purple-100 text-purple-800">
                Revolutionary
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600 mb-4">
              Select 2 shots to compare side-by-side analysis
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-64 overflow-y-auto">
              {shotHistory.slice(-10).map((shot, index) => (
                <div
                  key={index}
                  className={`p-3 border rounded-lg cursor-pointer transition-all ${
                    selectedShots.includes(shot) 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => handleShotSelect(shot)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-medium">
                        Shot #{shotHistory.length - 10 + index + 1}
                      </div>
                      <div className="text-xs text-gray-600">
                        {shot.distance}y • {shot.ballSpeed}mph • {shot.launchAngle}°
                      </div>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${
                        shot.accuracy > 85 ? 'bg-green-100 text-green-800' :
                        shot.accuracy > 70 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}
                    >
                      {shot.accuracy}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            
            {selectedShots.length === 2 && (
              <Button onClick={compareSelectedShots} className="w-full">
                <GitCompare className="mr-2 h-4 w-4" />
                Compare Selected Shots
              </Button>
            )}
          </CardContent>
        </Card>
      )}
      
      {/* Pressure Training */}
      {activeTab === 'pressure' && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <Timer className="h-5 w-5 text-red-600" />
              <span>Pressure Situation Training</span>
              <Switch
                checked={pressureMode}
                onCheckedChange={setPressureMode}
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600 mb-4">
              Train under simulated tournament pressure to improve mental game
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pressureScenarios.map((scenario, index) => (
                <div
                  key={index}
                  className="p-4 border rounded-lg hover:border-red-300 cursor-pointer transition-all"
                  onClick={() => onScenarioSelect(scenario.name)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-sm">{scenario.name}</h4>
                    <div className="flex items-center space-x-1">
                      <Gauge className="h-3 w-3 text-red-600" />
                      <span className="text-xs text-red-600">{scenario.pressure_level}/10</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600 mb-2">{scenario.description}</p>
                  <div className="text-xs">
                    <span className="font-medium">Target:</span> {scenario.target} yards
                  </div>
                  <div className="text-xs">
                    <span className="font-medium">Success:</span> {scenario.success_criteria}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Shot Replay System */}
      {activeTab === 'replay' && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <Eye className="h-5 w-5 text-indigo-600" />
              <span>Shot Replay & Analysis</span>
              <Switch
                checked={replayMode}
                onCheckedChange={setReplayMode}
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600 mb-4">
              Slow-motion replay analysis with frame-by-frame breakdown
            </div>
            
            {shotHistory.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {shotHistory.slice(-6).map((shot, index) => (
                  <div key={index} className="p-3 border rounded-lg">
                    <div className="text-sm font-medium mb-2">
                      Shot #{shotHistory.length - 6 + index + 1}
                    </div>
                    <div className="space-y-1 text-xs">
                      <div>Launch: {shot.launchAngle}° @ {shot.ballSpeed}mph</div>
                      <div>Spin: {shot.spinRate} rpm</div>
                      <div>Distance: {shot.distance} yards</div>
                      <div>Max Height: {shot.maxHeight || 'N/A'} yards</div>
                    </div>
                    <Button size="sm" className="w-full mt-2" variant="outline">
                      <Eye className="mr-1 h-3 w-3" />
                      Replay
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}