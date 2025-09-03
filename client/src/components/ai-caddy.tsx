import { useState, useEffect, useRef } from "react";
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

interface BallTrackingData {
  ballDetected: boolean;
  cameraDistance: number;
  swingDetected: boolean;
  swingSpeed: number;
  ballSpeed: number;
  launchAngle: number;
  spinRate: number;
  flightPath: { x: number; y: number; z: number }[];
  estimatedDistance: number;
  apexHeight: number;
  ballLocation: { lat: number; lng: number };
  ballPosition: { x: number; y: number; radius: number } | null;
  trackingConfidence: number;
  lastDetectedTime: number;
}

interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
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
  const [ballTracking, setBallTracking] = useState<BallTrackingData | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [ballTracerActive, setBallTracerActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [swingAnalytics, setSwingAnalytics] = useState<any>(null);
  const [showBallNavigation, setShowBallNavigation] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [ballAligned, setBallAligned] = useState(false);
  const [alignmentConfidence, setAlignmentConfidence] = useState(0);
  const [ballLocked, setBallLocked] = useState(false);
  const [detectionInterval, setDetectionInterval] = useState<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      });
    }
  }, []);

  const startBallTracer = async () => {
    setBallTracerActive(true);
    setCameraMode('ball-tracking');
    setCameraError(null);
    
    try {
      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });
      
      setCameraStream(stream);
      
      // Set video stream to video element
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      
      // Set camera ready after stream is established
      setCameraReady(true);
      
      // Start automatic ball detection
      setTimeout(() => {
        startBallDetection();
      }, 1000); // Give camera time to initialize
      
    } catch (error) {
      console.error('Camera access error:', error);
      setCameraError('Camera access denied or not available');
    }
  };
  
  const stopCamera = () => {
    // Stop ball detection first
    stopBallDetection();
    
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setBallTracerActive(false);
    setCameraMode('none');
    setCameraReady(false);
    setBallTracking(null);
    setSwingAnalytics(null);
    setShowBallNavigation(false);
    setBallAligned(false);
    setAlignmentConfidence(0);
    setBallLocked(false);
  };
  
  const switchCamera = async () => {
    const newFacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newFacingMode);
    
    if (cameraStream) {
      // Stop current stream
      cameraStream.getTracks().forEach(track => track.stop());
      
      try {
        // Start new stream with different camera
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: newFacingMode,
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        });
        
        setCameraStream(stream);
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Camera switch error:', error);
        setCameraError('Unable to switch camera');
      }
    }
  };
  
  // Computer vision ball detection
  const detectBallInFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx || video.videoWidth === 0 || video.videoHeight === 0) return null;

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image data for processing
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Convert to grayscale and apply edge detection
    const gray = new Uint8ClampedArray(canvas.width * canvas.height);
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      gray[i / 4] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    }

    // Simple circular object detection
    const circles = findCircularObjects(gray, canvas.width, canvas.height);
    
    // Filter for golf ball-like objects (white/light colored, appropriate size)
    const golfBalls = circles.filter(circle => {
      const radius = circle.radius;
      const minRadius = Math.min(canvas.width, canvas.height) * 0.02; // 2% of image size
      const maxRadius = Math.min(canvas.width, canvas.height) * 0.15; // 15% of image size
      
      return radius >= minRadius && radius <= maxRadius && circle.brightness > 180;
    });

    if (golfBalls.length > 0) {
      // Return the most likely candidate (largest, brightest)
      const bestBall = golfBalls.reduce((best, current) => 
        current.brightness * current.radius > best.brightness * best.radius ? current : best
      );
      
      // Calculate distance based on ball size (golf ball is ~42.7mm diameter)
      const realBallDiameterMM = 42.7;
      const focalLengthPx = Math.min(canvas.width, canvas.height); // Rough estimate
      const distanceMeters = (realBallDiameterMM * focalLengthPx) / (bestBall.radius * 2 * 1000);
      const distanceFeet = distanceMeters * 3.28084;

      return {
        x: bestBall.x,
        y: bestBall.y,
        radius: bestBall.radius,
        distance: Math.max(3, Math.min(20, distanceFeet)), // Clamp between 3-20 feet
        confidence: Math.min(1, bestBall.brightness / 255)
      };
    }

    return null;
  };

  // Simple circular object detection using edge detection
  const findCircularObjects = (grayData: Uint8ClampedArray, width: number, height: number) => {
    const circles: Array<{x: number, y: number, radius: number, brightness: number}> = [];
    const edgeThreshold = 50;

    // Sample points across the image
    for (let y = 50; y < height - 50; y += 10) {
      for (let x = 50; x < width - 50; x += 10) {
        const centerBrightness = grayData[y * width + x];
        
        // Look for bright circular objects
        if (centerBrightness > 160) {
          // Test different radii
          for (let r = 15; r <= 80; r += 5) {
            let edgePoints = 0;
            let totalBrightness = 0;
            const samples = 24; // Sample points around circle
            
            for (let i = 0; i < samples; i++) {
              const angle = (i / samples) * 2 * Math.PI;
              const px = Math.round(x + r * Math.cos(angle));
              const py = Math.round(y + r * Math.sin(angle));
              
              if (px >= 0 && px < width && py >= 0 && py < height) {
                const brightness = grayData[py * width + px];
                totalBrightness += brightness;
                
                // Check for edge (significant brightness change)
                const innerPx = Math.round(x + (r - 5) * Math.cos(angle));
                const innerPy = Math.round(y + (r - 5) * Math.sin(angle));
                if (innerPx >= 0 && innerPx < width && innerPy >= 0 && innerPy < height) {
                  const innerBrightness = grayData[innerPy * width + innerPx];
                  if (Math.abs(brightness - innerBrightness) > edgeThreshold) {
                    edgePoints++;
                  }
                }
              }
            }
            
            const avgBrightness = totalBrightness / samples;
            const edgeRatio = edgePoints / samples;
            
            // If we found a good circular pattern
            if (edgeRatio > 0.3 && avgBrightness > 100) {
              circles.push({
                x,
                y,
                radius: r,
                brightness: avgBrightness
              });
            }
          }
        }
      }
    }

    // Remove overlapping circles, keep the best ones
    return circles.filter((circle, index) => {
      return !circles.some((other, otherIndex) => {
        if (index >= otherIndex) return false;
        const dx = circle.x - other.x;
        const dy = circle.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < Math.max(circle.radius, other.radius) * 0.8;
      });
    });
  };


  // Manual ball confirmation for backup
  const confirmBallDetection = () => {
    setBallAligned(true);
    setBallLocked(true);
    setBallTracking({
      ballDetected: true,
      cameraDistance: 6.5,
      swingDetected: false,
      swingSpeed: 0,
      ballSpeed: 0,
      launchAngle: 0,
      spinRate: 0,
      flightPath: [],
      estimatedDistance: 0,
      apexHeight: 0,
      ballLocation: { lat: 0, lng: 0 },
      ballPosition: null,
      trackingConfidence: 1.0,
      lastDetectedTime: Date.now()
    });
    setAlignmentConfidence(1.0);
  };
  
  // Enhanced ball tracking with movement prediction
  const enhancedBallTracking = () => {
    if (!videoRef.current || !canvasRef.current || !ballTracking?.ballPosition) return null;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx || video.videoWidth === 0 || video.videoHeight === 0) return null;

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image data for the region around the last known ball position
    const lastPos = ballTracking.ballPosition;
    const searchRadius = Math.max(50, lastPos.radius * 3); // Search area around last position
    
    const searchX = Math.max(0, lastPos.x - searchRadius);
    const searchY = Math.max(0, lastPos.y - searchRadius);
    const searchWidth = Math.min(canvas.width - searchX, searchRadius * 2);
    const searchHeight = Math.min(canvas.height - searchY, searchRadius * 2);

    const imageData = ctx.getImageData(searchX, searchY, searchWidth, searchHeight);
    const data = imageData.data;

    // Convert to grayscale for tracking
    const gray = new Uint8ClampedArray(searchWidth * searchHeight);
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      gray[i / 4] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    }

    // Look for circular objects in the search area
    const circles = findCircularObjectsInRegion(gray, searchWidth, searchHeight);
    
    if (circles.length > 0) {
      // Find the circle closest to the last known position
      const closestCircle = circles.reduce((closest, current) => {
        const currentDist = Math.sqrt(
          Math.pow((current.x + searchX) - lastPos.x, 2) + 
          Math.pow((current.y + searchY) - lastPos.y, 2)
        );
        const closestDist = Math.sqrt(
          Math.pow((closest.x + searchX) - lastPos.x, 2) + 
          Math.pow((closest.y + searchY) - lastPos.y, 2)
        );
        return currentDist < closestDist ? current : closest;
      });

      // Update position with global coordinates
      const newX = closestCircle.x + searchX;
      const newY = closestCircle.y + searchY;
      
      // Calculate distance
      const realBallDiameterMM = 42.7;
      const focalLengthPx = Math.min(canvas.width, canvas.height);
      const distanceMeters = (realBallDiameterMM * focalLengthPx) / (closestCircle.radius * 2 * 1000);
      const distanceFeet = distanceMeters * 3.28084;

      return {
        x: newX,
        y: newY,
        radius: closestCircle.radius,
        distance: Math.max(3, Math.min(20, distanceFeet)),
        confidence: Math.min(1, closestCircle.brightness / 255)
      };
    }

    return null;
  };

  // Enhanced circular object detection for tracking
  const findCircularObjectsInRegion = (grayData: Uint8ClampedArray, width: number, height: number) => {
    const circles: Array<{x: number, y: number, radius: number, brightness: number}> = [];
    const edgeThreshold = 40;

    // Denser sampling for tracking precision
    for (let y = 20; y < height - 20; y += 5) {
      for (let x = 20; x < width - 20; x += 5) {
        const centerBrightness = grayData[y * width + x];
        
        // Look for bright circular objects
        if (centerBrightness > 150) {
          // Test radii around the expected ball size
          for (let r = 10; r <= 60; r += 3) {
            let edgePoints = 0;
            let totalBrightness = 0;
            const samples = 16; // Fewer samples for speed
            
            for (let i = 0; i < samples; i++) {
              const angle = (i / samples) * 2 * Math.PI;
              const px = Math.round(x + r * Math.cos(angle));
              const py = Math.round(y + r * Math.sin(angle));
              
              if (px >= 0 && px < width && py >= 0 && py < height) {
                const brightness = grayData[py * width + px];
                totalBrightness += brightness;
                
                // Check for edge
                const innerPx = Math.round(x + (r - 3) * Math.cos(angle));
                const innerPy = Math.round(y + (r - 3) * Math.sin(angle));
                if (innerPx >= 0 && innerPx < width && innerPy >= 0 && innerPy < height) {
                  const innerBrightness = grayData[innerPy * width + innerPx];
                  if (Math.abs(brightness - innerBrightness) > edgeThreshold) {
                    edgePoints++;
                  }
                }
              }
            }
            
            const avgBrightness = totalBrightness / samples;
            const edgeRatio = edgePoints / samples;
            
            // More lenient criteria for tracking
            if (edgeRatio > 0.25 && avgBrightness > 120) {
              circles.push({
                x,
                y,
                radius: r,
                brightness: avgBrightness
              });
            }
          }
        }
      }
    }

    return circles;
  };

  // Update ball detection to use enhanced tracking when ball is locked
  const updateBallDetection = () => {
    let detection = null;
    
    if (ballLocked && ballTracking?.ballPosition) {
      // Use enhanced tracking when ball is already locked
      detection = enhancedBallTracking();
    } else {
      // Use full frame detection when searching
      detection = detectBallInFrame();
    }
    
    if (detection && detection.confidence > 0.5) {
      const now = Date.now();
      
      // Update ball tracking with detected position
      setBallTracking(prev => ({
        ballDetected: true,
        cameraDistance: detection.distance,
        swingDetected: false,
        swingSpeed: 0,
        ballSpeed: 0,
        launchAngle: 0,
        spinRate: 0,
        flightPath: [],
        estimatedDistance: 0,
        apexHeight: 0,
        ballLocation: prev?.ballLocation || { lat: 0, lng: 0 },
        ballPosition: { x: detection.x, y: detection.y, radius: detection.radius },
        trackingConfidence: detection.confidence,
        lastDetectedTime: now
      }));

      if (!ballLocked && detection.confidence > 0.7) {
        setBallLocked(true);
        setBallAligned(true);
        setAlignmentConfidence(detection.confidence);
      }
    } else {
      // If no ball detected for a while, unlock
      setBallTracking(prev => {
        if (prev && Date.now() - prev.lastDetectedTime > 3000) {
          setBallLocked(false);
          setBallAligned(false);
          setAlignmentConfidence(0);
          return { ...prev, ballDetected: false, trackingConfidence: 0 };
        }
        return prev;
      });
    }
  };

  // Update the detection interval to use enhanced tracking
  const startBallDetection = () => {
    if (detectionInterval) {
      clearInterval(detectionInterval);
    }

    const interval = setInterval(updateBallDetection, 100); // Check every 100ms
    setDetectionInterval(interval);
  };

  // Stop ball detection
  const stopBallDetection = () => {
    if (detectionInterval) {
      clearInterval(detectionInterval);
      setDetectionInterval(null);
    }
  };

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      if (detectionInterval) {
        clearInterval(detectionInterval);
      }
    };
  }, [cameraStream, detectionInterval]);

  const simulateSwing = () => {
    if (!ballTracking) return;
    
    // Simulate swing detection and analytics
    const swingData = {
      swingSpeed: 105 + Math.random() * 10, // mph
      ballSpeed: 155 + Math.random() * 15,
      launchAngle: 12 + Math.random() * 4,
      spinRate: 2500 + Math.random() * 500,
      estimatedDistance: 275 + Math.random() * 25,
      apexHeight: 95 + Math.random() * 15
    };

    // Generate realistic flight path
    const flightPath: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const x = swingData.estimatedDistance * t;
      const y = swingData.apexHeight * Math.sin(Math.PI * t);
      const z = 0; // Side deviation
      flightPath.push({ x, y, z });
    }

    // Calculate ball landing location (simplified)
    const estimatedBallLat = userLocation!.lat + (swingData.estimatedDistance * 0.000009);
    const estimatedBallLng = userLocation!.lng + (Math.random() - 0.5) * 0.000018;

    setBallTracking(prev => ({
      ...prev!,
      swingDetected: true,
      swingSpeed: swingData.swingSpeed,
      ballSpeed: swingData.ballSpeed,
      launchAngle: swingData.launchAngle,
      spinRate: swingData.spinRate,
      flightPath,
      estimatedDistance: swingData.estimatedDistance,
      apexHeight: swingData.apexHeight,
      ballLocation: { lat: estimatedBallLat, lng: estimatedBallLng }
    }));

    setSwingAnalytics(swingData);
    setTimeout(() => setShowBallNavigation(true), 3000);
  };

  const calculateDistanceToBall = () => {
    if (!userLocation || !ballTracking?.ballLocation) return 0;
    
    const R = 3959; // Earth's radius in miles
    const dLat = (ballTracking.ballLocation.lat - userLocation.lat) * Math.PI / 180;
    const dLng = (ballTracking.ballLocation.lng - userLocation.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(userLocation.lat * Math.PI / 180) * Math.cos(ballTracking.ballLocation.lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c * 5280; // Convert to feet
    return Math.round(distance);
  };

  const getBearingToBall = () => {
    if (!userLocation || !ballTracking?.ballLocation) return 0;
    
    const dLng = (ballTracking.ballLocation.lng - userLocation.lng) * Math.PI / 180;
    const y = Math.sin(dLng) * Math.cos(ballTracking.ballLocation.lat * Math.PI / 180);
    const x = Math.cos(userLocation.lat * Math.PI / 180) * Math.sin(ballTracking.ballLocation.lat * Math.PI / 180) -
              Math.sin(userLocation.lat * Math.PI / 180) * Math.cos(ballTracking.ballLocation.lat * Math.PI / 180) * Math.cos(dLng);
    const bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360;
  };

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
              variant={ballTracerActive ? "default" : "outline"}
              className="p-2 h-auto flex-col text-xs"
              onClick={ballTracerActive ? stopCamera : startBallTracer}
              data-testid="button-ball-tracer"
            >
              <i className={`fas ${ballTracerActive ? 'fa-stop' : 'fa-route'} mb-1`}></i>
              {ballTracerActive ? 'Stop Tracer' : 'Ball Tracer'}
              {cameraReady && <div className="text-xs text-green-400">✓ Ready</div>}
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

        {/* Ball Tracer Feature */}
        {ballTracerActive && (
          <div className={`${cameraStream ? 'fixed inset-0 z-50 bg-black' : ''}`}>
            <Card className={`${cameraStream ? 'h-full bg-black border-0 rounded-none p-0' : 'p-4 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950'}`}>
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-bold text-foreground flex items-center">
                <i className="fas fa-crosshairs text-orange-500 mr-2"></i>
                Advanced Ball Tracer
              </h4>
              {cameraReady && (
                <div className="flex items-center space-x-1">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-600 font-medium">READY</span>
                </div>
              )}
            </div>

            {/* Live Camera Feed */}
            {cameraStream ? (
              <div className="h-full flex flex-col">
                <div className="relative flex-1">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full bg-black object-cover"
                    data-testid="camera-feed"
                  />
                  {/* Hidden canvas for image processing */}
                  <canvas
                    ref={canvasRef}
                    className="hidden"
                  />
                  {/* Ball Detection Overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    {/* Detected Ball Tracking Box */}
                    {ballTracking?.ballPosition && ballLocked ? (
                      <div
                        className="absolute border-2 border-green-400 bg-green-400/20 rounded-full transition-all duration-200"
                        style={{
                          left: ballTracking.ballPosition.x - ballTracking.ballPosition.radius,
                          top: ballTracking.ballPosition.y - ballTracking.ballPosition.radius,
                          width: ballTracking.ballPosition.radius * 2,
                          height: ballTracking.ballPosition.radius * 2,
                          boxShadow: '0 0 30px rgba(34, 197, 94, 0.8)'
                        }}
                      >
                        {/* Lock icon */}
                        <div className="absolute -top-3 -right-3">
                          <i className="fas fa-lock text-green-400 text-lg bg-black/70 rounded-full p-1"></i>
                        </div>
                        {/* Distance indicator */}
                        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-green-400 text-sm font-bold bg-black/70 px-2 py-1 rounded">
                          {ballTracking.cameraDistance.toFixed(1)}ft
                        </div>
                        {/* Confidence indicator */}
                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-green-400 text-xs bg-black/70 px-2 py-1 rounded">
                          {Math.round(ballTracking.trackingConfidence * 100)}%
                        </div>
                      </div>
                    ) : (
                      /* Center crosshairs when searching */
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative">
                          {/* Main targeting circle */}
                          <div 
                            className={`w-40 h-40 rounded-full border-2 transition-all duration-300 ${
                              ballTracking?.ballDetected && ballTracking.trackingConfidence > 0.6
                                ? 'border-yellow-400 bg-yellow-400/10 border-dashed animate-pulse'
                                : 'border-white/50 border-dashed'
                            }`}
                            style={{
                              boxShadow: ballTracking?.ballDetected 
                                ? '0 0 20px rgba(251, 191, 36, 0.4)' 
                                : '0 0 10px rgba(255, 255, 255, 0.2)'
                            }}
                          >
                            {/* Center crosshairs */}
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-6 h-6 border border-white/70 rounded-full">
                                <div className="absolute inset-1/2 w-0.5 h-4 bg-white/70 transform -translate-x-1/2 -translate-y-1/2"></div>
                                <div className="absolute inset-1/2 w-4 h-0.5 bg-white/70 transform -translate-x-1/2 -translate-y-1/2"></div>
                              </div>
                            </div>
                          </div>
                          
                          {/* Detection status */}
                          <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2 text-center">
                            {ballTracking?.ballDetected ? (
                              <div className="text-yellow-400 text-sm font-medium bg-black/70 px-3 py-1 rounded animate-pulse">
                                🎯 Ball Detected - Locking...
                              </div>
                            ) : (
                              <div className="text-white/70 text-sm bg-black/70 px-3 py-1 rounded">
                                🔍 Scanning for golf ball...
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Camera Controls - Left Side Vertical */}
                  <div className="absolute left-4 top-1/2 transform -translate-y-1/2 flex flex-col space-y-4">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={switchCamera}
                      className="w-12 h-12 p-0 bg-black/60 hover:bg-black/80 text-white border-0 rounded-full"
                      data-testid="button-switch-camera"
                    >
                      <i className="fas fa-sync-alt text-lg"></i>
                    </Button>
                  </div>
                  
                  {/* Camera Controls - Right Side Vertical */}
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex flex-col space-y-4">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={stopCamera}
                      className="w-12 h-12 p-0 bg-red-600/80 hover:bg-red-700/90 text-white border-0 rounded-full"
                      data-testid="button-close-camera"
                    >
                      <i className="fas fa-times text-lg"></i>
                    </Button>
                  </div>
                  {/* Status Info - Top Center */}
                  <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-4 py-2 rounded-lg text-center min-w-max">
                    <div className="text-sm font-medium">
                      {ballLocked 
                        ? '🔒 Ball Locked & Tracking!' 
                        : ballTracking?.ballDetected
                        ? '🎯 Ball Found - Locking...'
                        : '🔍 AI Scanning...'}
                    </div>
                    {ballLocked && ballTracking && (
                      <div className="text-xs opacity-80 mt-1">
                        {ballTracking.cameraDistance.toFixed(1)}ft • {Math.round(ballTracking.trackingConfidence * 100)}%
                      </div>
                    )}
                  </div>

                  {/* Manual Control - Bottom Center */}
                  {!ballLocked && !ballTracking?.ballDetected && (
                    <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2">
                      <Button
                        onClick={confirmBallDetection}
                        className="bg-blue-600/90 hover:bg-blue-700/90 text-white px-6 py-3 rounded-full"
                        data-testid="button-manual-confirm"
                      >
                        <i className="fas fa-crosshairs mr-2"></i>
                        Manual Lock
                      </Button>
                    </div>
                  )}

                  {/* Instructions - Bottom */}
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/60 text-white px-3 py-2 rounded text-center">
                    <div className="text-sm">
                      {ballLocked 
                        ? 'Ready to track swing!'
                        : ballTracking?.ballDetected
                        ? 'Hold device steady for lock-on'
                        : 'AI automatically detecting golf balls'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Non-camera content when camera is not active */
              <div className="p-4">
                {/* Header section for non-camera mode */}
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-foreground flex items-center">
                    <i className="fas fa-crosshairs text-orange-500 mr-2"></i>
                    Advanced Ball Tracer
                  </h4>
                  {cameraReady && (
                    <div className="flex items-center space-x-1">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-green-600 font-medium">READY</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Camera Error */}
            {cameraError && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-300 dark:border-red-700 rounded">
                <div className="flex items-center">
                  <i className="fas fa-exclamation-triangle text-red-500 mr-2"></i>
                  <div>
                    <div className="text-sm font-medium text-red-700 dark:text-red-300">Camera Error</div>
                    <div className="text-xs text-red-600 dark:text-red-400">{cameraError}</div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2 text-xs"
                  onClick={startBallTracer}
                  data-testid="button-retry-camera"
                >
                  Try Again
                </Button>
              </div>
            )}

            {/* Camera Setup Instructions */}
            {!cameraStream && !cameraError && (
              <div className="space-y-3 mb-4">
                <div className="text-center p-3 bg-white/50 dark:bg-black/20 rounded">
                  <i className="fas fa-video text-4xl text-primary mb-2"></i>
                  <div className="text-sm font-medium text-foreground">Setting up camera...</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Requesting camera permissions
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="text-center p-2 bg-blue-100 dark:bg-blue-900 rounded">
                    <i className="fas fa-arrow-left text-blue-500"></i>
                    <div>6-8 feet back</div>
                  </div>
                  <div className="text-center p-2 bg-green-100 dark:bg-green-900 rounded">
                    <i className="fas fa-crosshairs text-green-500"></i>
                    <div>Center ball</div>
                  </div>
                  <div className="text-center p-2 bg-yellow-100 dark:bg-yellow-900 rounded">
                    <i className="fas fa-hand-paper text-yellow-500"></i>
                    <div>Hold steady</div>
                  </div>
                </div>
              </div>
            )}

            {/* Ball Detection Status */}
            {cameraStream && (
              <div className="space-y-3 mb-4">
                {ballLocked && ballTracking?.ballDetected ? (
                  <div className="text-center p-3 bg-green-100 dark:bg-green-900 rounded border-2 border-green-300 dark:border-green-700">
                    <i className="fas fa-golf-ball text-3xl text-green-500 mb-2 animate-bounce"></i>
                    <div className="text-sm font-medium text-green-700 dark:text-green-300">Ball Locked & Ready!</div>
                    <div className="text-xs text-green-600 dark:text-green-400">
                      Distance: {ballTracking.cameraDistance}ft • Perfect alignment
                    </div>
                    <Button 
                      onClick={simulateSwing}
                      className="w-full mt-3 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 animate-pulse"
                      data-testid="button-simulate-swing"
                    >
                      <i className="fas fa-golf-club mr-2"></i>
                      Take Your Shot!
                    </Button>
                  </div>
                ) : (
                  <div className="text-center p-3 bg-yellow-100 dark:bg-yellow-900 rounded border-2 border-yellow-300 dark:border-yellow-700">
                    <i className="fas fa-crosshairs text-3xl text-yellow-500 mb-2"></i>
                    <div className="text-sm font-medium text-yellow-700 dark:text-yellow-300">
                      {ballAligned ? 'Locking on...' : alignmentConfidence > 0.5 ? 'Almost there...' : 'Searching for ball...'}
                    </div>
                    <div className="text-xs text-yellow-600 dark:text-yellow-400">
                      Center the ball in the alignment circle
                    </div>
                    {/* Alignment progress */}
                    <div className="mt-2 flex items-center justify-center space-x-1">
                      {[...Array(5)].map((_, i) => (
                        <div 
                          key={i}
                          className={`w-2 h-2 rounded-full transition-all duration-300 ${
                            (alignmentConfidence * 5) > i 
                              ? 'bg-green-400' 
                              : 'bg-gray-300 dark:bg-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Swing Analytics */}
            {swingAnalytics && ballTracking?.swingDetected && (
              <div className="space-y-3 mb-4">
                <h5 className="font-semibold text-foreground flex items-center">
                  <i className="fas fa-chart-line text-blue-500 mr-2"></i>
                  Swing Analytics
                </h5>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/50 dark:bg-black/20 p-2 rounded text-center">
                    <div className="text-xs text-muted-foreground">Swing Speed</div>
                    <div className="text-lg font-bold text-blue-600">{Math.round(swingAnalytics.swingSpeed)}</div>
                    <div className="text-xs text-muted-foreground">mph</div>
                  </div>
                  <div className="bg-white/50 dark:bg-black/20 p-2 rounded text-center">
                    <div className="text-xs text-muted-foreground">Ball Speed</div>
                    <div className="text-lg font-bold text-green-600">{Math.round(swingAnalytics.ballSpeed)}</div>
                    <div className="text-xs text-muted-foreground">mph</div>
                  </div>
                  <div className="bg-white/50 dark:bg-black/20 p-2 rounded text-center">
                    <div className="text-xs text-muted-foreground">Launch Angle</div>
                    <div className="text-lg font-bold text-purple-600">{Math.round(swingAnalytics.launchAngle)}</div>
                    <div className="text-xs text-muted-foreground">degrees</div>
                  </div>
                  <div className="bg-white/50 dark:bg-black/20 p-2 rounded text-center">
                    <div className="text-xs text-muted-foreground">Spin Rate</div>
                    <div className="text-lg font-bold text-orange-600">{Math.round(swingAnalytics.spinRate)}</div>
                    <div className="text-xs text-muted-foreground">rpm</div>
                  </div>
                </div>
              </div>
            )}

            {/* Ball Flight Visualization */}
            {ballTracking?.flightPath && ballTracking.flightPath.length > 0 && (
              <div className="space-y-3 mb-4">
                <h5 className="font-semibold text-foreground flex items-center">
                  <i className="fas fa-route text-red-500 mr-2"></i>
                  Ball Flight Path
                </h5>
                <div className="bg-gradient-to-r from-blue-100 to-green-100 dark:from-blue-900 dark:to-green-900 p-4 rounded">
                  <div className="relative h-24 bg-sky-200 dark:bg-sky-800 rounded mb-3">
                    <div className="absolute inset-0 flex items-end">
                      {/* Simplified flight path visualization */}
                      <div className="w-full h-full relative">
                        <div 
                          className="absolute bottom-0 left-0 w-full h-1 bg-red-500 rounded"
                          style={{
                            background: 'linear-gradient(90deg, #ef4444 0%, #f97316 50%, #22c55e 100%)',
                            clipPath: 'polygon(0 100%, 25% 20%, 75% 15%, 100% 85%)'
                          }}
                        ></div>
                        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-xs text-red-600 font-bold">
                          ↑ {Math.round(ballTracking.apexHeight)}ft
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="text-center">
                      <div className="text-muted-foreground">Distance</div>
                      <div className="font-bold text-green-600">{Math.round(ballTracking.estimatedDistance)} yards</div>
                    </div>
                    <div className="text-center">
                      <div className="text-muted-foreground">Max Height</div>
                      <div className="font-bold text-blue-600">{Math.round(ballTracking.apexHeight)} feet</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
          </div>
        )}

        {/* GPS Ball Navigation */}
        {showBallNavigation && ballTracking?.ballLocation && userLocation && (
          <Card className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950 dark:to-purple-950">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-bold text-foreground flex items-center">
                <i className="fas fa-compass text-indigo-500 mr-2"></i>
                Ball Navigation
              </h4>
              <Badge variant="secondary" className="text-xs">GPS Active</Badge>
            </div>

            {/* Distance to Ball */}
            <div className="text-center mb-4">
              <div className="text-3xl font-bold text-indigo-600 mb-1">
                {calculateDistanceToBall()}ft
              </div>
              <div className="text-sm text-muted-foreground">to your ball</div>
            </div>

            {/* Compass Direction */}
            <div className="relative w-32 h-32 mx-auto mb-4">
              <div className="absolute inset-0 border-4 border-indigo-200 dark:border-indigo-800 rounded-full">
                <div 
                  className="absolute top-1 left-1/2 transform -translate-x-1/2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{
                    transform: `translate(-50%, 0) rotate(${getBearingToBall()}deg)`,
                    transformOrigin: '50% 60px'
                  }}
                >
                  ↑
                </div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-indigo-500 rounded-full"></div>
              </div>
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-bold">N</div>
              <div className="absolute top-1/2 -right-6 transform -translate-y-1/2 text-xs font-bold">E</div>
              <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs font-bold">S</div>
              <div className="absolute top-1/2 -left-6 transform -translate-y-1/2 text-xs font-bold">W</div>
            </div>

            {/* Navigation Instructions */}
            <div className="text-center">
              <div className="text-sm text-muted-foreground mb-2">
                Head {Math.round(getBearingToBall())}° from North
              </div>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => {
                  // Simulate reaching the ball
                  setShowBallNavigation(false);
                  setBallTracerActive(false);
                  setCameraMode('none');
                }}
                data-testid="button-found-ball"
              >
                <i className="fas fa-check mr-1"></i>
                Found My Ball
              </Button>
            </div>

            {/* Proximity Alert */}
            {calculateDistanceToBall() < 50 && (
              <div className="mt-3 p-2 bg-green-100 dark:bg-green-900 rounded text-center">
                <div className="text-sm font-medium text-green-700 dark:text-green-300">
                  🎯 You're close! Look around for your ball.
                </div>
              </div>
            )}
          </Card>
        )}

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
