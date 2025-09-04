import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Camera, RotateCcw, Target, Play, Square, Download, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface BallPosition {
  x: number;
  y: number;
  timestamp: number;
  confidence: number;
}

interface TrajectoryPoint {
  x: number;
  y: number;
  timestamp: number;
  velocity?: number;
  angle?: number;
}

export function BallTracer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number>(0);
  const detectionWorkerRef = useRef<Worker | null>(null);
  
  const [isTracking, setIsTracking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [currentCamera, setCurrentCamera] = useState<'front' | 'back'>('back');
  const [ballPosition, setBallPosition] = useState<BallPosition | null>(null);
  const [trajectory, setTrajectory] = useState<TrajectoryPoint[]>([]);
  const [detectionSettings, setDetectionSettings] = useState({
    sensitivity: 0.7,
    ballSize: 20,
    trackingSpeed: 'normal' as 'slow' | 'normal' | 'fast'
  });
  const [stats, setStats] = useState({
    ballSpeed: 0,
    maxHeight: 0,
    distance: 0,
    flightTime: 0
  });
  const [cameraPermission, setCameraPermission] = useState<'granted' | 'denied' | 'prompt' | 'loading'>('prompt');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  
  const { toast } = useToast();

  // Initialize camera access and get available devices
  const initializeCamera = useCallback(async () => {
    try {
      console.log('Initializing camera...', { currentCamera });
      setCameraPermission('loading');
      
      // Check if mediaDevices is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API not supported in this browser');
      }
      
      // Request camera permissions with fallback constraints
      let constraints = {
        video: { 
          facingMode: currentCamera === 'front' ? 'user' : 'environment',
          width: { ideal: 1920, min: 640 },
          height: { ideal: 1080, min: 480 },
          frameRate: { ideal: 60, min: 15 }
        },
        audio: false 
      };
      
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (facingModeError) {
        console.warn('Facing mode constraint failed, trying basic video:', facingModeError);
        // Fallback to basic video constraints without facingMode
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 1920, min: 640 },
            height: { ideal: 1080, min: 480 },
            frameRate: { ideal: 30, min: 15 }
          }, 
          audio: false 
        });
      }
      
      console.log('Camera stream obtained:', stream.getVideoTracks()[0]?.getSettings());
      setCameraPermission('granted');
      
      // Get available cameras
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      setAvailableCameras(videoDevices);
      console.log('Available cameras:', videoDevices.length);
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        
        // Add error handler for video element
        videoRef.current.onerror = (e) => {
          console.error('Video element error:', e);
        };
        
        videoRef.current.onloadedmetadata = () => {
          console.log('Video metadata loaded:', {
            width: videoRef.current?.videoWidth,
            height: videoRef.current?.videoHeight
          });
          
          if (canvasRef.current && videoRef.current) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
          }
        };
        
        // Force play if needed
        try {
          await videoRef.current.play();
          console.log('Video playing successfully');
        } catch (playError) {
          console.warn('Video autoplay failed, user interaction may be required:', playError);
        }
      }
      
      toast({
        title: "Camera Initialized",
        description: `Camera is ready for ball tracking (${videoDevices.length} cameras available)`,
      });
      
    } catch (error) {
      console.error('Camera initialization failed:', error);
      setCameraPermission('denied');
      
      let errorMessage = "Please enable camera permissions to use ball tracking";
      if (error instanceof Error) {
        if (error.name === 'NotFoundError') {
          errorMessage = "No camera found on this device";
        } else if (error.name === 'NotAllowedError') {
          errorMessage = "Camera access was denied. Please allow camera permissions and try again";
        } else if (error.name === 'NotSupportedError') {
          errorMessage = "Camera is not supported in this browser or context";
        } else if (error.message.includes('not supported')) {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Camera Access Failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  }, [currentCamera, toast]);

  // Switch between front and back cameras
  const switchCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    
    const newCamera = currentCamera === 'front' ? 'back' : 'front';
    setCurrentCamera(newCamera);
    
    // Reinitialize with new camera
    setTimeout(() => {
      initializeCamera();
    }, 100);
  }, [currentCamera, initializeCamera]);

  // Ball detection using color and motion analysis
  const detectBall = useCallback((ctx: CanvasRenderingContext2D, imageData: ImageData) => {
    const { data, width, height } = imageData;
    const ballPositions: BallPosition[] = [];
    
    // Ball detection algorithm - looking for white/bright circular objects
    for (let y = 0; y < height; y += 4) {
      for (let x = 0; x < width; x += 4) {
        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        // Check for white/bright objects (golf ball characteristics)
        const brightness = (r + g + b) / 3;
        const isWhite = r > 200 && g > 200 && b > 200 && brightness > 220;
        
        if (isWhite) {
          // Check surrounding pixels for circular pattern
          let circularScore = 0;
          const radius = detectionSettings.ballSize / 2;
          
          for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
            const checkX = Math.round(x + Math.cos(angle) * radius);
            const checkY = Math.round(y + Math.sin(angle) * radius);
            
            if (checkX >= 0 && checkX < width && checkY >= 0 && checkY < height) {
              const checkI = (checkY * width + checkX) * 4;
              const checkBrightness = (data[checkI] + data[checkI + 1] + data[checkI + 2]) / 3;
              if (checkBrightness > 180) circularScore++;
            }
          }
          
          if (circularScore >= 6) {
            ballPositions.push({
              x,
              y,
              timestamp: Date.now(),
              confidence: Math.min(circularScore / 8, 1)
            });
          }
        }
      }
    }
    
    // Find the most likely ball position
    if (ballPositions.length > 0) {
      const bestPosition = ballPositions.reduce((best, current) => 
        current.confidence > best.confidence ? current : best
      );
      
      setBallPosition(bestPosition);
      return bestPosition;
    }
    
    return null;
  }, [detectionSettings]);

  // Update trajectory and calculate stats
  const updateTrajectory = useCallback((position: BallPosition) => {
    setTrajectory(prev => {
      const newTrajectory = [...prev, {
        x: position.x,
        y: position.y,
        timestamp: position.timestamp
      }].slice(-100); // Keep last 100 points
      
      // Calculate stats
      if (newTrajectory.length > 1) {
        const latest = newTrajectory[newTrajectory.length - 1];
        const previous = newTrajectory[newTrajectory.length - 2];
        const deltaTime = (latest.timestamp - previous.timestamp) / 1000;
        const deltaX = latest.x - previous.x;
        const deltaY = latest.y - previous.y;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const speed = distance / deltaTime;
        
        setStats(prevStats => ({
          ballSpeed: speed,
          maxHeight: Math.min(...newTrajectory.map(p => p.y)),
          distance: Math.sqrt(
            Math.pow(newTrajectory[newTrajectory.length - 1].x - newTrajectory[0].x, 2) +
            Math.pow(newTrajectory[newTrajectory.length - 1].y - newTrajectory[0].y, 2)
          ),
          flightTime: (latest.timestamp - newTrajectory[0].timestamp) / 1000
        }));
      }
      
      return newTrajectory;
    });
  }, []);

  // Main tracking loop
  const trackBall = useCallback(() => {
    if (!isTracking || !videoRef.current || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;
    
    // Draw current video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Get image data for ball detection
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const detectedBall = detectBall(ctx, imageData);
    
    if (detectedBall) {
      updateTrajectory(detectedBall);
      
      // Draw ball indicator
      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(detectedBall.x, detectedBall.y, detectionSettings.ballSize, 0, Math.PI * 2);
      ctx.stroke();
      
      // Draw crosshair
      ctx.strokeStyle = '#ff0000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(detectedBall.x - 20, detectedBall.y);
      ctx.lineTo(detectedBall.x + 20, detectedBall.y);
      ctx.moveTo(detectedBall.x, detectedBall.y - 20);
      ctx.lineTo(detectedBall.x, detectedBall.y + 20);
      ctx.stroke();
    }
    
    // Draw trajectory
    if (trajectory.length > 1) {
      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trajectory[0].x, trajectory[0].y);
      
      for (let i = 1; i < trajectory.length; i++) {
        ctx.lineTo(trajectory[i].x, trajectory[i].y);
      }
      ctx.stroke();
      
      // Draw trajectory points
      trajectory.forEach((point, index) => {
        ctx.fillStyle = `rgba(255, 255, 0, ${0.3 + (index / trajectory.length) * 0.7})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    
    animationRef.current = requestAnimationFrame(trackBall);
  }, [isTracking, detectBall, updateTrajectory, trajectory, detectionSettings]);

  // Start/stop tracking
  const toggleTracking = useCallback(() => {
    if (isTracking) {
      setIsTracking(false);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    } else {
      setIsTracking(true);
      setTrajectory([]);
      setStats({ ballSpeed: 0, maxHeight: 0, distance: 0, flightTime: 0 });
      trackBall();
    }
  }, [isTracking, trackBall]);

  // Clear trajectory
  const clearTrajectory = useCallback(() => {
    setTrajectory([]);
    setBallPosition(null);
    setStats({ ballSpeed: 0, maxHeight: 0, distance: 0, flightTime: 0 });
  }, []);

  // Download trajectory data
  const downloadData = useCallback(() => {
    const data = {
      trajectory,
      stats,
      settings: detectionSettings,
      timestamp: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ball-trajectory-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [trajectory, stats, detectionSettings]);

  // Initialize camera on component mount
  useEffect(() => {
    // Auto-initialize camera on component mount
    const timer = setTimeout(() => {
      initializeCamera();
    }, 100);
    
    return () => {
      clearTimeout(timer);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [initializeCamera]);

  // Update tracking loop when tracking state changes
  useEffect(() => {
    if (isTracking) {
      trackBall();
    }
  }, [isTracking, trackBall]);

  if (cameraPermission === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mb-4"></div>
        <h2 className="text-2xl font-bold mb-2">Initializing Camera...</h2>
        <p className="text-gray-600 text-center">
          Please allow camera access when prompted by your browser.
        </p>
      </div>
    );
  }

  if (cameraPermission === 'denied') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <Camera className="h-16 w-16 text-gray-400 mb-4" />
        <h2 className="text-2xl font-bold mb-2">Camera Access Required</h2>
        <p className="text-gray-600 text-center mb-4">
          The ball tracer needs camera access to work. Please enable camera permissions and try again.
        </p>
        <div className="space-y-2">
          <Button onClick={initializeCamera} className="w-full">
            <Camera className="mr-2 h-4 w-4" />
            Try Again
          </Button>
          <p className="text-xs text-gray-500 text-center">
            Check your browser settings if the camera permission dialog doesn't appear.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto p-4 space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Ball Tracer</h1>
          <p className="text-gray-600">Advanced golf ball tracking technology</p>
        </div>
        <Badge variant={isTracking ? "default" : "secondary"}>
          {isTracking ? "Tracking Active" : "Ready"}
        </Badge>
      </div>

      {/* Video Display */}
      <Card>
        <CardContent className="p-0 relative">
          <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              data-testid="camera-video"
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              data-testid="tracking-canvas"
            />
            
            {/* Camera Controls - Always visible */}
            <div className="absolute top-4 right-4 flex space-x-2 z-10">
              <Button
                size="sm"
                variant="secondary"
                onClick={switchCamera}
                className="bg-black/70 hover:bg-black/90 text-white border-white/20"
                data-testid="button-switch-camera"
                disabled={cameraPermission !== 'granted'}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Badge variant="outline" className="bg-black/70 text-white border-white/20">
                {currentCamera === 'front' ? 'Front' : 'Back'} Camera
              </Badge>
            </div>
            
            {/* Camera Status Overlay and Manual Controls */}
            <div className="absolute inset-0 flex items-center justify-center z-20">
              {cameraPermission === 'loading' && (
                <div className="text-center text-white">
                  <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mb-4 mx-auto"></div>
                  <p className="text-lg font-semibold mb-2">AI Scanning...</p>
                  <p className="text-sm opacity-80">Initializing camera for ball tracking</p>
                </div>
              )}
              {(cameraPermission === 'prompt' || cameraPermission === 'denied') && (
                <div className="text-center text-white">
                  <div className="w-32 h-32 border-2 border-dashed border-white/50 rounded-full flex items-center justify-center mb-4 mx-auto relative">
                    <div className="absolute inset-4 border border-white/30 rounded-full flex items-center justify-center">
                      <div className="w-3 h-3 bg-white/60 rounded-full"></div>
                    </div>
                    <div className="absolute top-8 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                      <Camera className="h-6 w-6 text-white/60" />
                    </div>
                  </div>
                  <p className="text-lg font-semibold mb-2">
                    {cameraPermission === 'denied' ? 'Camera Access Denied' : 'Scanning for golf ball...'}
                  </p>
                  <Button
                    onClick={initializeCamera}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-full font-semibold"
                  >
                    {cameraPermission === 'denied' ? 'Retry Camera Access' : 'Manual Lock'}
                  </Button>
                  <p className="text-xs opacity-60 mt-2">
                    AI automatically detecting golf balls
                  </p>
                </div>
              )}
            </div>
            
            {/* Ball Position Indicator */}
            {ballPosition && (
              <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg">
                <div className="text-sm">
                  Ball Position: ({ballPosition.x}, {ballPosition.y})
                </div>
                <div className="text-xs">
                  Confidence: {(ballPosition.confidence * 100).toFixed(1)}%
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Control Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button 
              onClick={toggleTracking} 
              className="w-full"
              variant={isTracking ? "destructive" : "default"}
              data-testid="button-toggle-tracking"
            >
              {isTracking ? (
                <>
                  <Square className="mr-2 h-4 w-4" />
                  Stop Tracking
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Start Tracking
                </>
              )}
            </Button>
            <Button 
              onClick={clearTrajectory} 
              variant="outline" 
              className="w-full"
              data-testid="button-clear-trajectory"
            >
              <Target className="mr-2 h-4 w-4" />
              Clear Trajectory
            </Button>
            <Button 
              onClick={downloadData} 
              variant="outline" 
              className="w-full"
              disabled={trajectory.length === 0}
              data-testid="button-download-data"
            >
              <Download className="mr-2 h-4 w-4" />
              Download Data
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ball Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Speed:</span>
              <span className="text-sm font-mono" data-testid="text-ball-speed">
                {stats.ballSpeed.toFixed(1)} px/s
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Distance:</span>
              <span className="text-sm font-mono" data-testid="text-ball-distance">
                {stats.distance.toFixed(1)} px
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Flight Time:</span>
              <span className="text-sm font-mono" data-testid="text-flight-time">
                {stats.flightTime.toFixed(2)}s
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Trajectory Points:</span>
              <span className="text-sm font-mono" data-testid="text-trajectory-points">
                {trajectory.length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Detection Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-sm text-gray-600">Sensitivity</label>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.1"
                value={detectionSettings.sensitivity}
                onChange={(e) => setDetectionSettings(prev => ({
                  ...prev,
                  sensitivity: parseFloat(e.target.value)
                }))}
                className="w-full"
                data-testid="input-sensitivity"
              />
              <span className="text-xs text-gray-500">
                {detectionSettings.sensitivity.toFixed(1)}
              </span>
            </div>
            <div>
              <label className="text-sm text-gray-600">Ball Size</label>
              <input
                type="range"
                min="10"
                max="50"
                step="5"
                value={detectionSettings.ballSize}
                onChange={(e) => setDetectionSettings(prev => ({
                  ...prev,
                  ballSize: parseInt(e.target.value)
                }))}
                className="w-full"
                data-testid="input-ball-size"
              />
              <span className="text-xs text-gray-500">
                {detectionSettings.ballSize}px
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Camera Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-sm">
              <span className="text-gray-600">Active Camera:</span><br />
              <span className="font-mono text-xs" data-testid="text-active-camera">
                {currentCamera === 'front' ? 'Front Facing' : 'Back Facing'}
              </span>
            </div>
            <div className="text-sm">
              <span className="text-gray-600">Available Cameras:</span><br />
              <span className="font-mono text-xs" data-testid="text-available-cameras">
                {availableCameras.length}
              </span>
            </div>
            <div className="text-sm">
              <span className="text-gray-600">Permission:</span><br />
              <Badge variant={cameraPermission === 'granted' ? 'default' : cameraPermission === 'loading' ? 'secondary' : 'destructive'}>
                {cameraPermission === 'loading' ? 'Initializing...' : cameraPermission}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}