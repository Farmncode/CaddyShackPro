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

type CameraPermission = 'granted' | 'denied' | 'prompt' | 'loading';

export function BallTracer() {
  // Cache buster to force fresh component load
  const componentVersion = "v2.1-" + Date.now();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number>(0);
  
  const [isTracking, setIsTracking] = useState(false);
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
  const [cameraPermission, setCameraPermission] = useState<CameraPermission>('prompt');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [cameraInitialized, setCameraInitialized] = useState(false);
  
  const { toast } = useToast();

  // Initialize camera access and get available devices
  const initializeCamera = useCallback(async () => {
    try {
      console.log('🎥 STARTING CAMERA INITIALIZATION v2.0...', { currentCamera });
      console.log('🔧 Window location:', window.location.href);
      console.log('🔧 Is HTTPS?', window.location.protocol === 'https:');
      setCameraPermission('loading');
      
      // Check if mediaDevices is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.error('❌ Camera API not available');
        throw new Error('Camera API not supported in this browser');
      }
      
      // Stop existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      // Request camera permissions
      let constraints = {
        video: { 
          facingMode: currentCamera === 'front' ? 'user' : 'environment',
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 },
          frameRate: { ideal: 30, min: 15 }
        },
        audio: false 
      };
      
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (facingModeError) {
        console.warn('⚠️ Facing mode constraint failed, trying basic video:', facingModeError);
        // Fallback to basic video constraints without facingMode
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 1280, min: 640 },
            height: { ideal: 720, min: 480 },
            frameRate: { ideal: 30, min: 15 }
          }, 
          audio: false 
        });
      }
      
      console.log('✅ Camera stream obtained:', stream.getVideoTracks()[0]?.getSettings());
      setCameraPermission('granted');
      
      // Get available cameras
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        setAvailableCameras(videoDevices);
        console.log('📹 Available cameras:', videoDevices.length);
      } catch (devError) {
        console.warn('⚠️ Failed to get camera devices:', devError);
      }
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        
        // Add event listeners
        videoRef.current.onloadedmetadata = () => {
          console.log('📺 Video metadata loaded:', {
            width: videoRef.current?.videoWidth,
            height: videoRef.current?.videoHeight
          });
          
          if (canvasRef.current && videoRef.current) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
          }
          setCameraInitialized(true);
        };
        
        videoRef.current.onerror = (e) => {
          console.error('❌ Video element error:', e);
        };
        
        // Force play
        try {
          await videoRef.current.play();
          console.log('▶️ Video playing successfully');
        } catch (playError) {
          console.warn('⚠️ Video autoplay failed:', playError);
          // Try to play without await
          videoRef.current.play().catch(e => console.log('Silent play failure:', e));
        }
      }
      
      toast({
        title: "Camera Ready",
        description: `Camera initialized successfully with ${availableCameras.length} cameras available`,
      });
      
    } catch (error) {
      console.error('❌ Camera initialization failed:', error);
      setCameraPermission('denied');
      setCameraInitialized(false);
      
      let errorMessage = "Camera access failed. Please check permissions.";
      if (error instanceof Error) {
        if (error.name === 'NotFoundError') {
          errorMessage = "No camera found on this device";
        } else if (error.name === 'NotAllowedError') {
          errorMessage = "Camera access denied. Please allow camera permissions and try again";
        } else if (error.name === 'NotSupportedError') {
          errorMessage = "Camera not supported in this browser";
        }
      }
      
      toast({
        title: "Camera Failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  }, [currentCamera, toast, availableCameras.length]);

  // Switch between front and back cameras
  const switchCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    
    const newCamera = currentCamera === 'front' ? 'back' : 'front';
    setCurrentCamera(newCamera);
    setCameraInitialized(false);
    
    // Reinitialize with new camera
    setTimeout(() => {
      initializeCamera();
    }, 200);
  }, [currentCamera, initializeCamera]);

  // Ball detection using color and motion analysis
  const detectBall = useCallback((ctx: CanvasRenderingContext2D, imageData: ImageData) => {
    const { data, width, height } = imageData;
    
    // Simple ball detection - looking for white/bright circular objects
    // This is a simplified version - in production you'd use more advanced CV
    for (let y = 0; y < height; y += 8) {
      for (let x = 0; x < width; x += 8) {
        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const brightness = (r + g + b) / 3;
        
        if (brightness > 200 && Math.abs(r - g) < 30 && Math.abs(g - b) < 30) {
          return {
            x,
            y,
            timestamp: Date.now(),
            confidence: Math.min(brightness / 255, 1)
          };
        }
      }
    }
    
    return null;
  }, []);

  // Update trajectory with new ball position
  const updateTrajectory = useCallback((position: BallPosition) => {
    setBallPosition(position);
    setTrajectory(prev => {
      const newTrajectory = [...prev, position];
      
      // Calculate stats
      if (newTrajectory.length > 1) {
        const latest = newTrajectory[newTrajectory.length - 1];
        const previous = newTrajectory[newTrajectory.length - 2];
        
        const distance = Math.sqrt(
          Math.pow(latest.x - previous.x, 2) + Math.pow(latest.y - previous.y, 2)
        );
        const timeDiff = (latest.timestamp - previous.timestamp) / 1000;
        const speed = distance / timeDiff;
        
        setStats(prevStats => ({
          ...prevStats,
          ballSpeed: speed,
          distance: distance,
          flightTime: (latest.timestamp - newTrajectory[0].timestamp) / 1000
        }));
      }
      
      // Keep last 100 points
      return newTrajectory.slice(-100);
    });
  }, []);

  // Main tracking loop
  const trackBall = useCallback(() => {
    if (!isTracking || !videoRef.current || !canvasRef.current || !cameraInitialized) return;
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;
    
    try {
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
      }
    } catch (error) {
      console.error('Tracking error:', error);
    }
    
    animationRef.current = requestAnimationFrame(trackBall);
  }, [isTracking, cameraInitialized, detectBall, updateTrajectory, trajectory, detectionSettings.ballSize]);

  // Start/stop tracking
  const toggleTracking = useCallback(() => {
    if (!cameraInitialized) {
      toast({
        title: "Camera Not Ready",
        description: "Please wait for camera to initialize before starting tracking",
        variant: "destructive"
      });
      return;
    }
    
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
  }, [isTracking, trackBall, cameraInitialized, toast]);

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
    console.log('🚀 NEW BALL TRACER COMPONENT MOUNTED - Version 2.0');
    console.log('📱 User agent:', navigator.userAgent);
    console.log('🎥 Media devices available:', !!navigator.mediaDevices);
    
    // Immediate initialization attempt
    initializeCamera();
    
    return () => {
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
    if (isTracking && cameraInitialized) {
      trackBall();
    }
  }, [isTracking, trackBall, cameraInitialized]);

  return (
    <div className="w-full max-w-4xl mx-auto p-2 sm:p-4 space-y-2 sm:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold truncate">Ball Tracer v2.1</h1>
          <p className="text-sm text-gray-600 hidden sm:block">Advanced golf ball tracking technology - CACHE CLEARED</p>
          <p className="text-xs text-gray-400 hidden sm:block">Build: {componentVersion}</p>
        </div>
        <div className="flex items-center space-x-1 sm:space-x-2 flex-wrap">
          <Badge variant={isTracking ? "default" : "secondary"} className="text-xs">
            {isTracking ? "Active" : cameraInitialized ? "Ready" : "Init..."}
          </Badge>
          <Badge variant={cameraPermission === 'granted' ? 'default' : 'destructive'} className="text-xs">
            {cameraPermission}
          </Badge>
          <Badge variant="outline" className="bg-green-100 text-green-800 text-xs hidden sm:inline-flex">
            NEW VERSION
          </Badge>
        </div>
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
              className="absolute inset-0 w-full h-full pointer-events-none"
              data-testid="tracking-canvas"
            />
            
            {/* Always Visible Camera Controls */}
            <div className="absolute top-2 right-2 sm:top-4 sm:right-4 flex flex-col sm:flex-row space-y-1 sm:space-y-0 sm:space-x-2 z-30">
              <Button
                size="sm"
                variant="secondary"
                onClick={switchCamera}
                className="bg-black/80 hover:bg-black text-white border-white/20 h-8 w-8 p-0 sm:h-10 sm:w-auto sm:px-3"
                data-testid="button-switch-camera"
                disabled={cameraPermission !== 'granted'}
              >
                <RotateCcw className="h-3 w-3 sm:h-4 sm:w-4" />
              </Button>
              <Badge variant="outline" className="bg-black/80 text-white border-white/20 text-xs hidden sm:inline-flex">
                {currentCamera === 'front' ? 'Front' : 'Back'} Camera
              </Badge>
            </div>
            
            {/* Camera Status Overlay */}
            {!cameraInitialized && (
              <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/50">
                <div className="text-center text-white">
                  {cameraPermission === 'loading' && (
                    <>
                      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mb-4 mx-auto"></div>
                      <p className="text-lg font-semibold mb-2">AI Scanning...</p>
                      <p className="text-sm opacity-80">Initializing camera for ball tracking</p>
                    </>
                  )}
                  
                  {(cameraPermission === 'prompt' || cameraPermission === 'denied') && (
                    <>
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
                    </>
                  )}
                </div>
              </div>
            )}
            
            {/* Ball Position Indicator */}
            {ballPosition && cameraInitialized && (
              <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg z-10">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card>
          <CardHeader className="pb-2 sm:pb-6">
            <CardTitle className="text-base sm:text-lg">Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0 sm:pt-6">
            <Button 
              onClick={toggleTracking} 
              className="w-full"
              variant={isTracking ? "destructive" : "default"}
              data-testid="button-toggle-tracking"
              disabled={!cameraInitialized}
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
          <CardHeader className="pb-2 sm:pb-6">
            <CardTitle className="text-base sm:text-lg">Ball Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 sm:space-y-2 pt-0 sm:pt-6">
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
              <span className="text-gray-600">Status:</span><br />
              <span className="font-mono text-xs" data-testid="text-camera-status">
                {cameraInitialized ? 'Ready' : 'Initializing...'}
              </span>
            </div>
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
            <Button 
              onClick={initializeCamera} 
              size="sm" 
              variant="outline" 
              className="w-full"
              disabled={cameraPermission === 'loading'}
            >
              <Camera className="mr-2 h-4 w-4" />
              Reinitialize Camera
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}