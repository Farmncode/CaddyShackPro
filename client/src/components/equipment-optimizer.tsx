import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Settings, 
  TrendingUp, 
  Zap, 
  Target,
  Award,
  AlertTriangle,
  CheckCircle,
  ArrowUp,
  ArrowDown,
  Equal,
  Wrench
} from 'lucide-react';

interface ClubRecommendation {
  club: string;
  current_spec: string;
  recommended_spec: string;
  reason: string;
  potential_gain: number;
  confidence: number;
  priority: 'high' | 'medium' | 'low';
}

interface FittingData {
  swing_speed: number;
  attack_angle: number;
  ball_speed: number;
  spin_rate: number;
  launch_angle: number;
  preferred_trajectory: 'low' | 'mid' | 'high';
  miss_tendency: 'straight' | 'fade' | 'draw' | 'slice' | 'hook';
}

export function EquipmentOptimizer({ 
  playerData, 
  shotHistory, 
  onRecommendationApply 
}: {
  playerData: any;
  shotHistory: any[];
  onRecommendationApply: (recommendation: ClubRecommendation) => void;
}) {
  const [activeAnalysis, setActiveAnalysis] = useState('driver');
  const [fittingData, setFittingData] = useState<FittingData>({
    swing_speed: 95,
    attack_angle: -2,
    ball_speed: 140,
    spin_rate: 2800,
    launch_angle: 11,
    preferred_trajectory: 'mid',
    miss_tendency: 'straight'
  });
  
  // Analyze current equipment performance
  const analyzeEquipment = useCallback((club: string) => {
    const clubShots = shotHistory.filter(shot => shot.club === club);
    if (clubShots.length < 5) return null;
    
    const avgDistance = clubShots.reduce((sum, shot) => sum + shot.distance, 0) / clubShots.length;
    const avgAccuracy = clubShots.reduce((sum, shot) => sum + shot.accuracy, 0) / clubShots.length;
    const avgSpinRate = clubShots.reduce((sum, shot) => sum + shot.spinRate, 0) / clubShots.length;
    const avgLaunchAngle = clubShots.reduce((sum, shot) => sum + shot.launchAngle, 0) / clubShots.length;
    
    // Calculate dispersion
    const distances = clubShots.map(shot => shot.distance);
    const distanceStdev = Math.sqrt(
      distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length
    );
    
    return {
      avgDistance,
      avgAccuracy,
      avgSpinRate,
      avgLaunchAngle,
      consistency: Math.max(0, 100 - distanceStdev),
      shots: clubShots.length
    };
  }, [shotHistory]);
  
  // Generate equipment recommendations
  const generateRecommendations = useCallback((club: string): ClubRecommendation[] => {
    const recommendations: ClubRecommendation[] = [];
    const analysis = analyzeEquipment(club);
    
    if (!analysis) return recommendations;
    
    // Driver recommendations
    if (club === 'Driver') {
      // Loft recommendation
      if (fittingData.launch_angle < 10) {
        recommendations.push({
          club: 'Driver',
          current_spec: '9.5° loft',
          recommended_spec: '12° loft',
          reason: 'Low launch angle reduces carry distance. Higher loft will optimize trajectory.',
          potential_gain: 15,
          confidence: 85,
          priority: 'high'
        });
      }
      
      // Shaft recommendation
      if (fittingData.swing_speed > 105 && analysis.avgSpinRate > 3000) {
        recommendations.push({
          club: 'Driver',
          current_spec: 'Regular shaft',
          recommended_spec: 'X-Stiff shaft',
          reason: 'High swing speed with excess spin. Stiffer shaft will reduce spin rate.',
          potential_gain: 12,
          confidence: 80,
          priority: 'high'
        });
      }
      
      // Face angle recommendation
      if (fittingData.miss_tendency === 'slice') {
        recommendations.push({
          club: 'Driver',
          current_spec: 'Neutral face',
          recommended_spec: '2° closed face',
          reason: 'Slice tendency indicates need for draw bias to improve accuracy.',
          potential_gain: 8,
          confidence: 75,
          priority: 'medium'
        });
      }
    }
    
    // Iron recommendations
    if (club.includes('Iron')) {
      if (analysis.consistency < 70) {
        recommendations.push({
          club: club,
          current_spec: 'Player iron',
          recommended_spec: 'Game improvement iron',
          reason: 'Low consistency suggests need for more forgiving club with larger sweet spot.',
          potential_gain: 25,
          confidence: 90,
          priority: 'high'
        });
      }
      
      if (analysis.avgLaunchAngle < 15) {
        recommendations.push({
          club: club,
          current_spec: 'Standard loft',
          recommended_spec: 'Stronger loft + higher bounce',
          reason: 'Low launch angle. Stronger loft with proper bounce will optimize ball flight.',
          potential_gain: 10,
          confidence: 75,
          priority: 'medium'
        });
      }
    }
    
    // Wedge recommendations
    if (club.includes('Wedge') || club === 'SW' || club === 'LW') {
      if (analysis.avgSpinRate < 8000) {
        recommendations.push({
          club: club,
          current_spec: 'Standard grooves',
          recommended_spec: 'Tour-level grooves + premium finish',
          reason: 'Low spin rate for short game. Fresh grooves will increase control.',
          potential_gain: 15,
          confidence: 85,
          priority: 'medium'
        });
      }
    }
    
    return recommendations;
  }, [fittingData, analyzeEquipment]);
  
  // Equipment fitting wizard
  const [showFittingWizard, setShowFittingWizard] = useState(false);
  
  const clubs = ['Driver', '3-Wood', '5-Iron', '7-Iron', '9-Iron', 'PW', 'SW'];
  const currentAnalysis = analyzeEquipment(activeAnalysis);
  const recommendations = generateRecommendations(activeAnalysis);
  
  return (
    <div className="space-y-4">
      {/* Club Selection */}
      <div className="flex space-x-2 overflow-x-auto">
        {clubs.map(club => (
          <Button
            key={club}
            size="sm"
            variant={activeAnalysis === club ? 'default' : 'outline'}
            onClick={() => setActiveAnalysis(club)}
            className="flex-shrink-0"
          >
            {club}
          </Button>
        ))}
      </div>
      
      {/* Equipment Analysis */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center space-x-2">
            <Wrench className="h-5 w-5 text-orange-600" />
            <span>{activeAnalysis} Performance Analysis</span>
            <Badge variant="outline" className="bg-orange-100 text-orange-800">
              Equipment AI
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentAnalysis ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {currentAnalysis.avgDistance.toFixed(0)}y
                  </div>
                  <div className="text-xs text-gray-600">Avg Distance</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {currentAnalysis.avgAccuracy.toFixed(0)}%
                  </div>
                  <div className="text-xs text-gray-600">Accuracy</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {currentAnalysis.consistency.toFixed(0)}%
                  </div>
                  <div className="text-xs text-gray-600">Consistency</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {currentAnalysis.shots}
                  </div>
                  <div className="text-xs text-gray-600">Shots</div>
                </div>
              </div>
              
              {/* Performance Meters */}
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Distance Optimization</span>
                    <span>{Math.min(100, (currentAnalysis.avgDistance / 250) * 100).toFixed(0)}%</span>
                  </div>
                  <Progress value={Math.min(100, (currentAnalysis.avgDistance / 250) * 100)} className="h-2" />
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Accuracy Score</span>
                    <span>{currentAnalysis.avgAccuracy.toFixed(0)}%</span>
                  </div>
                  <Progress value={currentAnalysis.avgAccuracy} className="h-2" />
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Consistency Rating</span>
                    <span>{currentAnalysis.consistency.toFixed(0)}%</span>
                  </div>
                  <Progress value={currentAnalysis.consistency} className="h-2" />
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <p className="text-gray-600">Not enough data for {activeAnalysis}</p>
              <p className="text-sm text-gray-500">Hit 5+ shots to enable analysis</p>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Equipment Recommendations */}
      {recommendations.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center space-x-2">
              <Award className="h-5 w-5 text-yellow-600" />
              <span>Equipment Recommendations</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {recommendations.map((rec, index) => (
              <div key={index} className="p-4 border rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center space-x-2">
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${
                        rec.priority === 'high' ? 'bg-red-100 text-red-800' :
                        rec.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {rec.priority} priority
                    </Badge>
                    <Badge variant="outline" className="text-xs bg-blue-100 text-blue-800">
                      +{rec.potential_gain} yards
                    </Badge>
                    <Badge variant="outline" className="text-xs bg-green-100 text-green-800">
                      {rec.confidence}% confidence
                    </Badge>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <span className="font-medium">Current:</span>
                    <span className="text-gray-600">{rec.current_spec}</span>
                    <ArrowUp className="h-4 w-4 text-orange-500" />
                    <span className="font-medium">Recommended:</span>
                    <span className="text-green-600">{rec.recommended_spec}</span>
                  </div>
                  
                  <p className="text-sm text-gray-700">{rec.reason}</p>
                  
                  <Button 
                    size="sm" 
                    onClick={() => onRecommendationApply(rec)}
                    className="w-full"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Apply Recommendation
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      
      {/* Fitting Wizard */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center space-x-2">
            <Settings className="h-5 w-5 text-blue-600" />
            <span>Custom Fitting Wizard</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowFittingWizard(!showFittingWizard)}
            >
              {showFittingWizard ? 'Hide' : 'Show'} Wizard
            </Button>
          </CardTitle>
        </CardHeader>
        {showFittingWizard && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="swing-speed">Swing Speed (mph)</Label>
                <Input
                  id="swing-speed"
                  type="number"
                  value={fittingData.swing_speed}
                  onChange={(e) => setFittingData(prev => ({
                    ...prev,
                    swing_speed: Number(e.target.value)
                  }))}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="attack-angle">Attack Angle (degrees)</Label>
                <Input
                  id="attack-angle"
                  type="number"
                  value={fittingData.attack_angle}
                  onChange={(e) => setFittingData(prev => ({
                    ...prev,
                    attack_angle: Number(e.target.value)
                  }))}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="ball-speed">Ball Speed (mph)</Label>
                <Input
                  id="ball-speed"
                  type="number"
                  value={fittingData.ball_speed}
                  onChange={(e) => setFittingData(prev => ({
                    ...prev,
                    ball_speed: Number(e.target.value)
                  }))}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="spin-rate">Spin Rate (rpm)</Label>
                <Input
                  id="spin-rate"
                  type="number"
                  value={fittingData.spin_rate}
                  onChange={(e) => setFittingData(prev => ({
                    ...prev,
                    spin_rate: Number(e.target.value)
                  }))}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Preferred Trajectory</Label>
                <div className="flex space-x-2">
                  {['low', 'mid', 'high'].map(traj => (
                    <Button
                      key={traj}
                      size="sm"
                      variant={fittingData.preferred_trajectory === traj ? 'default' : 'outline'}
                      onClick={() => setFittingData(prev => ({
                        ...prev,
                        preferred_trajectory: traj as any
                      }))}
                    >
                      {traj}
                    </Button>
                  ))}
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Miss Tendency</Label>
                <div className="flex space-x-1">
                  {['straight', 'fade', 'draw', 'slice', 'hook'].map(miss => (
                    <Button
                      key={miss}
                      size="sm"
                      variant={fittingData.miss_tendency === miss ? 'default' : 'outline'}
                      onClick={() => setFittingData(prev => ({
                        ...prev,
                        miss_tendency: miss as any
                      }))}
                      className="text-xs px-2"
                    >
                      {miss}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
            
            <Button className="w-full">
              <Zap className="mr-2 h-4 w-4" />
              Generate Optimal Equipment Setup
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
}