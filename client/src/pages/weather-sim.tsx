import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Cloud, 
  Sun, 
  CloudRain,
  Wind,
  Thermometer,
  Eye,
  Gauge,
  Droplets,
  Target,
  MapPin,
  Clock,
  TrendingUp,
  Play,
  RefreshCw
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { weatherSimulator, type WeatherCondition, type PlayingCondition } from "@/lib/weatherSimulation";

export default function WeatherSimulation() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [currentConditions, setCurrentConditions] = useState<PlayingCondition>(weatherSimulator.getCurrentConditions());
  const [simulationActive, setSimulationActive] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [weatherProgression, setWeatherProgression] = useState<WeatherCondition[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<string>('current');
  const [clubRecommendation, setClubRecommendation] = useState<any>(null);
  const [targetDistance, setTargetDistance] = useState(150);

  // Weather scenarios for simulation
  const weatherScenarios = [
    { id: 'perfect', name: 'Perfect Day', description: 'Sunny, calm, ideal conditions', icon: Sun, color: 'text-yellow-500' },
    { id: 'challenging', name: 'Challenging', description: 'Windy, firm conditions', icon: Wind, color: 'text-blue-500' },
    { id: 'extreme', name: 'Extreme Weather', description: 'Storm conditions', icon: CloudRain, color: 'text-red-500' },
    { id: 'links', name: 'Links Golf', description: 'Traditional seaside conditions', icon: Wind, color: 'text-green-500' },
    { id: 'tropical', name: 'Tropical', description: 'Hot, humid, occasional rain', icon: Droplets, color: 'text-cyan-500' }
  ];

  // Update conditions when scenario changes
  useEffect(() => {
    if (selectedScenario !== 'current') {
      const newConditions = weatherSimulator.simulateWeatherScenario(selectedScenario as any);
      setCurrentConditions(newConditions);
      updateClubRecommendation();
    }
  }, [selectedScenario]);

  // Simulation timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (simulationActive) {
      interval = setInterval(() => {
        setTimeElapsed(prev => {
          const newTime = prev + 1;
          
          // Update weather every 15 minutes (900 seconds simulated time)
          if (newTime % 60 === 0) {
            const progression = weatherSimulator.simulateWeatherProgression(15);
            setWeatherProgression(prev => [...prev.slice(-20), ...progression]); // Keep last 20 readings
            
            if (progression.length > 0) {
              const updatedConditions = { ...currentConditions };
              updatedConditions.weather = progression[progression.length - 1];
              setCurrentConditions(updatedConditions);
              updateClubRecommendation();
            }
          }
          
          return newTime;
        });
      }, 100); // 100ms = 1 minute simulated time
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [simulationActive, currentConditions]);

  const startWeatherSimulation = () => {
    setSimulationActive(true);
    setTimeElapsed(0);
    setWeatherProgression([currentConditions.weather]);
    
    toast({
      title: "Weather Simulation Active! 🌤️",
      description: "Dynamic conditions are now affecting your game.",
    });
  };

  const stopWeatherSimulation = () => {
    setSimulationActive(false);
    
    toast({
      title: "Simulation Stopped",
      description: "Weather conditions are now static.",
    });
  };

  const updateClubRecommendation = () => {
    const recommendation = weatherSimulator.getClubRecommendations(targetDistance, 'approach');
    setClubRecommendation(recommendation);
  };

  const getWeatherIcon = (weatherType: WeatherCondition['type']) => {
    switch (weatherType) {
      case 'sunny': return <Sun className="h-5 w-5" />;
      case 'cloudy': return <Cloud className="h-5 w-5" />;
      case 'rainy': return <CloudRain className="h-5 w-5" />;
      case 'windy': return <Wind className="h-5 w-5" />;
      case 'foggy': return <Eye className="h-5 w-5" />;
      case 'stormy': return <CloudRain className="h-5 w-5" />;
      default: return <Sun className="h-5 w-5" />;
    }
  };

  const getWeatherColor = (weatherType: WeatherCondition['type']) => {
    switch (weatherType) {
      case 'sunny': return 'text-yellow-500';
      case 'cloudy': return 'text-gray-500';
      case 'rainy': return 'text-blue-500';
      case 'windy': return 'text-cyan-500';
      case 'foggy': return 'text-gray-400';
      case 'stormy': return 'text-red-500';
      default: return 'text-yellow-500';
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Please Log In</h1>
        <p>You need to be logged in to access Weather Simulation features.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Cloud className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Weather Simulation</h1>
            <p className="text-muted-foreground">Interactive weather with dynamic course conditions</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {simulationActive && (
            <Badge variant="secondary" className="flex items-center gap-1 animate-pulse">
              <Clock className="h-3 w-3" />
              {formatTime(timeElapsed)} elapsed
            </Badge>
          )}
          
          <div className={`flex items-center gap-1 ${getWeatherColor(currentConditions.weather.type)}`}>
            {getWeatherIcon(currentConditions.weather.type)}
            <span className="capitalize text-sm font-medium">{currentConditions.weather.type}</span>
          </div>
        </div>
      </div>

      <Tabs defaultValue="current" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="current">Current Conditions</TabsTrigger>
          <TabsTrigger value="scenarios">Weather Scenarios</TabsTrigger>
          <TabsTrigger value="progression">Weather Timeline</TabsTrigger>
          <TabsTrigger value="impact">Game Impact</TabsTrigger>
        </TabsList>

        {/* Current Conditions Tab */}
        <TabsContent value="current">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Weather Overview */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Live Weather Conditions
                  <div className="flex gap-2">
                    {!simulationActive ? (
                      <Button
                        onClick={startWeatherSimulation}
                        data-testid="button-start-simulation"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Start Simulation
                      </Button>
                    ) : (
                      <Button
                        onClick={stopWeatherSimulation}
                        variant="destructive"
                        data-testid="button-stop-simulation"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Stop Simulation
                      </Button>
                    )}
                  </div>
                </CardTitle>
                <CardDescription>
                  Real-time weather affecting your golf game
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {/* Temperature */}
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <Thermometer className="h-5 w-5 text-red-400" />
                    </div>
                    <div className="text-2xl font-bold text-primary">{currentConditions.weather.temperature}°F</div>
                    <div className="text-sm text-muted-foreground">Temperature</div>
                  </div>

                  {/* Wind */}
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <Wind className="h-5 w-5 text-blue-400" />
                    </div>
                    <div className="text-2xl font-bold text-primary">{currentConditions.weather.windSpeed}</div>
                    <div className="text-sm text-muted-foreground">Wind (mph)</div>
                  </div>

                  {/* Humidity */}
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <Droplets className="h-5 w-5 text-cyan-400" />
                    </div>
                    <div className="text-2xl font-bold text-primary">{currentConditions.weather.humidity}%</div>
                    <div className="text-sm text-muted-foreground">Humidity</div>
                  </div>

                  {/* Visibility */}
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <Eye className="h-5 w-5 text-green-400" />
                    </div>
                    <div className="text-2xl font-bold text-primary">{currentConditions.weather.visibility}</div>
                    <div className="text-sm text-muted-foreground">Visibility (mi)</div>
                  </div>
                </div>

                {/* Wind Direction Compass */}
                <div className="mt-6 text-center">
                  <div className="inline-flex items-center justify-center w-24 h-24 border-2 border-muted rounded-full relative">
                    <div 
                      className="absolute w-1 h-8 bg-blue-500 rounded-full transform -translate-x-1/2 origin-bottom"
                      style={{ 
                        transform: `rotate(${currentConditions.weather.windDirection}deg) translateX(-50%)`,
                        transformOrigin: 'bottom center',
                        top: '12px',
                        left: '50%'
                      }}
                    />
                    <Wind className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">Wind Direction: {currentConditions.weather.windDirection}°</p>
                </div>
              </CardContent>
            </Card>

            {/* Course Conditions */}
            <Card>
              <CardHeader>
                <CardTitle>Course Conditions</CardTitle>
                <CardDescription>How weather affects course playability</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Fairway Firmness</span>
                    <Badge variant="outline">{currentConditions.course.fairwayFirmness}</Badge>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm">Green Speed</span>
                    <Badge variant="outline">{currentConditions.course.greenSpeed}</Badge>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm">Rough Height</span>
                    <Badge variant="outline">{currentConditions.course.roughHeight}</Badge>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Course Difficulty</span>
                      <span>{currentConditions.course.courseRating.toFixed(1)}</span>
                    </div>
                    <Progress value={(currentConditions.course.courseRating - 70) * 10} className="h-2" />
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Moisture Level</span>
                      <span>{currentConditions.course.moistureLevel}%</span>
                    </div>
                    <Progress value={currentConditions.course.moistureLevel} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Weather Scenarios Tab */}
        <TabsContent value="scenarios">
          <div>
            <h3 className="text-xl font-semibold mb-4">Choose Weather Scenario</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {weatherScenarios.map((scenario) => {
                const Icon = scenario.icon;
                return (
                  <Card 
                    key={scenario.id}
                    className={`cursor-pointer transition-all hover:shadow-lg ${
                      selectedScenario === scenario.id ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => setSelectedScenario(scenario.id)}
                    data-testid={`card-scenario-${scenario.id}`}
                  >
                    <CardHeader>
                      <CardTitle className="flex items-center gap-3">
                        <Icon className={`h-6 w-6 ${scenario.color}`} />
                        {scenario.name}
                      </CardTitle>
                      <CardDescription>{scenario.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {selectedScenario === scenario.id && (
                        <Alert>
                          <MapPin className="h-4 w-4" />
                          <AlertDescription>
                            Scenario active - conditions updated to simulate {scenario.name.toLowerCase()}
                          </AlertDescription>
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Current Scenario Details */}
            {selectedScenario !== 'current' && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Scenario Effects</CardTitle>
                  <CardDescription>How this weather affects your game</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-lg font-bold text-primary">
                        {currentConditions.ballFlight.carryAdjustment > 0 ? '+' : ''}{currentConditions.ballFlight.carryAdjustment}%
                      </div>
                      <div className="text-sm text-muted-foreground">Carry Distance</div>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-lg font-bold text-primary">
                        {currentConditions.ballFlight.rollAdjustment > 0 ? '+' : ''}{currentConditions.ballFlight.rollAdjustment}%
                      </div>
                      <div className="text-sm text-muted-foreground">Roll Distance</div>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-lg font-bold text-primary">
                        {Math.abs(currentConditions.ballFlight.lateralDrift).toFixed(0)}y
                      </div>
                      <div className="text-sm text-muted-foreground">Lateral Drift</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Weather Progression Tab */}
        <TabsContent value="progression">
          <Card>
            <CardHeader>
              <CardTitle>Weather Timeline</CardTitle>
              <CardDescription>How conditions have changed over time</CardDescription>
            </CardHeader>
            <CardContent>
              {weatherProgression.length > 0 ? (
                <div className="space-y-4">
                  {/* Timeline Chart Placeholder */}
                  <div className="h-48 border-2 border-dashed rounded-lg flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <TrendingUp className="h-8 w-8 mx-auto mb-2" />
                      <p>Weather Timeline Chart</p>
                      <p className="text-sm">Showing {weatherProgression.length} weather updates</p>
                    </div>
                  </div>

                  {/* Recent Weather Updates */}
                  <div>
                    <h4 className="font-semibold mb-3">Recent Updates</h4>
                    <div className="space-y-2">
                      {weatherProgression.slice(-5).map((weather, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-2">
                            <div className={getWeatherColor(weather.type)}>
                              {getWeatherIcon(weather.type)}
                            </div>
                            <span className="capitalize text-sm">{weather.type}</span>
                          </div>
                          <div className="text-right text-sm text-muted-foreground">
                            <div>{weather.temperature}°F • {weather.windSpeed}mph</div>
                            <div>{formatTime((weatherProgression.length - 1 - index) * 900)} ago</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="mb-2">No weather progression data</p>
                  <p className="text-sm">Start the weather simulation to track changes over time</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Game Impact Tab */}
        <TabsContent value="impact">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Club Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle>Smart Club Selection</CardTitle>
                <CardDescription>Weather-adjusted club recommendations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Target Distance</label>
                    <div className="flex gap-2 mt-1">
                      <input
                        type="range"
                        min="50"
                        max="300"
                        value={targetDistance}
                        onChange={(e) => {
                          setTargetDistance(parseInt(e.target.value));
                          updateClubRecommendation();
                        }}
                        className="flex-1"
                      />
                      <span className="text-sm font-medium w-12">{targetDistance}y</span>
                    </div>
                  </div>

                  {clubRecommendation && (
                    <div className="space-y-3">
                      <Alert>
                        <Target className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Recommended: {clubRecommendation.recommendedClub}</strong>
                          <br />
                          Adjusted distance: {clubRecommendation.adjustedDistance.toFixed(0)} yards
                        </AlertDescription>
                      </Alert>

                      <div>
                        <h5 className="text-sm font-medium mb-2">Reasoning:</h5>
                        <p className="text-sm text-muted-foreground">{clubRecommendation.reasoning}</p>
                      </div>

                      <div>
                        <h5 className="text-sm font-medium mb-2">Alternatives:</h5>
                        <div className="flex gap-2">
                          {clubRecommendation.alternatives.map((club: string, index: number) => (
                            <Badge key={index} variant="outline">{club}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Ball Flight Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Ball Flight Analysis</CardTitle>
                <CardDescription>How weather affects your shots</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Example Ball Flight Calculation */}
                  {(() => {
                    const sampleShot = {
                      distance: targetDistance,
                      launchAngle: 12,
                      ballSpeed: 140,
                      windDirection: 0
                    };
                    
                    const effects = weatherSimulator.calculateBallFlightEffects(sampleShot);
                    
                    return (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 border rounded">
                          <span className="text-sm">Distance Change</span>
                          <span className={`font-medium ${effects.adjustedDistance > targetDistance ? 'text-green-500' : 'text-red-500'}`}>
                            {effects.adjustedDistance > targetDistance ? '+' : ''}
                            {(effects.adjustedDistance - targetDistance).toFixed(0)}y
                          </span>
                        </div>

                        <div className="flex justify-between items-center p-3 border rounded">
                          <span className="text-sm">Lateral Movement</span>
                          <span className="font-medium">
                            {Math.abs(effects.lateralMovement).toFixed(0)}y {effects.lateralMovement > 0 ? 'right' : 'left'}
                          </span>
                        </div>

                        <div className="flex justify-between items-center p-3 border rounded">
                          <span className="text-sm">Roll Change</span>
                          <span className={`font-medium ${effects.rollChange > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {effects.rollChange > 0 ? '+' : ''}{effects.rollChange.toFixed(0)}y
                          </span>
                        </div>

                        <Alert>
                          <Wind className="h-4 w-4" />
                          <AlertDescription>
                            Total expected distance: <strong>{effects.adjustedDistance.toFixed(0)} yards</strong>
                          </AlertDescription>
                        </Alert>
                      </div>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}