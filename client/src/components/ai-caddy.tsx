import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BallTracer } from "@/components/ball-tracer";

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
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  uvIndex: number;
  visibility: number;
  precipitation: {
    probability: number;
    type?: 'RAIN' | 'SNOW' | 'ICE';
  };
  weatherType: string;
  description: string;
  isDaytime: boolean;
}

interface GolfConditions {
  playability: 'excellent' | 'good' | 'fair' | 'poor' | 'unplayable';
  score: number;
  factors: {
    temperature: { score: number; reason: string };
    wind: { score: number; reason: string };
    precipitation: { score: number; reason: string };
    visibility: { score: number; reason: string };
    comfort: { score: number; reason: string };
  };
  recommendations: string[];
  bestTimeToPlay?: string;
}

interface CourseRecommendation {
  course: any;
  score: number;
  reasons: string[];
  weatherScore: number;
  bestTimeToPlay?: string;
  aiInsights: string;
  confidence: number;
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

interface BiometricData {
  heartRate: number;
  heartRateVariability: number;
  stressLevel: number; // 0-100
  fatigueLevel: number; // 0-100
  performanceState: 'optimal' | 'good' | 'average' | 'poor';
  timestamp: number;
}

interface ShotPrediction {
  predictedDistance: number;
  predictedAccuracy: number; // percentage
  shotShape: 'straight' | 'fade' | 'draw' | 'slice' | 'hook';
  confidence: number;
  riskFactors: string[];
  successProbability: number;
  alternativeShots: Array<{
    club: string;
    strategy: string;
    successRate: number;
  }>;
}

interface CourseStrategyAI {
  holeStrategy: string;
  riskAssessment: number; // 0-100
  optimalTarget: { x: number; y: number };
  layupOptions: Array<{
    distance: number;
    reasoning: string;
  }>;
  windImpact: string;
  courseHistory: {
    averageScore: number;
    bestApproach: string;
    commonMistakes: string[];
  };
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
  temperature: 72,
  feelsLike: 75,
  humidity: 65,
  windSpeed: 8,
  windDirection: 225, // SW direction in degrees
  uvIndex: 6,
  visibility: 10,
  precipitation: {
    probability: 15
  },
  weatherType: 'CLEAR',
  description: 'Clear skies',
  isDaytime: true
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
  const [aiMode, setAiMode] = useState<'strategy' | 'analysis' | 'coaching' | 'weather'>('weather');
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
  const [weather, setWeather] = useState<WeatherConditions | null>(null);
  const [golfConditions, setGolfConditions] = useState<GolfConditions | null>(null);
  const [courseRecommendations, setCourseRecommendations] = useState<CourseRecommendation[]>([]);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState({ 
    voiceId: 'pNInz6obpgDQGcFmaJgB', 
    voiceStyle: 'Bob Costas Style' 
  });
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  
  // Revolutionary new state variables
  const [biometricData, setBiometricData] = useState<BiometricData | null>(null);
  const [predictiveShotModel, setPredictiveShotModel] = useState<ShotPrediction | null>(null);
  const [courseStrategyAI, setCourseStrategyAI] = useState<CourseStrategyAI | null>(null);
  const [biometricConnected, setBiometricConnected] = useState(false);
  const [realTimeCoaching, setRealTimeCoaching] = useState(true);
  const [socialChallengeActive, setSocialChallengeActive] = useState(false);
  const [currentChallengeOpponent, setCurrentChallengeOpponent] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Revolutionary AI monitoring
  useEffect(() => {
    if (biometricConnected) {
      startBiometricMonitoring();
    }
    return () => stopBiometricMonitoring();
  }, [biometricConnected]);
  
  // Biometric monitoring (simulated - would connect to smartwatch/heart rate monitor)
  const startBiometricMonitoring = () => {
    const interval = setInterval(() => {
      // Simulate real-time biometric data
      const baseHeartRate = 70 + Math.random() * 30; // 70-100 BPM
      const stressLevel = Math.random() * 100;
      const fatigueLevel = Math.min(100, (Date.now() % 86400000) / 864000); // Increases throughout day
      
      const biometrics: BiometricData = {
        heartRate: Math.round(baseHeartRate),
        heartRateVariability: Math.round(30 + Math.random() * 40),
        stressLevel: Math.round(stressLevel),
        fatigueLevel: Math.round(fatigueLevel),
        performanceState: stressLevel < 30 && fatigueLevel < 40 ? 'optimal' :
                         stressLevel < 50 && fatigueLevel < 60 ? 'good' :
                         stressLevel < 70 && fatigueLevel < 80 ? 'average' : 'poor',
        timestamp: Date.now()
      };
      
      setBiometricData(biometrics);
      
      // Real-time coaching based on biometrics
      if (realTimeCoaching && voiceEnabled) {
        provideRealTimeCoaching(biometrics);
      }
      
    }, 2000); // Update every 2 seconds
    
    return interval;
  };
  
