import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  Heart, 
  Target, 
  Zap,
  Timer,
  TrendingUp,
  Eye,
  Lightbulb,
  Shield,
  Award
} from 'lucide-react';

interface MentalState {
  confidence: number; // 0-100
  stress_level: number; // 0-100
  focus_level: number; // 0-100
  anxiety: number; // 0-100
  motivation: number; // 0-100
  pressure_tolerance: number; // 0-100
  visualization_clarity: number; // 0-100
  self_talk_quality: number; // 0-100 (positive vs negative)
}

interface PressureSituation {
  id: string;
  name: string;
  description: string;
  pressure_level: number; // 1-10
  scenario: string;
  psychological_factors: string[];
  success_rate: number;
  completed: boolean;
}

interface MentalCoaching {
  immediate_advice: string;
  pre_shot_routine: string[];
  breathing_exercise: {
    name: string;
    steps: string[];
    duration: number; // seconds
  };
  visualization_script: string;
  positive_affirmations: string[];
  pressure_management: string;
  confidence_boosters: string[];
}

interface PersonalityProfile {
  type: 'analytical' | 'intuitive' | 'aggressive' | 'conservative' | 'perfectionist';
  stress_response: 'fight' | 'flight' | 'freeze' | 'flow';
  motivation_style: 'internal' | 'external' | 'achievement' | 'mastery';
  pressure_preference: 'thrive' | 'manage' | 'avoid';
  optimal_arousal_level: number; // 1-10
}

