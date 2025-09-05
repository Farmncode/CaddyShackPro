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
                <div className="relative aspect-video rounded-lg overflow-hidden" style={{ background: 'linear-gradient(to bottom, #87CEEB 0%, #98FB98 30%, #228B22 100%)' }}>
                  {/* Camera Feed */}
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`absolute inset-0 w-full h-full object-cover ${cameraActive ? "opacity-30" : "hidden"}`}
                  />
                  
                  {/* Enhanced Driving Range Visual Design */}
                  <div className="absolute inset-0">
                    {/* Sky and Clouds */}
                    <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, #87CEEB 0%, #E6E6FA 40%, #90EE90 70%, #228B22 100%)' }}>
                      {/* Clouds */}
                      <div className="absolute top-4 left-8 w-16 h-8 bg-white/60 rounded-full opacity-80"></div>
                      <div className="absolute top-6 right-12 w-12 h-6 bg-white/50 rounded-full opacity-70"></div>
                    </div>
                    
                    {/* Background Mountains and Trees */}
                    <div className="absolute bottom-0 left-0 right-0 h-1/3">
                      {/* Mountains */}
                      <div className="absolute bottom-1/2 left-0 right-0 h-1/2 opacity-40">
                        <div className="absolute bottom-0 left-1/4 w-20 h-16 bg-gray-600 clip-triangle"></div>
                        <div className="absolute bottom-0 right-1/4 w-16 h-12 bg-gray-500 clip-triangle"></div>
                      </div>
                      
                      {/* Tree Line */}
                      <div className="flex justify-around items-end h-full opacity-70">
                        {[...Array(12)].map((_, i) => (
                          <div key={i} className="rounded-t-full" style={{ 
                            width: `${Math.random() * 8 + 8}px`, 
                            height: `${Math.random() * 20 + 25}px`,
                            background: i % 3 === 0 ? 'linear-gradient(to top, #1a4d1a, #2d5a2d)' : 'linear-gradient(to top, #0f3a0f, #1e4a1e)'
                          }}></div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Driving Range Field with Perspective */}
                    <div className="absolute bottom-0 left-0 w-full h-2/3">
                      {/* Main Range Grass with Realistic Perspective */}
                      <div className="absolute inset-0" style={{ 
                        background: 'linear-gradient(to top, #1e5b1e 0%, #2d7d2d 30%, #4a944a 60%, #6bb86b 100%)',
                        clipPath: 'polygon(5% 100%, 95% 100%, 80% 20%, 20% 20%)'
                      }}></div>
                      
                      {/* Range Dividers (practice bays) */}
                      <div className="absolute inset-0">
                        {[...Array(5)].map((_, i) => (
                          <div key={i} className="absolute bottom-0 h-1/2 w-0.5 bg-white/30" style={{ left: `${20 + i * 15}%` }}></div>
                        ))}
                      </div>
                      
                      {/* Target Greens with Distance Markers */}
                      <div className="absolute inset-0">
                        {[
                          { dist: 100, pos: '70%', size: 'w-8 h-5' },
                          { dist: 150, pos: '55%', size: 'w-6 h-4' },
                          { dist: 200, pos: '40%', size: 'w-5 h-3' },
                          { dist: 250, pos: '28%', size: 'w-4 h-2' }
                        ].map((target) => (
                          <div key={target.dist} className="absolute left-1/2 transform -translate-x-1/2" style={{ bottom: target.pos }}>
                            {/* Target Green Circle */}
                            <div className={`${target.size} bg-green-400 rounded-full border-2 border-white shadow-lg relative`}>
                              {/* Flag Pin */}
                              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                                <div className="w-0.5 h-4 bg-gray-700"></div>
                                <div className="absolute top-0 left-0.5 w-2 h-1.5 bg-red-500 rounded-r"></div>
                              </div>
                              
                              {/* Target Rings */}
                              <div className="absolute inset-1 rounded-full border border-white/50"></div>
                            </div>
                            
                            {/* Distance Yardage Sign */}
                            <div className="absolute -bottom-5 left-1/2 transform -translate-x-1/2 bg-white/95 px-1.5 py-0.5 rounded text-xs font-bold text-black shadow-md">
                              {target.dist}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Golf Tee Box Area */}
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-24 h-12">
                        <div className="w-full h-full bg-green-700 rounded-t-xl border-2 border-green-800 relative shadow-lg">
                          {/* Tee Markers (different tees) */}
                          <div className="absolute top-1 left-1/2 transform -translate-x-1/2 flex gap-1.5">
                            <div className="w-1 h-1 bg-white rounded-full shadow-sm" title="White Tees"></div>
                            <div className="w-1 h-1 bg-blue-500 rounded-full shadow-sm" title="Blue Tees"></div>
                            <div className="w-1 h-1 bg-red-500 rounded-full shadow-sm" title="Red Tees"></div>
                            <div className="w-1 h-1 bg-black rounded-full shadow-sm" title="Black Tees"></div>
                          </div>
                          
                          {/* Golf Ball on Tee */}
                          <div className="absolute top-6 left-1/2 transform -translate-x-1/2">
                            <div className="w-1.5 h-1.5 bg-white rounded-full shadow-md relative">
                              {/* Tee underneath */}
                              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0.5 h-2 bg-yellow-600"></div>
                            </div>
                          </div>
                          
                          {/* Range Mat Pattern */}
                          <div className="absolute inset-1 border border-green-600 rounded-lg opacity-50"></div>
                        </div>
                      </div>
                      
                      {/* Ball Trajectory Visualization */}
                      {swingData && (
                        <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2">
                          {/* Ball in Flight */}
                          <div className="w-2 h-2 bg-white rounded-full shadow-lg animate-pulse relative">
                            {/* Motion Blur Effect */}
                            <div className="absolute -left-2 top-0 w-4 h-2 bg-white/30 rounded-full blur-sm"></div>
                          </div>
                          
                          {/* Trajectory Arc Path */}
                          <svg className="absolute -top-16 -left-16 w-32 h-32 pointer-events-none">
                            <defs>
                              <linearGradient id="trajectoryGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="rgba(255,255,255,0.8)" />
                                <stop offset="100%" stopColor="rgba(255,255,255,0.2)" />
                              </linearGradient>
                            </defs>
                            <path
                              d={`M 16 28 Q 16 8 ${Math.min(28, swingData.distance / 12)} 20`}
                              stroke="url(#trajectoryGradient)"
                              strokeWidth="2"
                              fill="none"
                              strokeDasharray="2,2"
                              className="animate-pulse"
                            />
                          </svg>
                          
                          {/* Landing Spot Indicator */}
                          <div className="absolute" style={{ 
                            left: `${Math.min(200, swingData.distance / 2)}px`,
                            top: `${Math.max(-10, -swingData.distance / 20)}px`
                          }}>
                            <div className="w-3 h-3 border-2 border-white rounded-full bg-yellow-400/70 animate-ping"></div>
                          </div>
                        </div>
                      )}
                      
                      {/* Range Equipment (ball baskets, etc.) */}
                      <div className="absolute bottom-2 left-4">
                        <div className="w-4 h-3 bg-gray-600 rounded-sm relative">
                          <div className="absolute top-0.5 left-0.5 right-0.5 bottom-0.5 bg-gray-400 rounded-sm"></div>
                          <div className="absolute top-1 left-1 w-0.5 h-0.5 bg-white rounded-full"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Enhanced Info Overlay */}
                  <div className="absolute bottom-3 left-3 right-3">
                    <div className="bg-black/80 backdrop-blur-md rounded-xl p-3 border border-white/20">
                      <div className="flex items-center justify-between text-white text-sm">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <Wind className="h-4 w-4 text-blue-300" />
                            <span>5mph →</span>
                          </div>
                          <div className="text-green-300">72°F</div>
                        </div>
                        <div className="flex items-center gap-2 text-yellow-300 font-bold">
                          <Target className="h-4 w-4" />
                          <span>{swingData?.distance?.toFixed(0) || "000"} yds</span>
                        </div>
                      </div>
                    </div>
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
                      <div className="relative aspect-video rounded-lg overflow-hidden" style={{ background: 'linear-gradient(to bottom, #87CEEB 0%, #98FB98 20%, #228B22 100%)' }}>
                        {/* Enhanced 3D Golf Course Hole Visualization */}
                        <div className="absolute inset-0">
                          {/* Sky with Realistic Atmosphere */}
                          <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, #4a90e2 0%, #87CEEB 30%, #e6f3ff 60%, #90EE90 80%, #228B22 100%)' }}>
                            {/* Clouds in Sky */}
                            <div className="absolute top-6 left-12 w-20 h-10 bg-white/70 rounded-full opacity-80"></div>
                            <div className="absolute top-8 right-16 w-16 h-8 bg-white/60 rounded-full opacity-70"></div>
                            <div className="absolute top-12 left-1/3 w-12 h-6 bg-white/50 rounded-full opacity-60"></div>
                          </div>
                          
                          {/* Course Environment Based on Selected Course */}
                          {selectedCourse?.id === 'pebble-beach' && (
                            <>
                              {/* Ocean Background */}
                              <div className="absolute top-1/3 left-0 right-0 h-1/4" style={{ background: 'linear-gradient(to bottom, #1e40af, #3b82f6, #60a5fa)' }}>
                                {/* Ocean Waves */}
                                <div className="absolute bottom-0 left-0 right-0 h-2 bg-white/30 rounded-full animate-pulse"></div>
                              </div>
                              {/* Coastal Cliffs */}
                              <div className="absolute top-1/2 right-8 w-16 h-20 bg-gray-600 opacity-70" style={{ clipPath: 'polygon(0 100%, 60% 100%, 100% 0, 20% 0)' }}></div>
                            </>
                          )}
                          
                          {selectedCourse?.id === 'augusta-national' && (
                            <>
                              {/* Pine Trees Background */}
                              <div className="absolute top-1/2 left-0 right-0 h-1/3">
                                {[...Array(15)].map((_, i) => (
                                  <div key={i} className="absolute bottom-0" style={{ 
                                    left: `${i * 7}%`, 
                                    width: '4px', 
                                    height: `${20 + Math.random() * 15}px`,
                                    background: 'linear-gradient(to top, #1a4d1a, #2d5a2d)',
                                    clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)'
                                  }}></div>
                                ))}
                              </div>
                              {/* Augusta's Famous Azaleas */}
                              <div className="absolute bottom-1/3 left-4 w-8 h-4 bg-pink-400 rounded-full opacity-60"></div>
                              <div className="absolute bottom-1/4 right-8 w-6 h-3 bg-purple-400 rounded-full opacity-50"></div>
                            </>
                          )}
                          
                          {selectedCourse?.id === 'st-andrews' && (
                            <>
                              {/* Scottish Links Landscape */}
                              <div className="absolute top-1/2 left-0 right-0 h-1/4 bg-yellow-100 opacity-40"></div>
                              {/* Rolling Hills */}
                              <div className="absolute top-1/2 left-1/4 w-32 h-8 bg-green-400 rounded-full opacity-60"></div>
                              <div className="absolute top-3/5 right-1/4 w-24 h-6 bg-green-500 rounded-full opacity-50"></div>
                              {/* Old Course Hotel */}
                              <div className="absolute top-1/3 right-12 w-8 h-12 bg-gray-400 opacity-60"></div>
                            </>
                          )}
                          
                          {/* Golf Hole Layout with Realistic Perspective */}
                          <div className="absolute bottom-0 left-0 w-full h-3/4">
                            {/* Fairway with Perspective */}
                            <div className="absolute inset-0" style={{ 
                              background: 'linear-gradient(to top, #1e6b1e 0%, #2d7d2d 40%, #4a944a 70%, #6bb86b 100%)',
                              clipPath: 'polygon(20% 100%, 80% 100%, 70% 30%, 60% 25%, 40% 25%, 30% 30%)'
                            }}></div>
                            
                            {/* Rough Areas */}
                            <div className="absolute inset-0">
                              <div className="absolute left-0 top-1/3 w-1/4 h-2/3" style={{ 
                                background: 'linear-gradient(45deg, #2d5a2d, #1e4a1e)',
                                clipPath: 'polygon(0 100%, 80% 100%, 60% 20%, 0 40%)'
                              }}></div>
                              <div className="absolute right-0 top-1/3 w-1/4 h-2/3" style={{ 
                                background: 'linear-gradient(-45deg, #2d5a2d, #1e4a1e)',
                                clipPath: 'polygon(20% 100%, 100% 100%, 100% 40%, 40% 20%)'
                              }}></div>
                            </div>
                            
                            {/* Sand Bunkers */}
                            <div className="absolute bottom-1/3 left-1/4 w-12 h-6 bg-yellow-200 rounded-full border border-yellow-300 shadow-inner"></div>
                            <div className="absolute bottom-1/2 right-1/3 w-8 h-4 bg-yellow-200 rounded-full border border-yellow-300 shadow-inner"></div>
                            
                            {/* Water Hazard (for applicable holes) */}
                            {currentHole % 3 === 0 && (
                              <div className="absolute bottom-1/4 left-1/3 w-24 h-8 bg-blue-400 rounded-full border-2 border-blue-500 shadow-lg">
                                {/* Water Sparkle Effect */}
                                <div className="absolute top-1 left-2 w-1 h-1 bg-white rounded-full animate-ping"></div>
                                <div className="absolute top-2 right-3 w-0.5 h-0.5 bg-white rounded-full animate-pulse"></div>
                              </div>
                            )}
                            
                            {/* Trees and Landscaping */}
                            <div className="absolute top-1/4 left-8">
                              <div className="w-3 h-8 bg-green-800 rounded-t-full"></div>
                              <div className="absolute top-0 left-0.5 w-2 h-6 bg-green-600 rounded-t-full"></div>
                            </div>
                            <div className="absolute top-1/3 right-12">
                              <div className="w-4 h-10 bg-green-800 rounded-t-full"></div>
                              <div className="absolute top-0 left-1 w-2 h-7 bg-green-600 rounded-t-full"></div>
                            </div>
                            
                            {/* Green with Pin */}
                            <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2">
                              {/* Green Surface */}
                              <div className="w-16 h-12 bg-green-400 rounded-full border-2 border-green-500 shadow-lg relative">
                                {/* Green Contours */}
                                <div className="absolute inset-1 rounded-full border border-green-300/50"></div>
                                <div className="absolute inset-2 rounded-full border border-green-200/30"></div>
                                
                                {/* Pin with Flag */}
                                <div className="absolute top-3 left-1/2 transform -translate-x-1/2">
                                  <div className="w-0.5 h-8 bg-gray-700 shadow-md"></div>
                                  <div className="absolute top-0 left-0.5 w-4 h-3 bg-red-500 rounded-r border border-red-600">
                                    <div className="absolute top-0.5 left-0.5 text-xs text-white font-bold">{currentHole}</div>
                                  </div>
                                </div>
                                
                                {/* Hole Cup */}
                                <div className="absolute top-6 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-black rounded-full shadow-inner"></div>
                              </div>
                            </div>
                            
                            {/* Tee Box */}
                            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-20 h-8">
                              <div className="w-full h-full bg-green-600 rounded-t-xl border-2 border-green-700 relative shadow-lg">
                                {/* Tee Markers */}
                                <div className="absolute top-1 left-1/2 transform -translate-x-1/2 flex gap-1">
                                  <div className="w-1 h-1 bg-white rounded-full" title="White Tees"></div>
                                  <div className="w-1 h-1 bg-blue-500 rounded-full" title="Blue Tees"></div>
                                  <div className="w-1 h-1 bg-red-500 rounded-full" title="Red Tees"></div>
                                </div>
                                
                                {/* Golf Ball */}
                                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-white rounded-full shadow-md"></div>
                              </div>
                            </div>
                            
                            {/* Distance Markers Along Fairway */}
                            <div className="absolute bottom-1/4 left-1/3 transform -translate-x-1/2">
                              <div className="w-2 h-3 bg-white rounded border border-gray-300 text-xs text-center font-bold flex items-center justify-center" style={{ fontSize: '6px' }}>150</div>
                            </div>
                            <div className="absolute bottom-1/6 left-2/5 transform -translate-x-1/2">
                              <div className="w-2 h-3 bg-white rounded border border-gray-300 text-xs text-center font-bold flex items-center justify-center" style={{ fontSize: '6px' }}>100</div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Course Information Overlay */}
                        <div className="absolute top-4 left-4 right-4">
                          <div className="bg-black/80 backdrop-blur-md rounded-xl p-4 border border-white/20">
                            <div className="text-center text-white">
                              <h3 className="text-xl font-bold mb-1">Hole {currentHole}</h3>
                              <p className="text-sm mb-3">Par 4 • 385 yards • Handicap 8</p>
                              <div className="grid grid-cols-3 gap-3 text-xs">
                                <div className="flex items-center gap-1">
                                  <Wind className="h-3 w-3 text-blue-300" />
                                  <span>8mph ←</span>
                                </div>
                                <div className="text-green-300">Pin: Back Right</div>
                                <div className="text-yellow-300">Green: Fast</div>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Distance Markers at Bottom */}
                        <div className="absolute bottom-3 left-4 right-4 flex justify-between text-xs">
                          <div className="bg-black/70 backdrop-blur-sm px-2 py-1 rounded border border-white/30 text-white font-medium">Tee</div>
                          <div className="bg-black/70 backdrop-blur-sm px-2 py-1 rounded border border-white/30 text-white font-medium">150y</div>
                          <div className="bg-black/70 backdrop-blur-sm px-2 py-1 rounded border border-white/30 text-white font-medium">100y</div>
                          <div className="bg-black/70 backdrop-blur-sm px-2 py-1 rounded border border-white/30 text-white font-medium">Pin</div>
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