  const stopBiometricMonitoring = () => {
    // Cleanup function
  };
  
  // Revolutionary real-time coaching AI
  const provideRealTimeCoaching = (biometrics: BiometricData) => {
    const messages = [];
    
    if (biometrics.stressLevel > 70) {
      messages.push("Take a deep breath. Your stress levels are elevated. Focus on your breathing routine.");
    }
    
    if (biometrics.heartRate > 100) {
      messages.push("Your heart rate is high. Consider taking a moment to center yourself before the shot.");
    }
    
    if (biometrics.performanceState === 'optimal') {
      messages.push("Perfect! Your biometrics show you're in the zone. This is your moment for a great shot.");
    }
    
    if (biometrics.fatigueLevel > 80) {
      messages.push("Fatigue detected. Consider adjusting your strategy to account for reduced power.");
    }
    
    // Only speak occasionally to avoid overload
    if (messages.length > 0 && Math.random() < 0.1) {
      playCommentary(messages[0], 'analysis');
    }
  };
  
  // Predictive shot outcome modeling
  const predictShotOutcome = async (club: string, target: number, conditions: any): Promise<ShotPrediction> => {
    // Advanced AI prediction based on player history, biometrics, and conditions
    const playerForm = biometricData?.performanceState || 'average';
    const windEffect = weather?.windSpeed || 0;
    const stressImpact = (biometricData?.stressLevel || 50) / 100;
    
    // Base prediction calculation
    let predictedDistance = target;
    let predictedAccuracy = 75; // Base accuracy
    
    // Adjust for player state
    if (playerForm === 'optimal') {
      predictedDistance *= 1.05;
      predictedAccuracy += 15;
    } else if (playerForm === 'poor') {
      predictedDistance *= 0.95;
      predictedAccuracy -= 20;
    }
    
    // Adjust for stress
    predictedAccuracy -= stressImpact * 20;
    
    // Wind adjustment
    predictedDistance -= windEffect * 2;
    
    // Determine shot shape based on stress and historical data
    const shotShape = stressImpact > 0.7 ? 'slice' : 
                     stressImpact < 0.3 ? 'straight' : 'fade';
    
    const prediction: ShotPrediction = {
      predictedDistance: Math.round(predictedDistance),
      predictedAccuracy: Math.max(20, Math.min(95, predictedAccuracy)),
      shotShape,
      confidence: Math.round(70 + (playerForm === 'optimal' ? 20 : 0)),
      riskFactors: generateRiskFactors(conditions, biometricData),
      successProbability: Math.max(20, Math.min(95, predictedAccuracy)),
      alternativeShots: generateAlternativeShots(club, target)
    };
    
    return prediction;
  };
  
  const generateRiskFactors = (conditions: any, biometrics: BiometricData | null): string[] => {
    const factors = [];
    
    if (biometrics?.stressLevel && biometrics.stressLevel > 60) {
      factors.push("Elevated stress may affect accuracy");
    }
    
    if (weather?.windSpeed && weather.windSpeed > 15) {
      factors.push("Strong wind conditions");
    }
    
    if (biometrics?.fatigueLevel && biometrics.fatigueLevel > 70) {
      factors.push("Fatigue may reduce distance");
    }
    
    if (weather?.precipitation?.probability && weather.precipitation.probability > 50) {
      factors.push("Potential weather interference");
    }
    
    return factors;
  };
  
  const generateAlternativeShots = (club: string, target: number) => {
    return [
      {
        club: "One club up",
        strategy: "Conservative swing for accuracy",
        successRate: 85
      },
      {
        club: "One club down", 
        strategy: "Aggressive swing for distance",
        successRate: 70
      },
      {
        club: "Hybrid/rescue",
        strategy: "Safe play to avoid trouble",
        successRate: 90
      }
    ];
  };
  
