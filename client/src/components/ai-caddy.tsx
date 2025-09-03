import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface PlayerStats {
  driver: { avg: number; variance: number };
  iron3: { avg: number; variance: number };
  iron5: { avg: number; variance: number };
  iron7: { avg: number; variance: number };
  iron9: { avg: number; variance: number };
  pitchingWedge: { avg: number; variance: number };
  sandWedge: { avg: number; variance: number };
  putter: { avg: number; variance: number };
}

interface WeatherConditions {
  windSpeed: number;
  windDirection: string;
  temperature: number;
  humidity: number;
  pressure: number;
  visibility: number;
}

interface CourseData {
  hole: number;
  par: number;
  distance: number;
  elevation: number;
  hazards: string[];
  greenSpeed: number;
  pinPosition: { front: boolean; back: boolean; left: boolean; right: boolean };
}

const mockPlayerStats: PlayerStats = {
  driver: { avg: 280, variance: 15 },
  iron3: { avg: 210, variance: 12 },
  iron5: { avg: 180, variance: 10 },
  iron7: { avg: 150, variance: 8 },
  iron9: { avg: 120, variance: 6 },
  pitchingWedge: { avg: 100, variance: 5 },
  sandWedge: { avg: 80, variance: 4 },
  putter: { avg: 1.8, variance: 0.3 }
};

const mockWeather: WeatherConditions = {
  windSpeed: 8,
  windDirection: "SW",
  temperature: 72,
  humidity: 65,
  pressure: 30.15,
  visibility: 10
};

const mockCourseData: CourseData = {
  hole: 7,
  par: 4,
  distance: 420,
  elevation: -15,
  hazards: ["Water left", "Bunker right", "Trees"],
  greenSpeed: 11.5,
  pinPosition: { front: false, back: true, left: false, right: true }
};

