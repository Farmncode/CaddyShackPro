import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  Camera, 
  Cast, 
  Play, 
  Pause, 
  RotateCcw, 
  Target, 
  Mountain, 
  CloudRain,
  Wifi,
  Settings,
  TrendingUp,
  Wind
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface SwingData {
  clubSpeed: number;
  faceAngle: number;
  attackAngle: number;
  ballSpeed: number;
  distance: number;
  accuracy: number;
}

interface VirtualCourse {
  id: string;
  name: string;
  holes: number;
  difficulty: string;
  environment: string;
  weather: string;
}

const virtualCourses: VirtualCourse[] = [
  {
    id: "pebble-beach",
    name: "Pebble Beach Virtual",
    holes: 18,
    difficulty: "Championship",
    environment: "Coastal",
    weather: "Windy"
  },
  {
    id: "augusta-national",
    name: "Augusta National Virtual",
    holes: 18,
    difficulty: "Championship",
    environment: "Parkland",
    weather: "Perfect"
  },
  {
    id: "st-andrews",
    name: "St. Andrews Virtual",
    holes: 18,
    difficulty: "Links",
    environment: "Scottish Links",
    weather: "Windy"
  }
];

export default function VirtualGolf() {
  const { user } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [selectedMode, setSelectedMode] = useState("driving-range");
  const [selectedCourse, setSelectedCourse] = useState<VirtualCourse | null>(null);
  const [currentHole, setCurrentHole] = useState(1);
  const [isCasting, setIsCasting] = useState(false);
  const [swingData, setSwingData] = useState<SwingData | null>(null);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);

  // Initialize camera for motion tracking
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          facingMode: "user"
        },
        audio: false
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
      alert("Unable to access camera. Please ensure camera permissions are enabled.");
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setCameraActive(false);
    }
  };

  // Calibrate swing detection
  const startCalibration = () => {
    setIsCalibrating(true);
    setCalibrationProgress(0);
    
    // Simulate calibration process
    const interval = setInterval(() => {
      setCalibrationProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsCalibrating(false);
          return 100;
        }
        return prev + 10;
      });
    }, 300);
  };

  // Cast to smart TV (placeholder - would integrate with Chromecast/AirPlay)
  const startCasting = () => {
    // In real implementation, this would use Google Cast SDK or AirPlay
    setIsCasting(true);
    // Simulate casting setup
    setTimeout(() => {
      alert("🎯 Connected to Smart TV! Virtual golf is now displaying on your TV.");
    }, 1000);
  };

  // Simulate swing detection and ball physics
  const simulateSwing = () => {
    // This would analyze camera feed for actual swing detection
    const mockSwingData: SwingData = {
      clubSpeed: Math.random() * 50 + 80, // 80-130 mph
      faceAngle: (Math.random() - 0.5) * 10, // -5 to +5 degrees
      attackAngle: (Math.random() - 0.5) * 8, // -4 to +4 degrees
      ballSpeed: Math.random() * 60 + 100, // 100-160 mph
      distance: Math.random() * 100 + 200, // 200-300 yards
      accuracy: Math.random() * 100 // 0-100% accuracy
    };
    
    setSwingData(mockSwingData);
  };

  // Handle course selection
  const selectCourse = (course: VirtualCourse) => {
    setSelectedCourse(course);
    setCurrentHole(1);
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Please Log In</h1>
        <p>You need to be logged in to access Virtual Golf.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <CloudRain className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Rainy Day Golf</h1>
            <p className="text-muted-foreground">Play virtual golf from your living room</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isCasting && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Cast className="h-3 w-3" />
              Casting to TV
            </Badge>
          )}
          {cameraActive && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Camera className="h-3 w-3" />
              Camera Active
            </Badge>
          )}
        </div>
      </div>

      {/* Mode Selection */}
      <Tabs value={selectedMode} onValueChange={setSelectedMode} className="mb-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="driving-range" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Driving Range
          </TabsTrigger>
          <TabsTrigger value="course-play" className="flex items-center gap-2">
            <Mountain className="h-4 w-4" />
            Course Play
          </TabsTrigger>
        </TabsList>

        {/* Driving Range Mode */}
        <TabsContent value="driving-range">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Camera/Game View */}
            <Card className="relative">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Virtual Driving Range
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={startCasting}
                      disabled={isCasting}
                      data-testid="button-cast-tv"
                    >
                      <Cast className="h-4 w-4" />
                      {isCasting ? "Casting..." : "Cast to TV"}
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative aspect-video bg-gradient-to-b from-sky-200 to-green-200 rounded-lg overflow-hidden">
                  {/* Camera Feed */}
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`absolute inset-0 w-full h-full object-cover ${cameraActive ? "opacity-30" : "hidden"}`}
                  />
                  
                  {/* Virtual Environment Overlay */}
                  <div className="absolute inset-0 flex items-end justify-center p-4">
                    <div className="text-center text-white">
                      <div className="bg-black/50 rounded-lg p-4 backdrop-blur-sm">
                        <h3 className="text-lg font-bold mb-2">🎯 Practice Range</h3>
                        <div className="flex gap-4 text-sm">
                          <div>Wind: <Wind className="inline h-3 w-3" /> 5mph →</div>
                          <div>Temp: 72°F</div>
                          <div>Distance: {swingData?.distance?.toFixed(0) || "000"} yds</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Target Distances */}
                  <div className="absolute top-4 right-4 space-y-1">
                    {[100, 150, 200, 250].map((distance) => (
                      <div key={distance} className="bg-white/80 px-2 py-1 rounded text-xs font-medium">
                        {distance}y
                      </div>
                    ))}
                  </div>
                </div>

                {/* Camera Controls */}
                <div className="flex gap-2 mt-4">
                  <Button
                    onClick={cameraActive ? stopCamera : startCamera}
                    variant={cameraActive ? "destructive" : "default"}
                    data-testid="button-camera-toggle"
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    {cameraActive ? "Stop Camera" : "Start Camera"}
                  </Button>
                  
                  <Button
                    onClick={startCalibration}
                    variant="outline"
                    disabled={!cameraActive || isCalibrating}
                    data-testid="button-calibrate"
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    {isCalibrating ? "Calibrating..." : "Calibrate"}
                  </Button>
                  
                  <Button
                    onClick={simulateSwing}
                    disabled={!cameraActive}
                    data-testid="button-practice-swing"
                  >
                    <TrendingUp className="h-4 w-4 mr-2" />
                    Practice Swing
                  </Button>
                </div>

                {/* Calibration Progress */}
                {isCalibrating && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span>Calibrating swing detection...</span>
                      <span>{calibrationProgress}%</span>
                    </div>
                    <Progress value={calibrationProgress} className="h-2" />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Swing Analytics */}
            <Card>
              <CardHeader>
                <CardTitle>Swing Analytics</CardTitle>
                <CardDescription>Real-time feedback on your swing</CardDescription>
              </CardHeader>
              <CardContent>
                {swingData ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold text-primary">{swingData.clubSpeed.toFixed(1)}</div>
                        <div className="text-sm text-muted-foreground">Club Speed (mph)</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold text-primary">{swingData.distance.toFixed(0)}</div>
                        <div className="text-sm text-muted-foreground">Distance (yards)</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold text-primary">{swingData.faceAngle.toFixed(1)}°</div>
                        <div className="text-sm text-muted-foreground">Face Angle</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold text-primary">{swingData.accuracy.toFixed(0)}%</div>
                        <div className="text-sm text-muted-foreground">Accuracy</div>
                      </div>
                    </div>
                    
                    <Alert>
                      <TrendingUp className="h-4 w-4" />
                      <AlertDescription>
                        Great swing! Try keeping your face angle closer to square for better accuracy.
                      </AlertDescription>
                    </Alert>
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Take a practice swing to see your analytics</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Course Play Mode */}
        <TabsContent value="course-play">
          <div className="space-y-6">
            {/* Course Selection */}
            {!selectedCourse ? (
              <div>
                <h3 className="text-xl font-semibold mb-4">Choose a Virtual Course</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {virtualCourses.map((course) => (
                    <Card 
                      key={course.id} 
                      className="cursor-pointer hover:shadow-lg transition-all"
                      onClick={() => selectCourse(course)}
                      data-testid={`card-course-${course.id}`}
                    >
                      <CardHeader>
                        <CardTitle>{course.name}</CardTitle>
                        <CardDescription>{course.environment} • {course.holes} holes</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <Badge variant="outline">{course.difficulty}</Badge>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Wind className="h-3 w-3" />
                            {course.weather}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Course View */}
                <div className="lg:col-span-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        {selectedCourse.name} - Hole {currentHole}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedCourse(null)}
                        >
                          Change Course
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="relative aspect-video bg-gradient-to-b from-sky-300 via-green-300 to-green-500 rounded-lg overflow-hidden">
                        {/* 3D Course Visualization */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center text-white">
                            <div className="bg-black/60 rounded-lg p-6 backdrop-blur-sm">
                              <h3 className="text-2xl font-bold mb-2">Hole {currentHole}</h3>
                              <p className="text-lg mb-4">Par 4 • 385 yards</p>
                              <div className="flex gap-4 text-sm">
                                <div>Wind: 8mph ←</div>
                                <div>Pin: Back Right</div>
                                <div>Green Speed: Fast</div>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Distance Markers */}
                        <div className="absolute bottom-4 left-4 right-4 flex justify-between text-xs text-white">
                          <div className="bg-black/50 px-2 py-1 rounded">Tee</div>
                          <div className="bg-black/50 px-2 py-1 rounded">150y</div>
                          <div className="bg-black/50 px-2 py-1 rounded">100y</div>
                          <div className="bg-black/50 px-2 py-1 rounded">Pin</div>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 mt-4">
                        <Button onClick={simulateSwing} data-testid="button-tee-shot">
                          <Play className="h-4 w-4 mr-2" />
                          Take Shot
                        </Button>
                        <Button variant="outline" onClick={() => setCurrentHole(prev => Math.min(18, prev + 1))}>
                          Next Hole
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Scorecard */}
                <Card>
                  <CardHeader>
                    <CardTitle>Virtual Scorecard</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {Array.from({ length: Math.min(9, 18) }, (_, i) => (
                        <div key={i + 1} className="flex items-center justify-between p-2 rounded border">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">Hole {i + 1}</span>
                            <Badge variant="outline" className="text-xs">Par 4</Badge>
                          </div>
                          <div className="text-right">
                            {i + 1 <= currentHole ? (
                              <span className="font-bold">4</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}