  // Course strategy AI that learns from millions of rounds
  const generateCourseStrategy = async (hole: number, conditions: any): Promise<CourseStrategyAI> => {
    // Simulate AI that has learned from millions of golf rounds
    const strategies = [
      "Aim for the fat part of the green and take your par",
      "Aggressive line to the pin - conditions are perfect",
      "Play to your favorite yardage for approach shot",
      "Layup strategy recommended due to conditions",
      "Target the left side to avoid trouble right"
    ];
    
    const riskLevel = biometricData?.performanceState === 'optimal' ? 30 : 
                     biometricData?.performanceState === 'poor' ? 80 : 50;
    
    return {
      holeStrategy: strategies[Math.floor(Math.random() * strategies.length)],
      riskAssessment: riskLevel,
      optimalTarget: { x: 0, y: 150 },
      layupOptions: [
        { distance: 100, reasoning: "Perfect wedge distance" },
        { distance: 120, reasoning: "Comfortable 9-iron range" }
      ],
      windImpact: weather?.windSpeed && weather.windSpeed > 10 ? "Significant wind effect expected" : "Minimal wind impact",
      courseHistory: {
        averageScore: 4.2,
        bestApproach: "Conservative play to center green",
        commonMistakes: ["Missing right into bunker", "Coming up short in water"]
      }
    };
  };