export default function AICaddy() {
  const [isListening, setIsListening] = useState(false);
  const [cameraMode, setCameraMode] = useState<'none' | 'ball-tracking' | 'green-reading' | 'yardage'>('none');
  const [aiMode, setAiMode] = useState<'strategy' | 'analysis' | 'coaching'>('strategy');
  const [ballFound, setBallFound] = useState(false);
  const [shotPrediction, setShotPrediction] = useState<any>(null);

  const handleVoiceCommand = () => {
    setIsListening(!isListening);
    // Simulate AI processing
    setTimeout(() => {
      setIsListening(false);
      generateAIRecommendation();
    }, 2000);
  };

  const generateAIRecommendation = () => {
    // Advanced AI logic based on multiple factors
    const windAdjustment = mockWeather.windSpeed * 0.8;
    const elevationAdjustment = mockCourseData.elevation * 0.3;
    const recommendedDistance = 147 + windAdjustment + elevationAdjustment;
    
    setShotPrediction({
      club: getOptimalClub(recommendedDistance),
      confidence: 94,
      successRate: 87,
      alternatives: ['7-iron', '6-iron'],
      strategy: 'Aim 8 yards left to account for pin position and wind'
    });
  };

  const getOptimalClub = (distance: number) => {
    if (distance >= 200) return 'Driver';
    if (distance >= 180) return '3-Iron';
    if (distance >= 160) return '5-Iron';
    if (distance >= 140) return '7-Iron';
    if (distance >= 110) return '9-Iron';
    if (distance >= 90) return 'PW';
    return 'SW';
  };

  const startCameraMode = (mode: 'ball-tracking' | 'green-reading' | 'yardage') => {
    setCameraMode(mode);
    // Simulate camera detection
    setTimeout(() => {
      if (mode === 'ball-tracking') {
        setBallFound(true);
      }
    }, 3000);
  };

  return (
    <div className="h-full flex flex-col" data-testid="ai-caddy">
      {/* AI Caddy Header with Real-time Course Data */}
      <div className="p-4 border-b border-border">
        <div
          className="bg-cover bg-center h-32 rounded-lg mb-4 relative"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=300')"
          }}
        >
          <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
            Live Course Data Active
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground mb-2">AI Caddy Pro</h2>
          <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
            <i className="fas fa-map-marker-alt"></i>
            <span data-testid="current-location">Pebble Beach - Hole {mockCourseData.hole}</span>
            <Badge variant="secondary" className="ml-2">Par {mockCourseData.par}</Badge>
          </div>
        </div>

        {/* AI Mode Selector */}
        <div className="flex justify-center space-x-1 mt-3">
          {(['strategy', 'analysis', 'coaching'] as const).map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={aiMode === mode ? "default" : "outline"}
              onClick={() => setAiMode(mode)}
              className="text-xs capitalize"
              data-testid={`ai-mode-${mode}`}
            >
              {mode}
            </Button>
          ))}
        </div>
      </div>

      {/* Advanced Weather & Course Conditions */}
      <div className="p-4 border-b border-border bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-950 dark:to-green-950">
        <div className="grid grid-cols-4 gap-3 text-center">
          <div>
            <i className="fas fa-wind text-primary mb-1"></i>
            <div className="text-xs text-muted-foreground">Wind</div>
            <div className="font-semibold text-foreground" data-testid="weather-wind">
              {mockWeather.windSpeed}mph {mockWeather.windDirection}
            </div>
          </div>
          <div>
            <i className="fas fa-thermometer-half text-primary mb-1"></i>
            <div className="text-xs text-muted-foreground">Temp</div>
            <div className="font-semibold text-foreground" data-testid="weather-temp">
              {mockWeather.temperature}°F
            </div>
          </div>
          <div>
            <i className="fas fa-eye text-primary mb-1"></i>
            <div className="text-xs text-muted-foreground">Visibility</div>
            <div className="font-semibold text-foreground" data-testid="weather-visibility">
              {mockWeather.visibility}mi
            </div>
          </div>
          <div>
            <i className="fas fa-tachometer-alt text-primary mb-1"></i>
            <div className="text-xs text-muted-foreground">Green Speed</div>
            <div className="font-semibold text-foreground" data-testid="green-speed">
              {mockCourseData.greenSpeed}
            </div>
          </div>
        </div>
        
        {/* Elevation & Hazards */}
        <div className="mt-3 text-center">
          <div className="flex items-center justify-center space-x-4 text-sm">
            <span className="flex items-center">
              <i className="fas fa-mountain text-accent mr-1"></i>
              Elevation: {mockCourseData.elevation > 0 ? '+' : ''}{mockCourseData.elevation}ft
            </span>
            <span className="flex items-center">
              <i className="fas fa-bullseye text-accent mr-1"></i>
              Pin: Back-Right
            </span>
          </div>
        </div>
      </div>

      {/* Player Statistics Dashboard */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center">
          <i className="fas fa-chart-bar text-primary mr-2"></i>
          Your Club Performance
        </h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Driver</span>
              <span className="font-medium">{mockPlayerStats.driver.avg}yds</span>
            </div>
            <div className="flex justify-between">
              <span>7-Iron</span>
              <span className="font-medium">{mockPlayerStats.iron7.avg}yds</span>
            </div>
            <div className="flex justify-between">
              <span>PW</span>
              <span className="font-medium">{mockPlayerStats.pitchingWedge.avg}yds</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>3-Iron</span>
              <span className="font-medium">{mockPlayerStats.iron3.avg}yds</span>
            </div>
            <div className="flex justify-between">
              <span>9-Iron</span>
              <span className="font-medium">{mockPlayerStats.iron9.avg}yds</span>
            </div>
            <div className="flex justify-between">
              <span>Putting Avg</span>
              <span className="font-medium">{mockPlayerStats.putter.avg}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      <div className="flex-1 overflow-y-auto hide-scrollbar p-4 space-y-4">
        {/* Smart Shot Analysis */}
        {shotPrediction && (
          <Card className="p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-foreground">AI Shot Analysis</h4>
              <Badge variant="secondary">{shotPrediction.confidence}% Confidence</Badge>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Recommended Club:</span>
                <span className="font-bold text-primary">{shotPrediction.club}</span>
              </div>
              <div className="text-sm text-muted-foreground">{shotPrediction.strategy}</div>
              <div className="flex items-center space-x-2 mt-2">
                <span className="text-xs text-green-600">Success Rate: {shotPrediction.successRate}%</span>
                <span className="text-xs text-muted-foreground">Alt: {shotPrediction.alternatives.join(', ')}</span>
              </div>
            </div>
          </Card>
        )}

        {/* Camera Features */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-foreground">Camera AI Features</h4>
            <i className="fas fa-camera text-accent"></i>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={cameraMode === 'ball-tracking' ? "default" : "outline"}
              className="p-2 h-auto flex-col text-xs"
              onClick={() => startCameraMode('ball-tracking')}
              data-testid="button-ball-tracking"
            >
              <i className="fas fa-golf-ball mb-1"></i>
              Ball Tracker
              {ballFound && <div className="text-xs text-green-400">✓ Found</div>}
            </Button>
            <Button
              variant={cameraMode === 'green-reading' ? "default" : "outline"}
              className="p-2 h-auto flex-col text-xs"
              onClick={() => startCameraMode('green-reading')}
              data-testid="button-green-reading"
            >
              <i className="fas fa-eye mb-1"></i>
              Green Read
            </Button>
            <Button
              variant={cameraMode === 'yardage' ? "default" : "outline"}
              className="p-2 h-auto flex-col text-xs"
              onClick={() => startCameraMode('yardage')}
              data-testid="button-yardage-finder"
            >
              <i className="fas fa-ruler mb-1"></i>
              Yardage
            </Button>
            <Button
              variant="outline"
              className="p-2 h-auto flex-col text-xs"
              data-testid="button-shot-tracer"
            >
              <i className="fas fa-route mb-1"></i>
              Shot Trace
            </Button>
          </div>
          {cameraMode !== 'none' && (
            <div className="mt-3 p-2 bg-accent/20 rounded text-center">
              <div className="text-xs text-accent-foreground">
                📸 {cameraMode.replace('-', ' ').toUpperCase()} Active
              </div>
            </div>
          )}
        </Card>

        {/* Hazard Analysis */}
        <Card className="p-4">
          <h4 className="font-semibold text-foreground mb-3 flex items-center">
            <i className="fas fa-exclamation-triangle text-red-500 mr-2"></i>
            Hazard Analysis
          </h4>
          <div className="space-y-2">
            {mockCourseData.hazards.map((hazard, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{hazard}</span>
                <Badge variant="destructive" className="text-xs">Avoid</Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Voice AI Assistant */}
        <Card className="p-4">
          <div className="text-center">
            <Button
              onClick={handleVoiceCommand}
              className={`w-20 h-20 rounded-full mb-3 mx-auto ${
                isListening 
                  ? "bg-red-500 hover:bg-red-600 text-white animate-pulse" 
                  : "bg-gradient-to-r from-primary to-accent hover:opacity-90"
              }`}
              data-testid="button-voice-command"
            >
              <i className={`fas ${isListening ? "fa-stop" : "fa-microphone"} text-2xl`}></i>
            </Button>
            <div className="text-sm font-medium text-foreground mb-1">
              {isListening ? "🎧 Analyzing..." : "Voice AI Caddy"}
            </div>
            <div className="text-xs text-muted-foreground">
              Try: "What club for 150 yards?" or "Show me the wind impact"
            </div>
          </div>
        </Card>

        {/* Course Management */}
        <Card className="p-4">
          <h4 className="font-semibold text-foreground mb-3">Course Strategy</h4>
          <div className="space-y-3">
            <div className="text-sm">
              <div className="flex items-center justify-between mb-1">
                <span className="text-muted-foreground">Optimal Landing Zone</span>
                <span className="font-medium text-green-600">Center-Right</span>
              </div>
              <Progress value={75} className="h-2" />
            </div>
            <div className="text-sm">
              <div className="flex items-center justify-between mb-1">
                <span className="text-muted-foreground">GIR Probability</span>
                <span className="font-medium text-blue-600">82%</span>
              </div>
              <Progress value={82} className="h-2" />
            </div>
            <div className="text-xs text-muted-foreground">
              💡 Play conservative. Pin is tucked behind bunker - aim for center of green.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