export function MentalGameAI({
  currentSituation,
  onMentalCoachingApply
}: {
  currentSituation: string;
  onMentalCoachingApply: (coaching: MentalCoaching) => void;
}) {
  const [mentalState, setMentalState] = useState<MentalState>({
    confidence: 75,
    stress_level: 35,
    focus_level: 80,
    anxiety: 25,
    motivation: 85,
    pressure_tolerance: 70,
    visualization_clarity: 65,
    self_talk_quality: 72
  });
  
  const [personalityProfile, setPersonalityProfile] = useState<PersonalityProfile>({
    type: 'analytical',
    stress_response: 'flow',
    motivation_style: 'achievement',
    pressure_preference: 'thrive',
    optimal_arousal_level: 7
  });
  
  const [currentCoaching, setCurrentCoaching] = useState<MentalCoaching | null>(null);
  const [pressureTrainingActive, setPressureTrainingActive] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<PressureSituation | null>(null);
  const [biofeedbackConnected, setBiofeedbackConnected] = useState(false);
  const [visualizationActive, setVisualizationActive] = useState(false);
  
  // Real-time mental state monitoring
  useEffect(() => {
    if (biofeedbackConnected) {
      const interval = setInterval(() => {
        updateMentalStateFromBiometrics();
      }, 2000);
      
      return () => clearInterval(interval);
    }
  }, [biofeedbackConnected]);
  
  // Pressure training scenarios
  const pressureScenarios: PressureSituation[] = [
    {
      id: 'final_hole_tournament',
      name: 'Tournament Final Hole',
      description: 'You need to make this putt to win your first tournament',
      pressure_level: 10,
      scenario: 'Standing over a 6-foot putt. Gallery watching. Prize money on the line. Your first tournament victory depends on this single stroke.',
      psychological_factors: ['Performance anxiety', 'Fear of failure', 'Attention pressure', 'Result focus'],
      success_rate: 0,
      completed: false
    },
    {
      id: 'match_play_clincher',
      name: 'Match Play Clincher',
      description: 'Must make approach shot to stay alive in match',
      pressure_level: 8,
      scenario: '150-yard approach shot to tight pin. Opponent already on green in regulation. You need to get close to have any chance.',
      psychological_factors: ['Time pressure', 'Competitive anxiety', 'Perfectionism'],
      success_rate: 0,
      completed: false
    },
    {
      id: 'club_championship',
      name: 'Club Championship Pressure',
      description: 'Opening tee shot with club members watching',
      pressure_level: 6,
      scenario: 'First tee of club championship. Members gathered around. Your reputation on the line. Need to avoid the nerves.',
      psychological_factors: ['Social pressure', 'Self-consciousness', 'Overthinking'],
      success_rate: 0,
      completed: false
    },
    {
      id: 'comeback_round',
      name: 'Comeback Round',
      description: 'Playing your best round after months of poor play',
      pressure_level: 7,
      scenario: 'You\'ve been struggling for months. Today feels different. Don\'t let the good round slip away by thinking too much.',
      psychological_factors: ['Hope vs fear', 'Momentum pressure', 'Past failure memories'],
      success_rate: 0,
      completed: false
    }
  ];
  
  // Generate personalized mental coaching
  const generateMentalCoaching = useCallback((situation: string, mentalState: MentalState): MentalCoaching => {
    const coaching: MentalCoaching = {
      immediate_advice: generateImmediateAdvice(mentalState, personalityProfile),
      pre_shot_routine: generatePreShotRoutine(personalityProfile),
      breathing_exercise: generateBreathingExercise(mentalState),
      visualization_script: generateVisualizationScript(situation, personalityProfile),
      positive_affirmations: generateAffirmations(mentalState, personalityProfile),
      pressure_management: generatePressureManagement(mentalState),
      confidence_boosters: generateConfidenceBoosters(mentalState)
    };
    
    return coaching;
  }, [personalityProfile]);
  
  const generateImmediateAdvice = (state: MentalState, profile: PersonalityProfile): string => {
    if (state.stress_level > 70) {
      return "Take three deep breaths. Your stress levels are elevated. Focus on your process, not the outcome.";
    }
    
    if (state.confidence < 50) {
      return "Remember your best shots. You have the skills. Trust your preparation and swing with conviction.";
    }
    
    if (state.focus_level < 60) {
      return "Narrow your attention to the target. Block out distractions. One shot at a time.";
    }
    
    if (profile.type === 'perfectionist' && state.anxiety > 60) {
      return "Perfect is the enemy of good. Aim for solid contact and let your natural ability take over.";
    }
    
    return "You're in a good mental state. Trust your instincts and execute your shot with confidence.";
  };
  
  const generatePreShotRoutine = (profile: PersonalityProfile): string[] => {
    const baseRoutine = [
      "Stand behind ball and visualize shot",
      "Take two practice swings with specific tempo",
      "Address the ball with confidence",
      "One final look at target",
      "Execute with commitment"
    ];
    
    if (profile.type === 'analytical') {
      return [
        "Analyze wind, lie, and distance",
        "Calculate exact yardage and club selection",
        ...baseRoutine
      ];
    }
    
    if (profile.stress_response === 'freeze') {
      return [
        "Take slow, deep breath",
        "Feel your feet on the ground",
        ...baseRoutine,
        "Count 1-2-3 and swing"
      ];
    }
    
    return baseRoutine;
  };
  
  const generateBreathingExercise = (state: MentalState) => {
    if (state.stress_level > 60) {
      return {
        name: "Box Breathing",
        steps: [
          "Inhale for 4 counts",
          "Hold for 4 counts", 
          "Exhale for 4 counts",
          "Hold for 4 counts",
          "Repeat 3 times"
        ],
        duration: 48
      };
    }
    
    return {
      name: "Centering Breath",
      steps: [
        "Deep inhale through nose",
        "Pause briefly",
        "Long exhale through mouth",
        "Feel tension leaving body"
      ],
      duration: 20
    };
  };
  
  const generateVisualizationScript = (situation: string, profile: PersonalityProfile): string => {
    const scripts = {
      putting: "See the ball rolling smoothly along your intended line. Hear the satisfying sound as it drops into the center of the cup. Feel the confidence flowing through your hands.",
      approach: "Picture the ball flying on a perfect trajectory toward the flag. See it landing softly on the green, taking one bounce, and settling near the pin.",
      tee_shot: "Visualize your perfect swing tempo. See the ball launching with ideal trajectory, splitting the fairway exactly where you're aiming. Feel the solid contact.",
      pressure: "Imagine yourself calm and composed. You've prepared for this moment. Your breathing is steady, your mind is clear, and you're ready to execute."
    };
    
    if (situation.includes('putt')) return scripts.putting;
    if (situation.includes('approach')) return scripts.approach;
    if (situation.includes('tee')) return scripts.tee_shot;
    if (situation.includes('pressure')) return scripts.pressure;
    
    return scripts.approach; // default
  };
  
  const generateAffirmations = (state: MentalState, profile: PersonalityProfile): string[] => {
    const baseAffirmations = [
      "I am prepared and ready",
      "I trust my swing",
      "I play with confidence and composure",
      "I stay present and focused"
    ];
    
    if (state.confidence < 60) {
      return [
        "I have made this shot before",
        "My skills are solid and reliable",
        "I belong here and can play this game",
        ...baseAffirmations
      ];
    }
    
    if (profile.motivation_style === 'achievement') {
      return [
        "I am capable of great shots",
        "I rise to meet challenges",
        "This is my moment to excel",
        ...baseAffirmations
      ];
    }
    
    return baseAffirmations;
  };
  
  const generatePressureManagement = (state: MentalState): string => {
    if (state.pressure_tolerance < 50) {
      return "Focus on your process, not the outcome. Pressure is a privilege - it means you're in contention. Embrace it.";
    }
    
    if (state.anxiety > 70) {
      return "Pressure makes diamonds. You've trained for this. Channel that energy into focus and determination.";
    }
    
    return "You handle pressure well. Stay in your routine and trust your preparation.";
  };
  
  const generateConfidenceBoosters = (state: MentalState): string[] => {
    return [
      "Remember your best round this year",
      "Recall a shot you're particularly proud of",
      "Think about how much you've improved",
      "Focus on your strongest part of the game",
      "Visualize your ideal shot outcome"
    ];
  };
  
  // Simulate biometric mental state updates
  const updateMentalStateFromBiometrics = () => {
    setMentalState(prev => ({
      ...prev,
      stress_level: Math.max(0, Math.min(100, prev.stress_level + (Math.random() - 0.5) * 10)),
      confidence: Math.max(0, Math.min(100, prev.confidence + (Math.random() - 0.5) * 5)),
      focus_level: Math.max(0, Math.min(100, prev.focus_level + (Math.random() - 0.5) * 8)),
      anxiety: Math.max(0, Math.min(100, prev.anxiety + (Math.random() - 0.5) * 12))
    }));
  };
  
  // Start pressure training scenario
  const startPressureTraining = (scenario: PressureSituation) => {
    setSelectedScenario(scenario);
    setPressureTrainingActive(true);
    
    // Simulate pressure effects on mental state
    setMentalState(prev => ({
      ...prev,
      stress_level: Math.min(100, prev.stress_level + scenario.pressure_level * 5),
      anxiety: Math.min(100, prev.anxiety + scenario.pressure_level * 3),
      focus_level: Math.max(30, prev.focus_level - scenario.pressure_level * 2)
    }));
  };
  
  // Apply mental coaching
  const applyCoaching = () => {
    const coaching = generateMentalCoaching(currentSituation, mentalState);
    setCurrentCoaching(coaching);
    onMentalCoachingApply(coaching);
    
    // Simulate positive effects of coaching
    setTimeout(() => {
      setMentalState(prev => ({
        ...prev,
        stress_level: Math.max(0, prev.stress_level - 15),
        confidence: Math.min(100, prev.confidence + 10),
        focus_level: Math.min(100, prev.focus_level + 12)
      }));
    }, 2000);
  };
  
  // Start guided visualization
  const startVisualization = () => {
    setVisualizationActive(true);
    
    if (currentCoaching?.visualization_script) {
      // Would trigger voice-guided visualization
      console.log('Starting visualization:', currentCoaching.visualization_script);
    }
    
    setTimeout(() => {
      setVisualizationActive(false);
      setMentalState(prev => ({
        ...prev,
        visualization_clarity: Math.min(100, prev.visualization_clarity + 15),
        confidence: Math.min(100, prev.confidence + 8)
      }));
    }, 30000); // 30 second visualization
  };
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center space-x-2">
          <Brain className="h-5 w-5 text-purple-600" />
          <span>Mental Game AI Coach</span>
          <Badge variant="outline" className="bg-purple-100 text-purple-800 animate-pulse">
            REVOLUTIONARY
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Mental State Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3 border rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Shield className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">Confidence</span>
            </div>
            <Progress value={mentalState.confidence} className="h-2 mb-1" />
            <div className="text-xs text-gray-600">{mentalState.confidence}%</div>
          </div>
          
          <div className="p-3 border rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Zap className="h-4 w-4 text-red-600" />
              <span className="text-sm font-medium">Stress Level</span>
            </div>
            <Progress value={mentalState.stress_level} className="h-2 mb-1" />
            <div className="text-xs text-gray-600">{mentalState.stress_level}%</div>
          </div>
          
          <div className="p-3 border rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Eye className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium">Focus</span>
            </div>
            <Progress value={mentalState.focus_level} className="h-2 mb-1" />
            <div className="text-xs text-gray-600">{mentalState.focus_level}%</div>
          </div>
          
          <div className="p-3 border rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Heart className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium">Motivation</span>
            </div>
            <Progress value={mentalState.motivation} className="h-2 mb-1" />
            <div className="text-xs text-gray-600">{mentalState.motivation}%</div>
          </div>
        </div>
        
        {/* Mental Coaching Section */}
        <div className="p-4 border rounded-lg bg-purple-50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-purple-800">AI Mental Coaching</h3>
            <Button size="sm" onClick={applyCoaching}>
              <Brain className="mr-2 h-4 w-4" />
              Get Coaching
            </Button>
          </div>
          
          {currentCoaching && (
            <div className="space-y-3">
              <div className="p-3 bg-white rounded-lg">
                <h4 className="font-medium text-sm mb-1">Immediate Advice:</h4>
                <p className="text-sm text-gray-700">{currentCoaching.immediate_advice}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-white rounded-lg">
                  <h4 className="font-medium text-sm mb-2">Pre-Shot Routine:</h4>
                  <ol className="text-xs space-y-1">
                    {currentCoaching.pre_shot_routine.map((step, index) => (
                      <li key={index}>{index + 1}. {step}</li>
                    ))}
                  </ol>
                </div>
                
                <div className="p-3 bg-white rounded-lg">
                  <h4 className="font-medium text-sm mb-2">Breathing Exercise:</h4>
                  <p className="text-xs font-medium">{currentCoaching.breathing_exercise.name}</p>
                  <ol className="text-xs space-y-1 mt-1">
                    {currentCoaching.breathing_exercise.steps.map((step, index) => (
                      <li key={index}>{index + 1}. {step}</li>
                    ))}
                  </ol>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={startVisualization}
                  disabled={visualizationActive}
                >
                  <Lightbulb className="mr-1 h-3 w-3" />
                  {visualizationActive ? 'Visualizing...' : 'Start Visualization'}
                </Button>
                
                <Button size="sm" variant="outline">
                  <Timer className="mr-1 h-3 w-3" />
                  Practice Routine
                </Button>
              </div>
            </div>
          )}
        </div>
        
        {/* Pressure Training */}
        <div className="p-4 border rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Pressure Situation Training</h3>
            <Badge variant="outline" className="bg-red-100 text-red-800">
              Mental Toughness
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pressureScenarios.map(scenario => (
              <div key={scenario.id} className="p-3 border rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium text-sm">{scenario.name}</h4>
                  <div className="flex items-center space-x-1">
                    <Zap className="h-3 w-3 text-red-600" />
                    <span className="text-xs text-red-600">{scenario.pressure_level}/10</span>
                  </div>
                </div>
                
                <p className="text-xs text-gray-600 mb-2">{scenario.description}</p>
                
                <div className="flex space-x-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => startPressureTraining(scenario)}
                    disabled={pressureTrainingActive}
                  >
                    <Target className="mr-1 h-3 w-3" />
                    Train
                  </Button>
                  
                  {scenario.completed && (
                    <Badge variant="outline" className="bg-green-100 text-green-800 text-xs">
                      <Award className="mr-1 h-2 w-2" />
                      Completed
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Active Pressure Training */}
        {pressureTrainingActive && selectedScenario && (
          <div className="p-4 border-2 border-red-500 rounded-lg bg-red-50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-red-800">🔥 PRESSURE TRAINING ACTIVE</h3>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setPressureTrainingActive(false)}
              >
                End Training
              </Button>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm font-medium">{selectedScenario.name}</p>
              <p className="text-sm text-gray-700">{selectedScenario.scenario}</p>
              
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div>
                  <span className="text-xs font-medium">Psychological Factors:</span>
                  <ul className="text-xs space-y-1 mt-1">
                    {selectedScenario.psychological_factors.map((factor, index) => (
                      <li key={index} className="text-red-700">• {factor}</li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <span className="text-xs font-medium">Mental State Impact:</span>
                  <div className="text-xs mt-1 space-y-1">
                    <div>Stress: +{selectedScenario.pressure_level * 5}%</div>
                    <div>Anxiety: +{selectedScenario.pressure_level * 3}%</div>
                    <div>Focus: -{selectedScenario.pressure_level * 2}%</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Personality Profile */}
        <div className="p-4 border rounded-lg bg-gray-50">
          <h3 className="font-semibold mb-3">Psychological Profile</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-medium">Type:</span>
              <div className="text-gray-600">{personalityProfile.type}</div>
            </div>
            <div>
              <span className="font-medium">Stress Response:</span>
              <div className="text-gray-600">{personalityProfile.stress_response}</div>
            </div>
            <div>
              <span className="font-medium">Motivation:</span>
              <div className="text-gray-600">{personalityProfile.motivation_style}</div>
            </div>
            <div>
              <span className="font-medium">Pressure:</span>
              <div className="text-gray-600">{personalityProfile.pressure_preference}</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}