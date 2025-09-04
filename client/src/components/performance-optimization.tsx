import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Moon, 
  Sun, 
  Activity, 
  Battery,
  TrendingUp,
  Clock,
  Calendar,
  Zap,
  Heart,
  Brain,
  Target,
  Apple,
  Droplets
} from 'lucide-react';

interface SleepData {
  bedtime: string;
  wake_time: string;
  total_sleep: number; // hours
  deep_sleep: number; // hours
  rem_sleep: number; // hours
  sleep_efficiency: number; // percentage
  sleep_quality: number; // 0-100
  heart_rate_variability: number; // ms
}

interface CircadianProfile {
  chronotype: 'lark' | 'owl' | 'third_bird'; // Morning person, night person, or flexible
  optimal_performance_window: { start: string; end: string };
  energy_peaks: Array<{ time: string; intensity: number }>;
  cortisol_rhythm: Array<{ time: string; level: number }>;
  recommended_sleep_schedule: { bedtime: string; wake_time: string };
}

interface NutritionRecommendation {
  timing: 'pre_round' | 'during_round' | 'post_round';
  foods: Array<{
    name: string;
    category: 'carbs' | 'protein' | 'fat' | 'hydration';
    amount: string;
    timing_minutes: number; // minutes before/after round
    purpose: string;
  }>;
  supplements?: Array<{
    name: string;
    dosage: string;
    timing: string;
    purpose: string;
  }>;
  hydration_schedule: Array<{
    time: string;
    amount: number; // ml
    type: 'water' | 'electrolyte' | 'carb_drink';
  }>;
}

interface RecoveryMetrics {
  muscle_fatigue: number; // 0-100
  mental_fatigue: number; // 0-100
  inflammation_markers: number; // 0-100
  recovery_score: number; // 0-100
  readiness_to_play: number; // 0-100
  recommended_rest: number; // hours
  recovery_activities: string[];
}

