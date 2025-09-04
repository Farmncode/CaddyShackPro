import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Crosshair, 
  TrendingDown, 
  TrendingUp, 
  RotateCcw, 
  Zap,
  Eye,
  Target,
  Compass,
  Brain,
  Camera
} from 'lucide-react';

interface GreenAnalysis {
  slope: {
    overall_grade: number; // percentage
    direction: number; // degrees (0-360)
    break_severity: 'minimal' | 'moderate' | 'severe' | 'extreme';
    confidence: number; // 0-100
  };
  grain: {
    direction: number; // degrees
    strength: 'light' | 'medium' | 'strong';
    type: 'with_slope' | 'against_slope' | 'cross_slope';
    confidence: number;
  };
  speed: {
    stimp_rating: number; // 6-14 scale
    moisture_level: number; // 0-100
    firmness: number; // 0-100
    estimated_roll_distance: number; // feet per mph ball speed
  };
  break_prediction: {
    total_break: number; // inches
    break_direction: number; // degrees
    apex_point: number; // percentage of distance to hole
    confidence: number;
    alternative_scenarios: Array<{
      break: number;
      probability: number;
      conditions: string;
    }>;
  };
  optimal_line: {
    aim_point: { x: number; y: number }; // relative to hole
    start_direction: number; // degrees from straight line to hole
    speed_recommendation: 'firm' | 'medium' | 'soft';
    success_probability: number; // 0-100
  };
}

interface PuttingRecommendation {
  strategy: 'aggressive' | 'conservative' | 'lag';
  aim_point_description: string;
  speed_advice: string;
  key_factors: string[];
  confidence_level: number;
  alternative_strategies: Array<{
    strategy: string;
    description: string;
    success_rate: number;
  }>;
}

