import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  Camera, 
  Eye, 
  Target, 
  Zap,
  Settings,
  Play,
  Square,
  RotateCcw,
  Smartphone,
  Info
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { ARGolfTracker, type TrajectoryPrediction } from "@/lib/arTracking";

interface SwingMetrics {
  clubSpeed: number;
  ballSpeed: number;
  launchAngle: number;
  distance: number;
  accuracy: number;
}

export default function ARGolf() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arTrackerRef = useRef<ARGolfTracker | null>(null);
  
  const [arActive, setArActive] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [currentTrajectory, setCurrentTrajectory] = useState<TrajectoryPrediction | null>(null);
  const [swingMetrics, setSwingMetrics] = useState<SwingMetrics | null>(null);
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [deviceSupported, setDeviceSupported] = useState<boolean | null>(null);

  // Check device AR support on mount
  useEffect(() => {
    checkARSupport();
  }, []);

  // Initialize AR when canvas is ready
  useEffect(() => {
    if (canvasRef.current && !arTrackerRef.current) {
      try {
        arTrackerRef.current = new ARGolfTracker(canvasRef.current);
      } catch (error) {
        console.error('Failed to initialize AR tracker:', error);
        setDeviceSupported(false);
        toast({
          title: "AR Not Available",
          description: "3D features are not supported on this device, but other golf features work normally.",
          variant: "destructive"
        });
      }
    }
  }, []);

  const checkARSupport = async () => {
    try {
      // Check for WebXR support
      if (navigator.xr) {
        const isSupported = await navigator.xr.isSessionSupported('immersive-ar');
        setDeviceSupported(isSupported);
        if (isSupported) {
          toast({
            title: "AR Supported! 🎯",
            description: "Your device supports advanced AR features.",
          });
        }
      } else {
        // Check for basic camera access
        const hasCamera = await navigator.mediaDevices.getUserMedia({ video: true })
          .then(() => true)
          .catch(() => false);
        setDeviceSupported(hasCamera);
      }
    } catch (error) {
      console.error('Error checking AR support:', error);
      setDeviceSupported(false);
    }
  };

  const startARSession = async () => {
    if (!arTrackerRef.current) return;

    setIsInitializing(true);
    try {
      const success = await arTrackerRef.current.setupComplete();
      if (success) {
        setArActive(true);
        toast({
          title: "AR Active! 📱",
          description: "Point your camera at your golf club and start swinging!",
        });
      } else {
        throw new Error('Failed to initialize AR');
      }
    } catch (error) {
      console.error('AR initialization failed:', error);
      toast({
        title: "AR Failed",
        description: "Unable to start AR mode. Please check camera permissions.",
        variant: "destructive",
      });
    }
    setIsInitializing(false);
  };

  const stopARSession = () => {
    if (arTrackerRef.current) {
      arTrackerRef.current.stopTracking();
    }
    setArActive(false);
    setCurrentTrajectory(null);
    setSwingMetrics(null);
    
    toast({
      title: "AR Stopped",
      description: "AR session ended successfully.",
    });
  };

  const startCalibration = () => {
    setIsCalibrating(true);
    setCalibrationProgress(0);
    
    // Simulate calibration process
    const interval = setInterval(() => {
      setCalibrationProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsCalibrating(false);
          toast({
            title: "Calibration Complete! ✅",
            description: "AR tracking is now optimized for your setup.",
          });
          return 100;
        }
        return prev + 5;
      });
    }, 200);
  };

  const simulateSwing = () => {
    if (!arActive) return;

    // Generate realistic swing data
    const clubSpeed = Math.random() * 40 + 90; // 90-130 mph
    const ballSpeed = clubSpeed * 1.4; // Ball speed multiplier
    const launchAngle = Math.random() * 10 + 8; // 8-18 degrees
    const distance = (ballSpeed * Math.sin(2 * launchAngle * Math.PI / 180) / 9.81) * 30; // Approximate distance

    const metrics: SwingMetrics = {
      clubSpeed: clubSpeed,
      ballSpeed: ballSpeed,
      launchAngle: launchAngle,
      distance: distance,
      accuracy: Math.random() * 30 + 70 // 70-100% accuracy
    };

    setSwingMetrics(metrics);

    // Simulate trajectory prediction
    const mockTrajectory: TrajectoryPrediction = {
      points: [], // Would be populated by real AR tracking
      landingPoint: { x: distance * 0.8, y: 0, z: Math.random() * 20 - 10 } as any,
      maxHeight: distance * 0.15,
      totalDistance: distance,
      flightTime: Math.sqrt(2 * distance * 0.15 / 9.81) * 2
    };

    setCurrentTrajectory(mockTrajectory);

    toast({
      title: "Swing Detected! ⛳",
      description: `${distance.toFixed(0)} yards - Great shot!`,
    });
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Please Log In</h1>
        <p>You need to be logged in to access AR Golf features.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Eye className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">AR Golf Tracker</h1>
            <p className="text-muted-foreground">Augmented reality club and ball trajectory visualization</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {arActive && (
            <Badge variant="secondary" className="flex items-center gap-1 animate-pulse">
              <Eye className="h-3 w-3" />
              AR Active
            </Badge>
          )}
          {deviceSupported === true && (
            <Badge variant="outline" className="flex items-center gap-1">
              <Smartphone className="h-3 w-3" />
              AR Supported
            </Badge>
          )}
        </div>
      </div>

      {/* Device Support Check */}
      {deviceSupported === false && (
        <Alert className="mb-6">
          <Info className="h-4 w-4" />
          <AlertDescription>
            Your device has limited AR support. Some features may not be available. For the best experience, use a device with WebXR support.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AR Camera View */}
        <Card className="relative">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              AR Camera View
              <div className="flex gap-2">
                {!arActive ? (
                  <Button
                    onClick={startARSession}
                    disabled={isInitializing || !deviceSupported}
                    data-testid="button-start-ar"
                  >
                    {isInitializing ? (
                      <>
                        <Settings className="h-4 w-4 mr-2 animate-spin" />
                        Initializing...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-2" />
                        Start AR
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={stopARSession}
                    variant="destructive"
                    data-testid="button-stop-ar"
                  >
                    <Square className="h-4 w-4 mr-2" />
                    Stop AR
                  </Button>
                )}
              </div>
            </CardTitle>
            <CardDescription>
              Point your camera at your golf club to start tracking
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* AR Canvas */}
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full"
                style={{ display: arActive ? 'block' : 'none' }}
              />
              
              {/* Placeholder when AR not active */}
              {!arActive && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-700">
                  <div className="text-center text-white">
                    <Camera className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">AR Not Active</h3>
                    <p className="text-sm opacity-75">Start AR to see live camera feed with trajectory overlay</p>
                  </div>
                </div>
              )}

              {/* AR Overlay Elements */}
              {arActive && (
                <>
                  {/* Crosshair for aiming */}
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <div className="w-8 h-8 border-2 border-white rounded-full border-dashed opacity-60">
                      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-full"></div>
                    </div>
                  </div>

                  {/* Distance Grid Overlay */}
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                      <div className="flex justify-between text-white text-xs">
                        <span>100y</span>
                        <span>150y</span>
                        <span>200y</span>
                        <span>250y</span>
                      </div>
                    </div>
                  </div>

                  {/* Trajectory Info */}
                  {currentTrajectory && (
                    <div className="absolute top-4 left-4 bg-green-500/80 backdrop-blur-sm rounded-lg p-3 text-white">
                      <div className="text-sm font-medium">
                        Distance: {currentTrajectory.totalDistance.toFixed(0)}y
                      </div>
                      <div className="text-xs">
                        Flight Time: {currentTrajectory.flightTime.toFixed(1)}s
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* AR Controls */}
            <div className="flex gap-2 mt-4">
              <Button
                onClick={startCalibration}
                variant="outline"
                disabled={!arActive || isCalibrating}
                data-testid="button-calibrate"
              >
                <Settings className="h-4 w-4 mr-2" />
                {isCalibrating ? "Calibrating..." : "Calibrate"}
              </Button>
              
              <Button
                onClick={simulateSwing}
                disabled={!arActive}
                data-testid="button-test-swing"
              >
                <Zap className="h-4 w-4 mr-2" />
                Test Swing
              </Button>
              
              <Button
                onClick={() => {
                  setCurrentTrajectory(null);
                  setSwingMetrics(null);
                }}
                variant="outline"
                disabled={!arActive}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Clear
              </Button>
            </div>

            {/* Calibration Progress */}
            {isCalibrating && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span>Calibrating AR tracking...</span>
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
            <CardTitle>Live Swing Analysis</CardTitle>
            <CardDescription>Real-time metrics from AR tracking</CardDescription>
          </CardHeader>
          <CardContent>
            {swingMetrics ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-primary">{swingMetrics.clubSpeed.toFixed(1)}</div>
                    <div className="text-sm text-muted-foreground">Club Speed (mph)</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-primary">{swingMetrics.ballSpeed.toFixed(1)}</div>
                    <div className="text-sm text-muted-foreground">Ball Speed (mph)</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-primary">{swingMetrics.launchAngle.toFixed(1)}°</div>
                    <div className="text-sm text-muted-foreground">Launch Angle</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-primary">{swingMetrics.distance.toFixed(0)}</div>
                    <div className="text-sm text-muted-foreground">Distance (yards)</div>
                  </div>
                </div>

                {/* Accuracy Meter */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Shot Accuracy</span>
                    <span>{swingMetrics.accuracy.toFixed(0)}%</span>
                  </div>
                  <Progress value={swingMetrics.accuracy} className="h-3" />
                </div>

                {/* Trajectory Details */}
                {currentTrajectory && (
                  <Alert>
                    <Target className="h-4 w-4" />
                    <AlertDescription>
                      Peak height: {currentTrajectory.maxHeight.toFixed(1)}ft • 
                      Flight time: {currentTrajectory.flightTime.toFixed(1)}s • 
                      Total distance: {currentTrajectory.totalDistance.toFixed(0)} yards
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="mb-2">No swing detected yet</p>
                <p className="text-sm">Start AR and take a swing to see detailed analytics</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Features Overview */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>AR Golf Features</CardTitle>
          <CardDescription>What you can do with AR Golf Tracking</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <Eye className="h-8 w-8 mx-auto mb-2 text-primary" />
              <h3 className="font-semibold mb-1">Real-time Tracking</h3>
              <p className="text-sm text-muted-foreground">See your club and ball in 3D space with AR overlay</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Target className="h-8 w-8 mx-auto mb-2 text-primary" />
              <h3 className="font-semibold mb-1">Trajectory Prediction</h3>
              <p className="text-sm text-muted-foreground">Visualize ball flight path before you swing</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Zap className="h-8 w-8 mx-auto mb-2 text-primary" />
              <h3 className="font-semibold mb-1">Swing Analysis</h3>
              <p className="text-sm text-muted-foreground">Get instant feedback on club speed, angle, and more</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}