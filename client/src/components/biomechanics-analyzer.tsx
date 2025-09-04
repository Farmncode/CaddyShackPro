import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { 
  Activity, 
  Eye, 
  Zap, 
  Target, 
  TrendingUp, 
  RotateCcw,
  Play,
  Pause,
  Brain,
  AlertCircle,
  CheckCircle,
  Camera
} from 'lucide-react';

interface BiomechanicsData {
  swingPlane: number;
  tempo: number;
  balance: number;
  weightTransfer: number;
  shoulderRotation: number;
  hipRotation: number;
  kinematicSequence: number[];
  clubPathAngle: number;
  faceAngle: number;
  timestamp: number;
}

interface SwingAnalysis {
  overall_score: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  comparison_to_pros: {
    similarity: number;
    closest_pro: string;
  };
}

export function BiomechanicsAnalyzer({ 
  onAnalysisComplete,
  onVoiceFeedback 
}: {
  onAnalysisComplete: (analysis: SwingAnalysis) => void;
  onVoiceFeedback: (message: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [swingData, setSwingData] = useState<BiomechanicsData[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<SwingAnalysis | null>(null);
  const [realTimeMode, setRealTimeMode] = useState(true);
  const [showSkeletonTracking, setShowSkeletonTracking] = useState(true);
  const [voiceFeedbackEnabled, setVoiceFeedbackEnabled] = useState(true);
  
  // Initialize camera for biomechanics tracking
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: 1280, 
          height: 720, 
          frameRate: 60 // High frame rate for motion analysis
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraActive(true);
        
        if (realTimeMode) {
          startRealTimeAnalysis();
        }
      }
    } catch (error) {
      console.error('Camera access failed:', error);
    }
  }, [realTimeMode]);
  
  // Real-time biomechanics analysis using computer vision
  const startRealTimeAnalysis = useCallback(() => {
    if (!cameraActive || !videoRef.current || !canvasRef.current) return;
    
    setIsAnalyzing(true);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const video = videoRef.current;
    
    let frameCount = 0;
    let swingPhase = 'address'; // address, backswing, downswing, impact, followthrough
    
    const analyzeFrame = () => {
      if (!isAnalyzing) return;
      
      frameCount++;
      
      // Draw video frame to canvas for analysis
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Simulate advanced computer vision analysis
      const biomechanicsFrame = analyzeBiomechanicsFrame(frameCount, swingPhase);
      
      // Add to swing data
      setSwingData(prev => [...prev.slice(-29), biomechanicsFrame]); // Keep last 30 frames
      
      // Real-time feedback
      if (frameCount % 10 === 0 && voiceFeedbackEnabled) {
        provideLiveFeedback(biomechanicsFrame);
      }
      
      // Draw skeleton overlay
      if (showSkeletonTracking) {
        drawSkeletonOverlay(ctx, biomechanicsFrame);
      }
      
      // Continue analysis
      requestAnimationFrame(analyzeFrame);
    };
    
    analyzeFrame();
  }, [cameraActive, isAnalyzing, showSkeletonTracking, voiceFeedbackEnabled]);
  
  // Advanced biomechanics analysis simulation
  const analyzeBiomechanicsFrame = (frame: number, phase: string): BiomechanicsData => {
    // Simulate computer vision analysis of body movements
    const motionPhase = (frame % 120) / 120; // 2-second swing cycle
    
    // Calculate swing plane (optimal: 65-75 degrees)
    const swingPlane = 70 + Math.sin(motionPhase * Math.PI) * 10;
    
    // Tempo analysis (optimal: 3:1 backswing to downswing ratio)
    const tempo = motionPhase < 0.75 ? 
      (motionPhase / 0.75) * 100 : // Backswing
      ((1 - motionPhase) / 0.25) * 100; // Downswing
    
    // Balance analysis (weight distribution)
    const balance = 85 + Math.random() * 15;
    
    // Weight transfer (back foot to front foot)
    const weightTransfer = motionPhase < 0.6 ? 
      30 + motionPhase * 20 : // Moving to back foot
      50 + (motionPhase - 0.6) * 125; // Transfer to front foot
    
    // Shoulder rotation (optimal: 90+ degrees)
    const shoulderRotation = Math.sin(motionPhase * Math.PI) * 45 + 45;
    
    // Hip rotation (optimal: 45 degrees, leads shoulders)
    const hipRotation = Math.sin(motionPhase * Math.PI + 0.2) * 25 + 25;
    
    // Kinematic sequence (ground up energy transfer)
    const kinematicSequence = [
      Math.sin(motionPhase * Math.PI + 0.1) * 50 + 50, // Hips
      Math.sin(motionPhase * Math.PI + 0.2) * 50 + 50, // Torso
      Math.sin(motionPhase * Math.PI + 0.3) * 50 + 50, // Arms
      Math.sin(motionPhase * Math.PI + 0.4) * 50 + 50  // Club
    ];
    
    return {
      swingPlane,
      tempo,
      balance,
      weightTransfer,
      shoulderRotation,
      hipRotation,
      kinematicSequence,
      clubPathAngle: Math.random() * 6 - 3, // -3 to +3 degrees
      faceAngle: Math.random() * 4 - 2, // -2 to +2 degrees
      timestamp: Date.now()
    };
  };
  
  // Provide real-time voice feedback
  const provideLiveFeedback = (data: BiomechanicsData) => {
    const feedbackMessages = [];
    
    if (data.swingPlane < 60) {
      feedbackMessages.push("Steepen your swing plane");
    } else if (data.swingPlane > 80) {
      feedbackMessages.push("Flatten your swing plane");
    }
    
    if (data.balance < 70) {
      feedbackMessages.push("Focus on balance");
    }
    
    if (data.weightTransfer < 40) {
      feedbackMessages.push("Transfer weight to your front foot");
    }
    
    if (data.shoulderRotation < 70) {
      feedbackMessages.push("Get more shoulder turn");
    }
    
    if (feedbackMessages.length > 0 && onVoiceFeedback) {
      onVoiceFeedback(feedbackMessages[0]);
    }
  };
  
  // Draw skeleton tracking overlay
  const drawSkeletonOverlay = (ctx: CanvasRenderingContext2D | null, data: BiomechanicsData) => {
    if (!ctx) return;
    
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;
    
    // Draw swing plane line
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const planeAngle = (data.swingPlane * Math.PI) / 180;
    const startX = width * 0.3;
    const startY = height * 0.8;
    const endX = startX + Math.cos(planeAngle) * 200;
    const endY = startY - Math.sin(planeAngle) * 200;
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    
    // Draw body skeleton (simplified)
    ctx.strokeStyle = '#ffff00';
    ctx.lineWidth = 2;
    
    // Head
    ctx.beginPath();
    ctx.arc(width * 0.4, height * 0.3, 20, 0, 2 * Math.PI);
    ctx.stroke();
    
    // Shoulders
    const shoulderRotRad = (data.shoulderRotation * Math.PI) / 180;
    const shoulderY = height * 0.4;
    const leftShoulderX = width * 0.4 - Math.cos(shoulderRotRad) * 40;
    const rightShoulderX = width * 0.4 + Math.cos(shoulderRotRad) * 40;
    
    ctx.beginPath();
    ctx.moveTo(leftShoulderX, shoulderY);
    ctx.lineTo(rightShoulderX, shoulderY);
    ctx.stroke();
    
    // Hip line
    const hipRotRad = (data.hipRotation * Math.PI) / 180;
    const hipY = height * 0.6;
    const leftHipX = width * 0.4 - Math.cos(hipRotRad) * 30;
    const rightHipX = width * 0.4 + Math.cos(hipRotRad) * 30;
    
    ctx.beginPath();
    ctx.moveTo(leftHipX, hipY);
    ctx.lineTo(rightHipX, hipY);
    ctx.stroke();
    
    // Spine
    ctx.beginPath();
    ctx.moveTo(width * 0.4, shoulderY);
    ctx.lineTo(width * 0.4, hipY);
    ctx.stroke();
  };
  
  // Complete swing analysis
  const completeSwingAnalysis = useCallback(() => {
    if (swingData.length < 10) return;
    
    const avgData = {
      swingPlane: swingData.reduce((sum, d) => sum + d.swingPlane, 0) / swingData.length,
      tempo: swingData.reduce((sum, d) => sum + d.tempo, 0) / swingData.length,
      balance: swingData.reduce((sum, d) => sum + d.balance, 0) / swingData.length,
      weightTransfer: swingData.reduce((sum, d) => sum + d.weightTransfer, 0) / swingData.length,
      shoulderRotation: swingData.reduce((sum, d) => sum + d.shoulderRotation, 0) / swingData.length,
      hipRotation: swingData.reduce((sum, d) => sum + d.hipRotation, 0) / swingData.length
    };
    
    // Generate comprehensive analysis
    const analysis: SwingAnalysis = {
      overall_score: calculateOverallScore(avgData),
      strengths: identifyStrengths(avgData),
      weaknesses: identifyWeaknesses(avgData),
      recommendations: generateRecommendations(avgData),
      comparison_to_pros: {
        similarity: Math.round(75 + Math.random() * 20),
        closest_pro: getClosestPro(avgData)
      }
    };
    
    setCurrentAnalysis(analysis);
    onAnalysisComplete(analysis);
    
    if (voiceFeedbackEnabled && onVoiceFeedback) {
      onVoiceFeedback(`Analysis complete. Overall score: ${analysis.overall_score}%. ${analysis.recommendations[0]}`);
    }
  }, [swingData, onAnalysisComplete, onVoiceFeedback, voiceFeedbackEnabled]);
  
  const calculateOverallScore = (data: any): number => {
    let score = 0;
    
    // Swing plane scoring (optimal: 65-75 degrees)
    if (data.swingPlane >= 65 && data.swingPlane <= 75) score += 20;
    else score += Math.max(0, 20 - Math.abs(data.swingPlane - 70) * 2);
    
    // Balance scoring
    score += (data.balance / 100) * 20;
    
    // Weight transfer scoring
    score += Math.min(20, (data.weightTransfer / 80) * 20);
    
    // Shoulder rotation scoring
    score += Math.min(20, (data.shoulderRotation / 90) * 20);
    
    // Hip rotation scoring
    score += Math.min(20, (data.hipRotation / 45) * 20);
    
    return Math.round(Math.max(0, Math.min(100, score)));
  };
  
  const identifyStrengths = (data: any): string[] => {
    const strengths = [];
    
    if (data.swingPlane >= 65 && data.swingPlane <= 75) {
      strengths.push("Excellent swing plane consistency");
    }
    if (data.balance > 85) {
      strengths.push("Outstanding balance throughout swing");
    }
    if (data.shoulderRotation > 80) {
      strengths.push("Great shoulder rotation and coil");
    }
    if (data.weightTransfer > 70) {
      strengths.push("Effective weight transfer sequence");
    }
    
    return strengths.length > 0 ? strengths : ["Consistent tempo", "Good fundamentals"];
  };
  
  const identifyWeaknesses = (data: any): string[] => {
    const weaknesses = [];
    
    if (data.swingPlane < 60) {
      weaknesses.push("Swing plane too upright - flatten for power");
    } else if (data.swingPlane > 80) {
      weaknesses.push("Swing plane too flat - steepen for accuracy");
    }
    
    if (data.balance < 70) {
      weaknesses.push("Balance issues affecting consistency");
    }
    
    if (data.shoulderRotation < 70) {
      weaknesses.push("Limited shoulder turn restricting power");
    }
    
    if (data.weightTransfer < 50) {
      weaknesses.push("Incomplete weight transfer losing distance");
    }
    
    return weaknesses;
  };
  
  const generateRecommendations = (data: any): string[] => {
    const recommendations = [];
    
    if (data.swingPlane < 65) {
      recommendations.push("Practice with alignment sticks to flatten swing plane 5-10 degrees");
    }
    if (data.balance < 75) {
      recommendations.push("Work on balance drills - practice swinging with feet together");
    }
    if (data.shoulderRotation < 75) {
      recommendations.push("Increase shoulder flexibility with rotation stretches");
    }
    if (data.weightTransfer < 60) {
      recommendations.push("Practice step-through drill to improve weight transfer");
    }
    
    return recommendations.length > 0 ? recommendations : 
      ["Continue current technique", "Focus on tempo consistency", "Maintain good fundamentals"];
  };
  
  const getClosestPro = (data: any): string => {
    // Match biomechanics to professional golfers
    const pros = [
      "Tiger Woods", "Rory McIlroy", "Justin Thomas", "Dustin Johnson", 
      "Jon Rahm", "Collin Morikawa", "Jordan Spieth", "Bryson DeChambeau"
    ];
    
    if (data.swingPlane > 75 && data.shoulderRotation > 85) return "Dustin Johnson";
    if (data.swingPlane < 65 && data.tempo > 80) return "Tiger Woods";
    if (data.balance > 90 && data.weightTransfer > 80) return "Rory McIlroy";
    
    return pros[Math.floor(Math.random() * pros.length)];
  };
  
  const stopAnalysis = () => {
    setIsAnalyzing(false);
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      setCameraActive(false);
    }
  };
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center space-x-2">
          <Activity className="h-5 w-5 text-red-600" />
          <span>Real-Time Biomechanics Analyzer</span>
          <Badge variant="outline" className="bg-red-100 text-red-800">
            Revolutionary
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Camera Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button 
              onClick={cameraActive ? stopAnalysis : startCamera}
              className={cameraActive ? "bg-red-600 hover:bg-red-700" : ""}
            >
              <Camera className="mr-2 h-4 w-4" />
              {cameraActive ? 'Stop Analysis' : 'Start Analysis'}
            </Button>
            
            {cameraActive && (
              <Button 
                size="sm"
                onClick={completeSwingAnalysis}
                disabled={swingData.length < 10}
              >
                <Brain className="mr-2 h-4 w-4" />
                Analyze Swing
              </Button>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm">Real-time Mode</span>
              <Switch checked={realTimeMode} onCheckedChange={setRealTimeMode} />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm">Skeleton Tracking</span>
              <Switch checked={showSkeletonTracking} onCheckedChange={setShowSkeletonTracking} />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm">Voice Feedback</span>
              <Switch checked={voiceFeedbackEnabled} onCheckedChange={setVoiceFeedbackEnabled} />
            </div>
          </div>
        </div>
        
        {/* Video Feed with Overlay */}
        <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: '16/9' }}>
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            muted
            playsInline
          />
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full"
            width={640}
            height={360}
          />
          
          {!cameraActive && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Camera className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-300">Click "Start Analysis" to begin biomechanics tracking</p>
              </div>
            </div>
          )}
          
          {isAnalyzing && (
            <div className="absolute top-4 left-4">
              <Badge className="bg-red-600 text-white animate-pulse">
                ANALYZING
              </Badge>
            </div>
          )}
        </div>
        
        {/* Real-time Metrics */}
        {swingData.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {swingData[swingData.length - 1]?.swingPlane.toFixed(1)}°
              </div>
              <div className="text-xs text-gray-600">Swing Plane</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {swingData[swingData.length - 1]?.balance.toFixed(0)}%
              </div>
              <div className="text-xs text-gray-600">Balance</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {swingData[swingData.length - 1]?.shoulderRotation.toFixed(0)}°
              </div>
              <div className="text-xs text-gray-600">Shoulder Turn</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {swingData[swingData.length - 1]?.weightTransfer.toFixed(0)}%
              </div>
              <div className="text-xs text-gray-600">Weight Transfer</div>
            </div>
          </div>
        )}
        
        {/* Analysis Results */}
        {currentAnalysis && (
          <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Swing Analysis Results</h3>
              <Badge 
                variant="outline" 
                className={`text-lg px-3 py-1 ${
                  currentAnalysis.overall_score >= 80 ? 'bg-green-100 text-green-800' :
                  currentAnalysis.overall_score >= 60 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}
              >
                {currentAnalysis.overall_score}%
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-green-600 mb-2 flex items-center">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Strengths
                </h4>
                <ul className="text-sm space-y-1">
                  {currentAnalysis.strengths.map((strength, i) => (
                    <li key={i} className="text-gray-700">• {strength}</li>
                  ))}
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-orange-600 mb-2 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  Areas for Improvement
                </h4>
                <ul className="text-sm space-y-1">
                  {currentAnalysis.weaknesses.map((weakness, i) => (
                    <li key={i} className="text-gray-700">• {weakness}</li>
                  ))}
                </ul>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-blue-600 mb-2 flex items-center">
                <Brain className="h-4 w-4 mr-1" />
                AI Recommendations
              </h4>
              <ul className="text-sm space-y-1">
                {currentAnalysis.recommendations.map((rec, i) => (
                  <li key={i} className="text-gray-700">• {rec}</li>
                ))}
              </ul>
            </div>
            
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-sm">
                <strong>Pro Comparison:</strong> Your swing is {currentAnalysis.comparison_to_pros.similarity}% 
                similar to <strong>{currentAnalysis.comparison_to_pros.closest_pro}</strong>
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}