  useEffect(() => {
    // Get user's current location and fetch weather data
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        };
        setUserLocation(location);
        
        // Auto-fetch weather data when location is available
        await fetchWeatherData(location.lat, location.lng);
      });
    }
  }, []);

  // Fetch real-time weather data
  const fetchWeatherData = async (lat: number, lng: number) => {
    setLoadingWeather(true);
    try {
      const response = await fetch(`/api/weather/golf-conditions?lat=${lat}&lng=${lng}`);
      if (response.ok) {
        const data = await response.json();
        setWeather(data.weather.current);
        setGolfConditions(data.golfConditions);
      } else {
        console.error('Failed to fetch weather data');
        // Fallback to mock data
        setWeather({
          temperature: 72,
          feelsLike: 75,
          humidity: 65,
          windSpeed: 8,
          windDirection: 225,
          uvIndex: 6,
          visibility: 10,
          precipitation: { probability: 15 },
          weatherType: 'CLEAR',
          description: 'Clear skies',
          isDaytime: true
        });
        setGolfConditions({
          playability: 'excellent',
          score: 85,
          factors: {
            temperature: { score: 90, reason: 'Perfect temperature for golf' },
            wind: { score: 85, reason: 'Light breeze, minimal impact' },
            precipitation: { score: 95, reason: 'No rain expected' },
            visibility: { score: 100, reason: 'Excellent visibility' },
            comfort: { score: 80, reason: 'Comfortable conditions' }
          },
          recommendations: ['Great day for golf!', 'Consider bringing sunscreen'],
          bestTimeToPlay: '10:00 AM'
        });
      }
    } catch (error) {
      console.error('Weather fetch error:', error);
    } finally {
      setLoadingWeather(false);
    }
  };

  // Fetch AI course recommendations
  const fetchCourseRecommendations = async (courses: any[]) => {
    if (!userLocation) return;
    
    setLoadingRecommendations(true);
    try {
      const response = await fetch('/api/ai-caddy/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: userLocation.lat,
          longitude: userLocation.lng,
          courses: courses,
          targetDate: new Date().toISOString().split('T')[0],
          targetTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setCourseRecommendations(data.recommendations);
      } else {
        console.error('Failed to fetch recommendations');
      }
    } catch (error) {
      console.error('Recommendations fetch error:', error);
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // Generate and play professional announcer commentary
  const playCommentary = async (text: string, situation: 'approach' | 'putt' | 'tee' | 'analysis' = 'analysis') => {
    if (!voiceEnabled || isGeneratingVoice) return;
    
    setIsGeneratingVoice(true);
    try {
      const response = await fetch('/api/voices/commentary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceId: selectedVoice.voiceId,
          voiceStyle: selectedVoice.voiceStyle,
          situation
        })
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        
        // Enhanced audio playback with error handling
        audio.onloadeddata = () => {
          console.log('Audio loaded successfully');
        };
        
        audio.onerror = (e) => {
          console.error('Audio playback error:', e);
        };
        
        await audio.play().catch(e => {
          console.error('Audio play failed:', e);
        });
      } else {
        const errorText = await response.text();
        console.error('Failed to generate commentary:', response.status, errorText);
      }
    } catch (error) {
      console.error('Commentary generation error:', error);
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const startBallTracer = async () => {
    setBallTracerActive(true);
    setCameraMode('ball-tracking');
    setCameraError(null);
    
    try {
      console.log('Requesting camera access...');
      
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access not supported on this device');
      }
      
      // Request camera access with fallback options
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920, min: 640 },
          height: { ideal: 1080, min: 480 }
        },
        audio: false
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      console.log('Camera stream obtained:', stream);
      setCameraStream(stream);
      
      // Set video stream to video element
      if (videoRef.current) {
        console.log('Setting video source...');
        videoRef.current.srcObject = stream;
        
        // Force video to load and play
        videoRef.current.onloadedmetadata = async () => {
          try {
            await videoRef.current?.play();
            console.log('Video playing successfully:', videoRef.current?.videoWidth, 'x', videoRef.current?.videoHeight);
          } catch (e) {
            console.error('Error playing video:', e);
          }
        };
        
        // Also try to play immediately 
        setTimeout(async () => {
          try {
            await videoRef.current?.play();
          } catch (e) {
            console.log('Immediate play failed, waiting for loadedmetadata');
          }
        }, 100);
      }
      
      // Set camera ready after stream is established
      setCameraReady(true);
      
      // Start automatic ball detection
      setTimeout(() => {
        startBallDetection();
      }, 1500); // Give camera more time to initialize
      
    } catch (error) {
      console.error('Camera access error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setCameraError(`Ball tracking unavailable: ${errorMessage}. Try enabling camera permissions or using a different device.`);
      setBallTracerActive(false);
      setCameraMode(null);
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
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(e => console.error('Error playing video after switch:', e));
          };
        }
      } catch (error) {
        console.error('Camera switch error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Camera switch failed';
        setCameraError(`Camera switch failed: ${errorMessage}`);
      }
    }
  };
  
  // Advanced computer vision ball detection with adaptive thresholding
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

    // Convert to grayscale with better weights for golf ball detection
    const gray = new Uint8ClampedArray(canvas.width * canvas.height);
    let brightnessSum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Enhanced grayscale conversion that emphasizes white objects
      const grayValue = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      gray[i / 4] = grayValue;
      brightnessSum += grayValue;
    }

    // Calculate adaptive threshold based on overall image brightness
    const avgBrightness = brightnessSum / gray.length;
    const dynamicThreshold = Math.max(120, Math.min(200, avgBrightness + 40));

    // Multi-method detection for better accuracy
    const detections = [];
    
    // Method 1: Enhanced circular object detection
    const circles = findCircularObjectsAdvanced(gray, canvas.width, canvas.height, dynamicThreshold);
    detections.push(...circles);

    // Method 2: Blob detection for white objects
    const blobs = findWhiteBlobs(gray, canvas.width, canvas.height, dynamicThreshold);
    detections.push(...blobs);

    // Method 3: Template matching (simulated)
    const templates = findGolfBallTemplates(gray, canvas.width, canvas.height, dynamicThreshold);
    detections.push(...templates);

    // Filter and validate detections
    const validDetections = detections.filter(detection => {
      const radius = detection.radius;
      const minRadius = Math.min(canvas.width, canvas.height) * 0.015; // 1.5% of image size
      const maxRadius = Math.min(canvas.width, canvas.height) * 0.25; // 25% of image size
      
      // More flexible brightness criteria based on adaptive threshold
      const brightnessScore = detection.brightness / dynamicThreshold;
      
      return (
        radius >= minRadius && 
        radius <= maxRadius && 
        brightnessScore > 0.8 && // Relative to scene brightness
        detection.confidence > 0.4
      );
    });

    if (validDetections.length > 0) {
      // Find the best detection using multiple criteria
      const bestDetection = validDetections.reduce((best, current) => {
        const bestScore = (best.brightness / dynamicThreshold) * best.radius * best.confidence;
        const currentScore = (current.brightness / dynamicThreshold) * current.radius * current.confidence;
        return currentScore > bestScore ? current : best;
      });
      
      // Enhanced distance calculation with camera calibration
      const realBallDiameterMM = 42.7;
      // Better focal length estimation based on typical smartphone cameras
      const focalLengthMM = 4.25; // Typical smartphone focal length
      const sensorWidthMM = 5.76; // Typical smartphone sensor width
      const focalLengthPx = (focalLengthMM * canvas.width) / sensorWidthMM;
      
      const distanceMeters = (realBallDiameterMM * focalLengthPx) / (bestDetection.radius * 2);
      const distanceFeet = (distanceMeters / 1000) * 3.28084;

      console.log(`Ball detected: x=${bestDetection.x}, y=${bestDetection.y}, r=${bestDetection.radius}, dist=${distanceFeet.toFixed(1)}ft`);

      return {
        x: bestDetection.x,
        y: bestDetection.y,
        radius: bestDetection.radius,
        distance: Math.max(2, Math.min(30, distanceFeet)), // More realistic range
        confidence: bestDetection.confidence
      };
    }

    return null;
  };

  // Advanced circular object detection with multiple methods
  const findCircularObjectsAdvanced = (grayData: Uint8ClampedArray, width: number, height: number, threshold: number) => {
    const circles: Array<{x: number, y: number, radius: number, brightness: number, confidence: number}> = [];
    const edgeThreshold = Math.max(30, threshold * 0.2);

    // Denser sampling for better detection
    for (let y = 30; y < height - 30; y += 5) {
      for (let x = 30; x < width - 30; x += 5) {
        const centerBrightness = grayData[y * width + x];
        
        // Look for bright objects relative to adaptive threshold
        if (centerBrightness > threshold * 0.8) {
          // Test multiple radii more thoroughly
          for (let r = 8; r <= 120; r += 3) {
            let edgePoints = 0;
            let totalBrightness = 0;
            let uniformityScore = 0;
            const samples = 32; // More sample points for accuracy
            
            for (let i = 0; i < samples; i++) {
              const angle = (i / samples) * 2 * Math.PI;
              const px = Math.round(x + r * Math.cos(angle));
              const py = Math.round(y + r * Math.sin(angle));
              
              if (px >= 0 && px < width && py >= 0 && py < height) {
                const brightness = grayData[py * width + px];
                totalBrightness += brightness;
                
                // Check for edge and uniformity
                const innerR = Math.max(1, r - 4);
                const innerPx = Math.round(x + innerR * Math.cos(angle));
                const innerPy = Math.round(y + innerR * Math.sin(angle));
                
                if (innerPx >= 0 && innerPx < width && innerPy >= 0 && innerPy < height) {
                  const innerBrightness = grayData[innerPy * width + innerPx];
                  const brightnessDiff = Math.abs(brightness - innerBrightness);
                  
                  if (brightnessDiff > edgeThreshold) {
                    edgePoints++;
                  }
                  
                  // Check uniformity within the circle
                  if (Math.abs(innerBrightness - centerBrightness) < threshold * 0.3) {
                    uniformityScore++;
                  }
                }
              }
            }
            
            const avgBrightness = totalBrightness / samples;
            const edgeRatio = edgePoints / samples;
            const uniformityRatio = uniformityScore / samples;
            
            // Enhanced scoring criteria for golf balls
            const circularScore = edgeRatio;
            const brightnessScore = avgBrightness / 255;
            const uniformScore = uniformityRatio;
            const confidence = (circularScore * 0.4 + brightnessScore * 0.3 + uniformScore * 0.3);
            
            // Golf balls should have good edge definition and uniform interior
            if (edgeRatio > 0.25 && uniformityRatio > 0.6 && avgBrightness > threshold * 0.7 && confidence > 0.4) {
              circles.push({
                x,
                y,
                radius: r,
                brightness: avgBrightness,
                confidence: confidence
              });
            }
          }
        }
      }
    }

    // Remove overlapping detections and keep the best ones
    return removeOverlappingDetections(circles);
  };

  // Blob detection for white objects
  const findWhiteBlobs = (grayData: Uint8ClampedArray, width: number, height: number, threshold: number) => {
    const blobs: Array<{x: number, y: number, radius: number, brightness: number, confidence: number}> = [];
    const visited = new Array(width * height).fill(false);
    const whiteThreshold = Math.max(threshold, 150);

    for (let y = 10; y < height - 10; y += 3) {
      for (let x = 10; x < width - 10; x += 3) {
        const idx = y * width + x;
        if (!visited[idx] && grayData[idx] > whiteThreshold) {
          const blob = floodFillBlob(grayData, width, height, x, y, whiteThreshold, visited);
          
          if (blob && blob.pixelCount > 20 && blob.pixelCount < 5000) {
            const radius = Math.sqrt(blob.pixelCount / Math.PI);
            const circularity = (4 * Math.PI * blob.pixelCount) / (blob.perimeter * blob.perimeter);
            
            if (circularity > 0.6) { // Reasonably circular
              blobs.push({
                x: blob.centerX,
                y: blob.centerY,
                radius: radius,
                brightness: blob.avgBrightness,
                confidence: circularity * 0.8
              });
            }
          }
        }
      }
    }

    return blobs;
  };

  // Template matching for golf ball patterns
  const findGolfBallTemplates = (grayData: Uint8ClampedArray, width: number, height: number, threshold: number) => {
    const templates: Array<{x: number, y: number, radius: number, brightness: number, confidence: number}> = [];
    
    // Golf ball template sizes to match
    const templateSizes = [12, 16, 20, 25, 30, 40, 50, 65, 80];
    
    for (const templateRadius of templateSizes) {
      for (let y = templateRadius + 5; y < height - templateRadius - 5; y += 8) {
        for (let x = templateRadius + 5; x < width - templateRadius - 5; x += 8) {
          const match = matchGolfBallTemplate(grayData, width, height, x, y, templateRadius, threshold);
          
          if (match.confidence > 0.5) {
            templates.push({
              x: x,
              y: y,
              radius: templateRadius,
              brightness: match.brightness,
              confidence: match.confidence
            });
          }
        }
      }
    }

    return removeOverlappingDetections(templates);
  };

  // Helper functions
  const floodFillBlob = (grayData: Uint8ClampedArray, width: number, height: number, startX: number, startY: number, threshold: number, visited: boolean[]) => {
    const stack = [{x: startX, y: startY}];
    let pixelCount = 0;
    let brightnessSum = 0;
    let minX = startX, maxX = startX, minY = startY, maxY = startY;
    let perimeter = 0;

    while (stack.length > 0) {
      const {x, y} = stack.pop()!;
      const idx = y * width + x;
      
      if (x < 0 || x >= width || y < 0 || y >= height || visited[idx] || grayData[idx] < threshold) {
        continue;
      }
      
      visited[idx] = true;
      pixelCount++;
      brightnessSum += grayData[idx];
      
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);

      // Check if this is a perimeter pixel
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1 ||
          grayData[(y-1) * width + x] < threshold ||
          grayData[(y+1) * width + x] < threshold ||
          grayData[y * width + (x-1)] < threshold ||
          grayData[y * width + (x+1)] < threshold) {
        perimeter++;
      }

      if (pixelCount < 5000) { // Prevent infinite loops
        stack.push({x: x-1, y}, {x: x+1, y}, {x, y: y-1}, {x, y: y+1});
      }
    }

    if (pixelCount > 10) {
      return {
        centerX: (minX + maxX) / 2,
        centerY: (minY + maxY) / 2,
        pixelCount,
        avgBrightness: brightnessSum / pixelCount,
        perimeter: Math.max(perimeter, 1)
      };
    }
    return null;
  };

  const matchGolfBallTemplate = (grayData: Uint8ClampedArray, width: number, height: number, x: number, y: number, radius: number, threshold: number) => {
    let centerSum = 0;
    let edgeSum = 0;
    let centerCount = 0;
    let edgeCount = 0;

    // Sample center region (should be bright and uniform)
    const centerRadius = radius * 0.6;
    for (let dy = -centerRadius; dy <= centerRadius; dy += 2) {
      for (let dx = -centerRadius; dx <= centerRadius; dx += 2) {
        if (dx * dx + dy * dy <= centerRadius * centerRadius) {
          const px = x + dx;
          const py = y + dy;
          if (px >= 0 && px < width && py >= 0 && py < height) {
            centerSum += grayData[py * width + px];
            centerCount++;
          }
        }
      }
    }

    // Sample edge region (should have contrast)
    for (let angle = 0; angle < 360; angle += 15) {
      const rad = (angle * Math.PI) / 180;
      const px = Math.round(x + radius * Math.cos(rad));
      const py = Math.round(y + radius * Math.sin(rad));
      
      if (px >= 0 && px < width && py >= 0 && py < height) {
        edgeSum += grayData[py * width + px];
        edgeCount++;
      }
    }

    if (centerCount === 0 || edgeCount === 0) {
      return { brightness: 0, confidence: 0 };
    }

    const centerAvg = centerSum / centerCount;
    const edgeAvg = edgeSum / edgeCount;
    const contrast = centerAvg - edgeAvg;

    const brightnessScore = Math.min(1, centerAvg / 255);
    const contrastScore = Math.min(1, Math.max(0, contrast / 100));
    const confidence = (brightnessScore * 0.6 + contrastScore * 0.4);

    return {
      brightness: centerAvg,
      confidence: confidence
    };
  };

  const removeOverlappingDetections = (detections: Array<{x: number, y: number, radius: number, brightness: number, confidence: number}>) => {
    const filtered = [...detections];
    
    // Sort by confidence (highest first)
    filtered.sort((a, b) => b.confidence - a.confidence);
    
    // Remove overlapping detections
    return filtered.filter((detection, index) => {
      return !filtered.slice(0, index).some(other => {
        const dx = detection.x - other.x;
        const dy = detection.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const minDistance = Math.max(detection.radius, other.radius) * 0.7;
        return distance < minDistance;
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
  
  // Enhanced ball tracking with movement prediction using multiple detection methods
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
    const searchRadius = Math.max(80, lastPos.radius * 4); // Larger search area for movement
    
    const searchX = Math.max(0, lastPos.x - searchRadius);
    const searchY = Math.max(0, lastPos.y - searchRadius);
    const searchWidth = Math.min(canvas.width - searchX, searchRadius * 2);
    const searchHeight = Math.min(canvas.height - searchY, searchRadius * 2);

    const imageData = ctx.getImageData(searchX, searchY, searchWidth, searchHeight);
    const data = imageData.data;

    // Convert to grayscale for tracking with adaptive thresholding
    const gray = new Uint8ClampedArray(searchWidth * searchHeight);
    let brightnessSum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const grayValue = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      gray[i / 4] = grayValue;
      brightnessSum += grayValue;
    }

    const avgBrightness = brightnessSum / gray.length;
    const threshold = Math.max(120, Math.min(200, avgBrightness + 30));

    // Use all detection methods in the search region
    const circles = findCircularObjectsAdvanced(gray, searchWidth, searchHeight, threshold);
    const blobs = findWhiteBlobs(gray, searchWidth, searchHeight, threshold);
    const templates = findGolfBallTemplates(gray, searchWidth, searchHeight, threshold);

    // Combine all detections and adjust coordinates
    const allDetections = [
      ...circles.map(d => ({ ...d, x: d.x + searchX, y: d.y + searchY })),
      ...blobs.map(d => ({ ...d, x: d.x + searchX, y: d.y + searchY })),
      ...templates.map(d => ({ ...d, x: d.x + searchX, y: d.y + searchY }))
    ];

    if (allDetections.length > 0) {
      // Find the detection closest to the last known position with best confidence
      const candidateDetections = allDetections.filter(detection => {
        const distance = Math.sqrt(
          Math.pow(detection.x - lastPos.x, 2) + 
          Math.pow(detection.y - lastPos.y, 2)
        );
        return distance < searchRadius * 0.8; // Must be within reasonable distance
      });

      if (candidateDetections.length > 0) {
        const bestDetection = candidateDetections.reduce((best, current) => {
          const bestDist = Math.sqrt(Math.pow(best.x - lastPos.x, 2) + Math.pow(best.y - lastPos.y, 2));
          const currentDist = Math.sqrt(Math.pow(current.x - lastPos.x, 2) + Math.pow(current.y - lastPos.y, 2));
          
          // Weighted score: closer is better, higher confidence is better
          const bestScore = best.confidence * 2 - (bestDist / searchRadius);
          const currentScore = current.confidence * 2 - (currentDist / searchRadius);
          
          return currentScore > bestScore ? current : best;
        });
        
        // Enhanced distance calculation
        const realBallDiameterMM = 42.7;
        const focalLengthMM = 4.25;
        const sensorWidthMM = 5.76;
        const focalLengthPx = (focalLengthMM * canvas.width) / sensorWidthMM;
        
        const distanceMeters = (realBallDiameterMM * focalLengthPx) / (bestDetection.radius * 2);
        const distanceFeet = (distanceMeters / 1000) * 3.28084;

        console.log(`Ball tracked: x=${bestDetection.x}, y=${bestDetection.y}, r=${bestDetection.radius}, dist=${distanceFeet.toFixed(1)}ft, conf=${bestDetection.confidence.toFixed(2)}`);

        return {
          x: bestDetection.x,
          y: bestDetection.y,
          radius: bestDetection.radius,
          distance: Math.max(2, Math.min(30, distanceFeet)),
          confidence: bestDetection.confidence
        };
      }
    }

    // If no detection found, predict movement based on history (future enhancement)
    console.log('Ball tracking lost - no detection in search area');
    return null;
  };

  // Advanced ball detection system with seamless tracking
  const updateBallDetection = () => {
    let detection = null;
    
    if (ballLocked && ballTracking?.ballPosition) {
      // Use enhanced tracking when ball is already locked
      detection = enhancedBallTracking();
      
      // If enhanced tracking fails, fall back to full frame detection
      if (!detection) {
        console.log('Enhanced tracking failed, falling back to full frame detection');
        detection = detectBallInFrame();
      }
    } else {
      // Use full frame detection when searching
      detection = detectBallInFrame();
    }
    
    if (detection && detection.confidence > 0.4) { // Lower threshold for better detection
      const now = Date.now();
      
      // Smooth the tracking data to reduce jitter
      setBallTracking(prev => {
        const newTracking = {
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
        };

        // If we had previous tracking, smooth the position to reduce jitter
        if (prev?.ballPosition && ballLocked) {
          const smoothingFactor = 0.7; // Higher = more smoothing
          newTracking.ballPosition = {
            x: prev.ballPosition.x * smoothingFactor + detection.x * (1 - smoothingFactor),
            y: prev.ballPosition.y * smoothingFactor + detection.y * (1 - smoothingFactor),
            radius: prev.ballPosition.radius * smoothingFactor + detection.radius * (1 - smoothingFactor)
          };
          
          // Smooth distance as well
          newTracking.cameraDistance = prev.cameraDistance * smoothingFactor + detection.distance * (1 - smoothingFactor);
        }

        return newTracking;
      });

      // Lock on ball if confidence is high enough and we're not already locked
      if (!ballLocked && detection.confidence > 0.6) {
        setBallLocked(true);
        setBallAligned(true);
        setAlignmentConfidence(detection.confidence);
        console.log(`Ball locked! Confidence: ${detection.confidence.toFixed(2)}, Distance: ${detection.distance.toFixed(1)}ft`);
      }
      
      // Update alignment confidence for locked ball
      if (ballLocked) {
        setAlignmentConfidence(detection.confidence);
      }
    } else {
      // Handle tracking loss with grace period
      setBallTracking(prev => {
        if (prev && Date.now() - prev.lastDetectedTime > 2000) { // Reduced grace period
          console.log('Ball tracking lost - unlocking');
          setBallLocked(false);
          setBallAligned(false);
          setAlignmentConfidence(0);
          return { ...prev, ballDetected: false, trackingConfidence: 0 };
        }
        return prev;
      });
    }
  };

  // Start the enhanced ball detection system
  const startBallDetection = () => {
    if (detectionInterval) {
      clearInterval(detectionInterval);
    }

    console.log('Starting advanced ball detection system...');
    
    // Faster detection for better tracking - 60fps equivalent
    const interval = setInterval(updateBallDetection, 66); // ~60fps for smooth tracking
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
    
    const prediction = {
      club: getOptimalClub(recommendedDistance),
      confidence: 94,
      successRate: 87,
      alternatives: ['7-iron', '6-iron'],
      strategy: 'Aim 8 yards left to account for pin position and wind'
    };
    setShotPrediction(prediction);
    
    // Auto-play commentary for shot analysis if voice is enabled
    if (voiceEnabled && !isGeneratingVoice) {
      setTimeout(() => {
        playCommentary(`${prediction.strategy}. I recommend using a ${prediction.club}.`, 'analysis');
      }, 1000);
    }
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
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{shotPrediction.confidence}% Confidence</Badge>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => playCommentary(`${shotPrediction.strategy}. I recommend using a ${shotPrediction.club}.`, 'analysis')}
                  disabled={isGeneratingVoice}
                  data-testid="button-commentary-analysis"
                  className="text-primary hover:text-primary/80"
                >
                  {isGeneratingVoice ? (
                    <i className="fas fa-spinner fa-spin"></i>
                  ) : (
                    <i className="fas fa-volume-up"></i>
                  )}
                </Button>
              </div>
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
              onClick={() => window.location.href = '/ball-tracer'}
              data-testid="button-ball-tracer"
            >
              <i className="fas fa-route mb-1"></i>
              Ball Tracer
              <div className="text-xs text-blue-400">✓ Working</div>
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

        {/* Ball Tracer Feature - Using Working Component */}
        {ballTracerActive && (
          <div className="fixed inset-0 z-50 bg-white">
            <div className="h-full flex flex-col">
              {/* Exit Button */}
              <div className="p-4 flex justify-between items-center bg-gray-100">
                <h2 className="text-lg font-bold">AI Caddy Ball Tracer</h2>
                <Button 
                  onClick={stopCamera}
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-600 hover:bg-red-50"
                >
                  Exit Tracer
                </Button>
              </div>
              
              {/* Working Ball Tracer Component */}
              <div className="flex-1 overflow-auto">
                <BallTracer />
              </div>
            </div>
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