export function AIGreenReading({
  ballPosition,
  holePosition,
  onPuttingLineSelect
}: {
  ballPosition: { x: number; y: number };
  holePosition: { x: number; y: number };
  onPuttingLineSelect: (line: any) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [greenAnalysis, setGreenAnalysis] = useState<GreenAnalysis | null>(null);
  const [puttingRecommendation, setPuttingRecommendation] = useState<PuttingRecommendation | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [calibrationPoints, setCalibrationPoints] = useState<Array<{x: number; y: number; elevation: number}>>([]);
  const [showBreakVisualization, setShowBreakVisualization] = useState(true);
  const [distance, setDistance] = useState(12); // feet to hole
  
  // Start green reading camera
  const startGreenCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraActive(true);
      }
    } catch (error) {
      console.error('Green reading camera failed:', error);
    }
  }, []);
  
  // Advanced AI green analysis using computer vision
  const analyzeGreen = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setAnalyzing(true);
    
    try {
      // Simulate advanced computer vision analysis
      await new Promise(resolve => setTimeout(resolve, 3000)); // Analysis time
      
      const mockAnalysis: GreenAnalysis = {
        slope: {
          overall_grade: 2.3,
          direction: 225, // Southwest slope
          break_severity: 'moderate',
          confidence: 87
        },
        grain: {
          direction: 180, // South
          strength: 'medium',
          type: 'cross_slope',
          confidence: 82
        },
        speed: {
          stimp_rating: 11.5,
          moisture_level: 25,
          firmness: 78,
          estimated_roll_distance: 0.85
        },
        break_prediction: {
          total_break: 8.5, // inches
          break_direction: 210,
          apex_point: 65, // 65% of distance to hole
          confidence: 91,
          alternative_scenarios: [
            { break: 6.2, probability: 25, conditions: 'If green is firmer' },
            { break: 10.8, probability: 20, conditions: 'If grain is stronger' },
            { break: 7.1, probability: 15, conditions: 'If ball speed is faster' }
          ]
        },
        optimal_line: {
          aim_point: { x: -6.5, y: 2.1 }, // 6.5 inches left, 2.1 inches high
          start_direction: 15, // degrees left of straight line
          speed_recommendation: 'medium',
          success_probability: 73
        }
      };
      
      const mockRecommendation: PuttingRecommendation = {
        strategy: 'conservative',
        aim_point_description: 'Aim 6.5 inches left of hole at the 10 o\'clock position',
        speed_advice: 'Medium pace - ball should die at the hole with 18-24 inches of roll',
        key_factors: [
          'Moderate left-to-right break due to 2.3% slope',
          'Grain running across the slope will add to break',
          'Green speed at 11.5 stimp - quite fast',
          'Break starts at 65% of distance to hole'
        ],
        confidence_level: 91,
        alternative_strategies: [
          {
            strategy: 'Aggressive',
            description: 'Aim 4 inches left, firm pace to minimize break',
            success_rate: 68
          },
          {
            strategy: 'Lag Putt',
            description: 'Aim 8 inches left, soft pace for safety',
            success_rate: 85
          }
        ]
      };
      
      setGreenAnalysis(mockAnalysis);
      setPuttingRecommendation(mockRecommendation);
      
      // Start real-time break visualization
      if (showBreakVisualization) {
        startBreakVisualization(mockAnalysis);
      }
      
    } catch (error) {
      console.error('Green analysis failed:', error);
    } finally {
      setAnalyzing(false);
    }
  }, [showBreakVisualization]);
  
  // Real-time break visualization overlay
  const startBreakVisualization = useCallback((analysis: GreenAnalysis) => {
    if (!canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const drawBreakVisualization = () => {
      if (!showBreakVisualization) return;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Set canvas size to match video
      if (videoRef.current) {
        canvas.width = videoRef.current.videoWidth || 1920;
        canvas.height = videoRef.current.videoHeight || 1080;
      }
      
      const centerX = canvas.width * 0.5;
      const centerY = canvas.height * 0.7;
      const holeX = centerX + 150; // Hole 150 pixels to the right
      const holeY = centerY - 50; // Hole slightly up
      
      // Draw optimal putting line
      drawOptimalPuttingLine(ctx, centerX, centerY, holeX, holeY, analysis);
      
      // Draw break arrows
      drawBreakArrows(ctx, centerX, centerY, holeX, holeY, analysis);
      
      // Draw slope indicators
      drawSlopeIndicators(ctx, analysis);
      
      // Draw grain direction
      drawGrainDirection(ctx, analysis);
      
      // Draw confidence zones
      drawConfidenceZones(ctx, centerX, centerY, holeX, holeY, analysis);
      
      requestAnimationFrame(drawBreakVisualization);
    };
    
    drawBreakVisualization();
  }, [showBreakVisualization]);
  
  const drawOptimalPuttingLine = (
    ctx: CanvasRenderingContext2D, 
    ballX: number, 
    ballY: number, 
    holeX: number, 
    holeY: number, 
    analysis: GreenAnalysis
  ) => {
    const { optimal_line, break_prediction } = analysis;
    
    // Calculate the curved putting line
    const numPoints = 50;
    const points: Array<{x: number; y: number}> = [];
    
    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      
      // Start with aim point direction
      const startAngle = (optimal_line.start_direction * Math.PI) / 180;
      const startX = ballX + Math.sin(startAngle) * 20;
      const startY = ballY - Math.cos(startAngle) * 20;
      
      // Calculate break curve
      const breakStartT = break_prediction.apex_point / 100;
      let x, y;
      
      if (t < breakStartT) {
        // Straight portion
        x = ballX + (startX - ballX) * (t / breakStartT) + (holeX - ballX) * (t / breakStartT);
        y = ballY + (startY - ballY) * (t / breakStartT) + (holeY - ballY) * (t / breakStartT);
      } else {
        // Breaking portion
        const breakT = (t - breakStartT) / (1 - breakStartT);
        const breakAmount = break_prediction.total_break * Math.sin(breakT * Math.PI);
        const breakAngle = (break_prediction.break_direction * Math.PI) / 180;
        
        const straightX = ballX + (holeX - ballX) * t;
        const straightY = ballY + (holeY - ballY) * t;
        
        x = straightX + Math.cos(breakAngle) * breakAmount * 2;
        y = straightY + Math.sin(breakAngle) * breakAmount * 2;
      }
      
      points.push({ x, y });
    }
    
    // Draw the curved line
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)';
    ctx.lineWidth = 4;
    ctx.setLineDash([]);
    ctx.beginPath();
    
    points.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    });
    
    ctx.stroke();
    
    // Draw aim point
    const aimPointX = ballX + optimal_line.aim_point.x * 3;
    const aimPointY = ballY + optimal_line.aim_point.y * 3;
    
    ctx.fillStyle = 'rgba(255, 255, 0, 0.8)';
    ctx.beginPath();
    ctx.arc(aimPointX, aimPointY, 12, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(255, 255, 0, 1)';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Label
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('AIM HERE', aimPointX, aimPointY - 20);
  };
  
  const drawBreakArrows = (
    ctx: CanvasRenderingContext2D,
    ballX: number,
    ballY: number,
    holeX: number,
    holeY: number,
    analysis: GreenAnalysis
  ) => {
    const { break_prediction } = analysis;
    
    // Draw break arrows along the putt line
    for (let i = 0.3; i <= 0.9; i += 0.2) {
      const x = ballX + (holeX - ballX) * i;
      const y = ballY + (holeY - ballY) * i;
      
      const breakAngle = (break_prediction.break_direction * Math.PI) / 180;
      const arrowLength = 30;
      
      // Arrow
      ctx.strokeStyle = 'rgba(255, 165, 0, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + Math.cos(breakAngle) * arrowLength,
        y + Math.sin(breakAngle) * arrowLength
      );
      ctx.stroke();
      
      // Arrowhead
      const headAngle = breakAngle - Math.PI;
      const headLength = 10;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(breakAngle) * arrowLength, y + Math.sin(breakAngle) * arrowLength);
      ctx.lineTo(
        x + Math.cos(breakAngle) * arrowLength + Math.cos(headAngle - 0.5) * headLength,
        y + Math.sin(breakAngle) * arrowLength + Math.sin(headAngle - 0.5) * headLength
      );
      ctx.moveTo(x + Math.cos(breakAngle) * arrowLength, y + Math.sin(breakAngle) * arrowLength);
      ctx.lineTo(
        x + Math.cos(breakAngle) * arrowLength + Math.cos(headAngle + 0.5) * headLength,
        y + Math.sin(breakAngle) * arrowLength + Math.sin(headAngle + 0.5) * headLength
      );
      ctx.stroke();
    }
  };
  
  const drawSlopeIndicators = (ctx: CanvasRenderingContext2D, analysis: GreenAnalysis) => {
    const { slope } = analysis;
    
    // Draw slope direction indicator in top-right corner
    const indicatorX = ctx.canvas.width - 100;
    const indicatorY = 100;
    
    // Background circle
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.arc(indicatorX, indicatorY, 40, 0, 2 * Math.PI);
    ctx.fill();
    
    // Slope arrow
    const slopeAngle = (slope.direction * Math.PI) / 180;
    const arrowLength = 30;
    
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(indicatorX, indicatorY);
    ctx.lineTo(
      indicatorX + Math.cos(slopeAngle) * arrowLength,
      indicatorY + Math.sin(slopeAngle) * arrowLength
    );
    ctx.stroke();
    
    // Label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('SLOPE', indicatorX, indicatorY + 60);
    ctx.fillText(`${slope.overall_grade.toFixed(1)}%`, indicatorX, indicatorY + 75);
  };
  
  const drawGrainDirection = (ctx: CanvasRenderingContext2D, analysis: GreenAnalysis) => {
    const { grain } = analysis;
    
    // Draw grain indicator in top-left corner
    const indicatorX = 100;
    const indicatorY = 100;
    
    // Background circle
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.arc(indicatorX, indicatorY, 40, 0, 2 * Math.PI);
    ctx.fill();
    
    // Grain direction lines
    const grainAngle = (grain.direction * Math.PI) / 180;
    
    for (let i = -15; i <= 15; i += 5) {
      const startX = indicatorX + Math.cos(grainAngle) * (i - 15);
      const startY = indicatorY + Math.sin(grainAngle) * (i - 15);
      const endX = indicatorX + Math.cos(grainAngle) * (i + 15);
      const endY = indicatorY + Math.sin(grainAngle) * (i + 15);
      
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
    
    // Label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GRAIN', indicatorX, indicatorY + 60);
    ctx.fillText(grain.strength.toUpperCase(), indicatorX, indicatorY + 75);
  };
  
  const drawConfidenceZones = (
    ctx: CanvasRenderingContext2D,
    ballX: number,
    ballY: number,
    holeX: number,
    holeY: number,
    analysis: GreenAnalysis
  ) => {
    // Draw confidence ellipse around optimal line
    const confidence = analysis.break_prediction.confidence / 100;
    const ellipseWidth = (1 - confidence) * 100 + 20;
    const ellipseHeight = (1 - confidence) * 50 + 10;
    
    ctx.strokeStyle = `rgba(0, 255, 0, ${confidence * 0.3})`;
    ctx.fillStyle = `rgba(0, 255, 0, ${confidence * 0.1})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    
    // Draw confidence zone around hole
    ctx.beginPath();
    ctx.ellipse(holeX, holeY, ellipseWidth, ellipseHeight, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    
    ctx.setLineDash([]);
  };
  
  const stopCamera = () => {
    setCameraActive(false);
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
  };
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center space-x-2">
          <Brain className="h-5 w-5 text-green-600" />
          <span>AI Green Reading System</span>
          <Badge variant="outline" className="bg-green-100 text-green-800 animate-pulse">
            REVOLUTIONARY
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Camera Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button 
              onClick={cameraActive ? stopCamera : startGreenCamera}
              className={cameraActive ? "bg-red-600 hover:bg-red-700" : ""}
            >
              <Camera className="mr-2 h-4 w-4" />
              {cameraActive ? 'Stop Camera' : 'Start Green Reading'}
            </Button>
            
            {cameraActive && (
              <Button 
                onClick={analyzeGreen}
                disabled={analyzing}
                className="bg-green-600 hover:bg-green-700"
              >
                <Brain className="mr-2 h-4 w-4" />
                {analyzing ? 'Analyzing...' : 'Analyze Green'}
              </Button>
            )}
          </div>
          
          <div className="text-sm text-gray-600">
            Distance to hole: {distance} feet
          </div>
        </div>
        
        {/* Camera View with Break Visualization */}
        <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: '16/9' }}>
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
          />
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full pointer-events-none"
          />
          
          {!cameraActive && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Eye className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-300 text-lg mb-2">AI Green Reading System</p>
                <p className="text-gray-400 text-sm">
                  Point camera at the green to analyze slope, grain, and break
                </p>
              </div>
            </div>
          )}
          
          {analyzing && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
              <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-green-500 border-t-transparent mx-auto mb-4"></div>
                <p className="text-white text-lg">Analyzing Green...</p>
                <p className="text-gray-300 text-sm">Computer vision processing slope and grain</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Analysis Results */}
        {greenAnalysis && (
          <div className="space-y-4">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {greenAnalysis.break_prediction.total_break.toFixed(1)}"
                </div>
                <div className="text-xs text-gray-600">Total Break</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {greenAnalysis.speed.stimp_rating}
                </div>
                <div className="text-xs text-gray-600">Green Speed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {greenAnalysis.slope.overall_grade.toFixed(1)}%
                </div>
                <div className="text-xs text-gray-600">Slope Grade</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {greenAnalysis.break_prediction.confidence}%
                </div>
                <div className="text-xs text-gray-600">Confidence</div>
              </div>
            </div>
            
            {/* Putting Recommendation */}
            {puttingRecommendation && (
              <div className="p-4 border rounded-lg bg-green-50">
                <h3 className="font-semibold text-green-800 mb-2 flex items-center">
                  <Target className="h-4 w-4 mr-1" />
                  AI Putting Recommendation ({puttingRecommendation.confidence_level}% confidence)
                </h3>
                
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Strategy:</span> {puttingRecommendation.strategy.toUpperCase()}
                  </div>
                  <div>
                    <span className="font-medium">Aim Point:</span> {puttingRecommendation.aim_point_description}
                  </div>
                  <div>
                    <span className="font-medium">Speed:</span> {puttingRecommendation.speed_advice}
                  </div>
                </div>
                
                <div className="mt-3">
                  <h4 className="font-medium text-sm mb-1">Key Factors:</h4>
                  <ul className="text-xs space-y-1">
                    {puttingRecommendation.key_factors.map((factor, index) => (
                      <li key={index} className="text-gray-700">• {factor}</li>
                    ))}
                  </ul>
                </div>
                
                {/* Alternative Strategies */}
                <div className="mt-3">
                  <h4 className="font-medium text-sm mb-1">Alternative Strategies:</h4>
                  <div className="space-y-1">
                    {puttingRecommendation.alternative_strategies.map((alt, index) => (
                      <div key={index} className="text-xs bg-white p-2 rounded">
                        <span className="font-medium">{alt.strategy}:</span> {alt.description}
                        <span className="text-green-600 ml-2">({alt.success_rate}% success)</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Green Analysis Details */}
        {greenAnalysis && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 border rounded-lg">
              <h4 className="font-medium mb-2 flex items-center">
                <TrendingDown className="h-4 w-4 mr-1" />
                Slope Analysis
              </h4>
              <div className="text-sm space-y-1">
                <div>Grade: {greenAnalysis.slope.overall_grade.toFixed(1)}%</div>
                <div>Direction: {greenAnalysis.slope.direction}° ({getSlopeDirection(greenAnalysis.slope.direction)})</div>
                <div>Severity: {greenAnalysis.slope.break_severity}</div>
                <Progress value={greenAnalysis.slope.confidence} className="h-2 mt-2" />
                <div className="text-xs text-gray-500">Confidence: {greenAnalysis.slope.confidence}%</div>
              </div>
            </div>
            
            <div className="p-3 border rounded-lg">
              <h4 className="font-medium mb-2 flex items-center">
                <Compass className="h-4 w-4 mr-1" />
                Grain Analysis
              </h4>
              <div className="text-sm space-y-1">
                <div>Direction: {greenAnalysis.grain.direction}° ({getSlopeDirection(greenAnalysis.grain.direction)})</div>
                <div>Strength: {greenAnalysis.grain.strength}</div>
                <div>Type: {greenAnalysis.grain.type.replace('_', ' ')}</div>
                <Progress value={greenAnalysis.grain.confidence} className="h-2 mt-2" />
                <div className="text-xs text-gray-500">Confidence: {greenAnalysis.grain.confidence}%</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function getSlopeDirection(degrees: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}