export function PerformanceOptimization({
  onOptimalTimeRecommend,
  onNutritionPlanApply
}: {
  onOptimalTimeRecommend: (times: string[]) => void;
  onNutritionPlanApply: (plan: NutritionRecommendation[]) => void;
}) {
  const [sleepData, setSleepData] = useState<SleepData>({
    bedtime: '22:30',
    wake_time: '06:30',
    total_sleep: 8.0,
    deep_sleep: 1.8,
    rem_sleep: 1.5,
    sleep_efficiency: 89,
    sleep_quality: 82,
    heart_rate_variability: 45
  });
  
  const [circadianProfile, setCircadianProfile] = useState<CircadianProfile>({
    chronotype: 'lark',
    optimal_performance_window: { start: '09:00', end: '12:00' },
    energy_peaks: [
      { time: '09:30', intensity: 95 },
      { time: '11:00', intensity: 88 },
      { time: '16:30', intensity: 75 }
    ],
    cortisol_rhythm: [
      { time: '06:00', level: 85 },
      { time: '09:00', level: 100 },
      { time: '12:00', level: 70 },
      { time: '18:00', level: 40 },
      { time: '22:00', level: 20 }
    ],
    recommended_sleep_schedule: { bedtime: '22:00', wake_time: '06:00' }
  });
  
  const [recoveryMetrics, setRecoveryMetrics] = useState<RecoveryMetrics>({
    muscle_fatigue: 25,
    mental_fatigue: 30,
    inflammation_markers: 20,
    recovery_score: 78,
    readiness_to_play: 82,
    recommended_rest: 0,
    recovery_activities: ['Light stretching', 'Hydration focus', 'Protein intake']
  });
  
  const [nutritionPlan, setNutritionPlan] = useState<NutritionRecommendation[]>([]);
  const [currentHydrationLevel, setCurrentHydrationLevel] = useState(75);
  const [optimalTeeTime, setOptimalTeeTime] = useState<string>('');
  
  // Calculate optimal golf performance times
  const calculateOptimalGolfTimes = useCallback(() => {
    const optimal_times = [];
    
    // Primary window (highest energy)
    optimal_times.push(`${circadianProfile.optimal_performance_window.start} - Peak Performance Window`);
    
    // Secondary windows based on energy peaks
    circadianProfile.energy_peaks.forEach(peak => {
      if (peak.intensity > 80) {
        const window_start = new Date(`2024-01-01 ${peak.time}`);
        window_start.setMinutes(window_start.getMinutes() - 30);
        const window_end = new Date(`2024-01-01 ${peak.time}`);
        window_end.setMinutes(window_end.getMinutes() + 90);
        
        optimal_times.push(
          `${window_start.toTimeString().slice(0,5)} - ${window_end.toTimeString().slice(0,5)} (${peak.intensity}% energy)`
        );
      }
    });
    
    // Consider sleep quality impact
    if (sleepData.sleep_quality < 70) {
      optimal_times.push('Later morning start recommended due to poor sleep quality');
    }
    
    // Consider recovery state
    if (recoveryMetrics.readiness_to_play < 70) {
      optimal_times.push('Afternoon round preferred - allow more recovery time');
    }
    
    return optimal_times;
  }, [circadianProfile, sleepData, recoveryMetrics]);
  
  // Generate personalized nutrition plan
  const generateNutritionPlan = useCallback((): NutritionRecommendation[] => {
    const plan: NutritionRecommendation[] = [
      {
        timing: 'pre_round',
        foods: [
          {
            name: 'Oatmeal with banana',
            category: 'carbs',
            amount: '1 cup',
            timing_minutes: -180, // 3 hours before
            purpose: 'Sustained energy release'
          },
          {
            name: 'Greek yogurt',
            category: 'protein',
            amount: '150g',
            timing_minutes: -180,
            purpose: 'Muscle preservation and satiety'
          },
          {
            name: 'Coffee (if habituated)',
            category: 'carbs',
            amount: '200ml',
            timing_minutes: -90,
            purpose: 'Mental alertness and focus'
          }
        ],
        hydration_schedule: [
          { time: '-3h', amount: 500, type: 'water' },
          { time: '-1h', amount: 300, type: 'electrolyte' },
          { time: '-15min', amount: 150, type: 'water' }
        ]
      },
      {
        timing: 'during_round',
        foods: [
          {
            name: 'Sports drink',
            category: 'carbs',
            amount: '250ml per hour',
            timing_minutes: 0,
            purpose: 'Maintain blood sugar and hydration'
          },
          {
            name: 'Energy bar',
            category: 'carbs',
            amount: '1/2 bar',
            timing_minutes: 90, // After 9 holes
            purpose: 'Prevent energy dip'
          },
          {
            name: 'Banana',
            category: 'carbs',
            amount: '1 medium',
            timing_minutes: 120,
            purpose: 'Quick energy and potassium'
          }
        ],
        hydration_schedule: [
          { time: 'Every 15min', amount: 100, type: 'electrolyte' },
          { time: 'Hot weather', amount: 150, type: 'electrolyte' }
        ]
      },
      {
        timing: 'post_round',
        foods: [
          {
            name: 'Chocolate milk',
            category: 'protein',
            amount: '500ml',
            timing_minutes: 30,
            purpose: 'Optimal recovery ratio 3:1 carbs:protein'
          },
          {
            name: 'Turkey sandwich',
            category: 'protein',
            amount: '1 whole',
            timing_minutes: 60,
            purpose: 'Muscle repair and glycogen replenishment'
          }
        ],
        hydration_schedule: [
          { time: 'Immediately', amount: 500, type: 'electrolyte' },
          { time: '+2h', amount: 300, type: 'water' }
        ]
      }
    ];
    
    // Adjust based on weather and round duration
    if (getCurrentWeatherTemp() > 25) { // Hot weather
      plan.forEach(phase => {
        phase.hydration_schedule.forEach(h => h.amount *= 1.3);
      });
    }
    
    return plan;
  }, []);
  
  // Monitor real-time hydration needs
  const updateHydrationStatus = useCallback(() => {
    // Simulate hydration tracking from wearables
    const base_rate = 2; // %/hour baseline fluid loss
    const temp_factor = Math.max(1, (getCurrentWeatherTemp() - 20) * 0.1);
    const activity_factor = 1.5; // Golf activity multiplier
    
    const hourly_loss = base_rate * temp_factor * activity_factor;
    
    setCurrentHydrationLevel(prev => {
      const new_level = Math.max(30, prev - hourly_loss / 60); // Per minute loss
      
      if (new_level < 70) {
        // Trigger hydration alert
        window.dispatchEvent(new CustomEvent('hydration-alert', {
          detail: { level: new_level, urgency: new_level < 50 ? 'high' : 'medium' }
        }));
      }
      
      return new_level;
    });
  }, []);
  
  // Sleep quality impact on performance
  const calculateSleepImpact = useCallback(() => {
    const sleep_score = (sleepData.sleep_quality + sleepData.sleep_efficiency) / 2;
    
    const performance_impact = {
      reaction_time: sleep_score > 80 ? 100 : 85 + (sleep_score - 60) * 0.75,
      decision_making: sleep_score > 85 ? 100 : 80 + (sleep_score - 60) * 0.8,
      motor_control: sleep_score > 75 ? 100 : 90 + (sleep_score - 60) * 0.5,
      emotional_regulation: sleep_score > 80 ? 100 : 75 + (sleep_score - 60) * 1.25
    };
    
    return performance_impact;
  }, [sleepData]);
  
  // Recovery recommendations
  const generateRecoveryPlan = useCallback(() => {
    const recommendations = [];
    
    if (recoveryMetrics.muscle_fatigue > 60) {
      recommendations.push({
        activity: 'Foam rolling session',
        duration: '15 minutes',
        timing: 'Evening before golf',
        benefit: 'Reduce muscle tension and improve flexibility'
      });
    }
    
    if (recoveryMetrics.mental_fatigue > 50) {
      recommendations.push({
        activity: 'Meditation or breathing exercises',
        duration: '10 minutes',
        timing: 'Morning of golf',
        benefit: 'Enhance focus and reduce stress'
      });
    }
    
    if (sleepData.sleep_quality < 75) {
      recommendations.push({
        activity: 'Sleep hygiene optimization',
        duration: 'Ongoing',
        timing: 'Daily routine',
        benefit: 'Improve recovery and next-day performance'
      });
    }
    
    return recommendations;
  }, [recoveryMetrics, sleepData]);
  
  // Real-time monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      updateHydrationStatus();
      
      // Update recovery metrics (would come from wearables)
      setRecoveryMetrics(prev => ({
        ...prev,
        recovery_score: Math.max(60, Math.min(100, prev.recovery_score + (Math.random() - 0.5) * 2))
      }));
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, [updateHydrationStatus]);
  
  // Calculate optimal tee time
  useEffect(() => {
    const optimal = calculateOptimalGolfTimes();
    setOptimalTeeTime(optimal[0] || '10:00 AM');
    onOptimalTimeRecommend(optimal);
  }, [calculateOptimalGolfTimes, onOptimalTimeRecommend]);
  
  // Generate nutrition plan
  useEffect(() => {
    const plan = generateNutritionPlan();
    setNutritionPlan(plan);
    onNutritionPlanApply(plan);
  }, [generateNutritionPlan, onNutritionPlanApply]);
  
  const getCurrentWeatherTemp = () => 22; // Would get from weather API
  
  const sleep_impact = calculateSleepImpact();
  const recovery_plan = generateRecoveryPlan();
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center space-x-2">
          <Activity className="h-5 w-5 text-blue-600" />
          <span>Human Performance Optimization</span>
          <Badge variant="outline" className="bg-blue-100 text-blue-800 animate-pulse">
            REVOLUTIONARY
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Circadian Rhythm & Optimal Timing */}
        <div className="p-4 border rounded-lg bg-blue-50">
          <h3 className="font-semibold text-blue-800 mb-3 flex items-center">
            <Clock className="h-4 w-4 mr-1" />
            Optimal Performance Timing
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-sm mb-2">Today's Recommended Tee Time:</h4>
              <div className="text-lg font-bold text-blue-600">{optimalTeeTime}</div>
              <div className="text-xs text-gray-600 mt-1">
                Based on your circadian rhythm and sleep quality
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-sm mb-2">Performance Windows:</h4>
              <div className="space-y-1">
                {circadianProfile.energy_peaks.map((peak, index) => (
                  <div key={index} className="flex justify-between text-xs">
                    <span>{peak.time}</span>
                    <span className={`font-medium ${
                      peak.intensity > 90 ? 'text-green-600' :
                      peak.intensity > 80 ? 'text-yellow-600' : 'text-gray-600'
                    }`}>
                      {peak.intensity}% energy
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {/* Sleep Analysis */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <h3 className="font-semibold mb-3 flex items-center">
              <Moon className="h-4 w-4 mr-1" />
              Sleep Quality Impact
            </h3>
            
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Sleep Quality</span>
                  <span>{sleepData.sleep_quality}%</span>
                </div>
                <Progress value={sleepData.sleep_quality} className="h-2" />
              </div>
              
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Sleep Efficiency</span>
                  <span>{sleepData.sleep_efficiency}%</span>
                </div>
                <Progress value={sleepData.sleep_efficiency} className="h-2" />
              </div>
              
              <div className="text-xs space-y-1">
                <div>Total Sleep: {sleepData.total_sleep}h</div>
                <div>Deep Sleep: {sleepData.deep_sleep}h</div>
                <div>REM Sleep: {sleepData.rem_sleep}h</div>
              </div>
            </div>
          </div>
          
          <div className="p-4 border rounded-lg">
            <h3 className="font-semibold mb-3 flex items-center">
              <Brain className="h-4 w-4 mr-1" />
              Performance Impact
            </h3>
            
            <div className="space-y-2">
              {Object.entries(sleep_impact).map(([metric, value]) => (
                <div key={metric}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="capitalize">{metric.replace('_', ' ')}</span>
                    <span>{Math.round(value)}%</span>
                  </div>
                  <Progress value={value} className="h-1" />
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Recovery Metrics */}
        <div className="p-4 border rounded-lg bg-green-50">
          <h3 className="font-semibold text-green-800 mb-3 flex items-center">
            <Battery className="h-4 w-4 mr-1" />
            Recovery Status
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {recoveryMetrics.recovery_score}%
              </div>
              <div className="text-xs text-gray-600">Recovery Score</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {recoveryMetrics.readiness_to_play}%
              </div>
              <div className="text-xs text-gray-600">Readiness</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {100 - recoveryMetrics.muscle_fatigue}%
              </div>
              <div className="text-xs text-gray-600">Muscle Ready</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {100 - recoveryMetrics.mental_fatigue}%
              </div>
              <div className="text-xs text-gray-600">Mental Ready</div>
            </div>
          </div>
          
          {recovery_plan.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2">Recovery Recommendations:</h4>
              <div className="space-y-2">
                {recovery_plan.map((rec, index) => (
                  <div key={index} className="p-2 bg-white rounded text-xs">
                    <div className="font-medium">{rec.activity}</div>
                    <div className="text-gray-600">{rec.duration} • {rec.timing}</div>
                    <div className="text-green-700">{rec.benefit}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* Nutrition Optimization */}
        <div className="p-4 border rounded-lg bg-orange-50">
          <h3 className="font-semibold text-orange-800 mb-3 flex items-center">
            <Apple className="h-4 w-4 mr-1" />
            Nutrition Optimization
          </h3>
          
          <div className="space-y-3">
            {nutritionPlan.map((phase, index) => (
              <div key={index} className="p-3 bg-white rounded-lg">
                <h4 className="font-medium text-sm mb-2 capitalize">
                  {phase.timing.replace('_', ' ')} Nutrition
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <span className="text-xs font-medium">Foods:</span>
                    <div className="space-y-1 mt-1">
                      {phase.foods.slice(0, 2).map((food, i) => (
                        <div key={i} className="text-xs">
                          <span className="font-medium">{food.name}</span> - {food.amount}
                          <div className="text-gray-600">{food.purpose}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-xs font-medium">Hydration:</span>
                    <div className="space-y-1 mt-1">
                      {phase.hydration_schedule.slice(0, 2).map((h, i) => (
                        <div key={i} className="text-xs">
                          <span className="font-medium">{h.time}:</span> {h.amount}ml {h.type}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Real-time Hydration */}
        <div className="p-4 border rounded-lg bg-cyan-50">
          <h3 className="font-semibold text-cyan-800 mb-3 flex items-center">
            <Droplets className="h-4 w-4 mr-1" />
            Real-time Hydration Monitor
          </h3>
          
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-1">
                <span>Hydration Level</span>
                <span>{Math.round(currentHydrationLevel)}%</span>
              </div>
              <Progress 
                value={currentHydrationLevel} 
                className={`h-3 ${
                  currentHydrationLevel < 50 ? 'bg-red-200' :
                  currentHydrationLevel < 70 ? 'bg-yellow-200' : 'bg-green-200'
                }`}
              />
            </div>
            
            <div className="text-center">
              <Button size="sm" variant="outline">
                <Droplets className="mr-1 h-3 w-3" />
                Log Drink
              </Button>
            </div>
          </div>
          
          {currentHydrationLevel < 70 && (
            <div className="mt-3 p-2 bg-yellow-100 rounded text-sm">
              <span className="font-medium text-yellow-800">
                Hydration Alert: Drink 200-300ml of electrolyte solution
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}