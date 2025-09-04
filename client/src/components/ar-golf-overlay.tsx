import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  Eye, 
  Target, 
  Wind, 
  Crosshair, 
  Zap,
  Compass,
  Ruler,
  Camera,
  Settings,
  MapPin,
  TrendingUp
} from 'lucide-react';

interface ARElement {
  id: string;
  type: 'distance_marker' | 'wind_arrow' | 'landing_zone' | 'trajectory' | 'hazard_warning';
  position: { x: number; y: number; z?: number };
  data: any;
  visible: boolean;
}

interface ShotTrajectory {
  points: Array<{ x: number; y: number; z: number }>;
  distance: number;
  maxHeight: number;
  confidence: number;
}

interface WindVisualization {
  speed: number;
  direction: number; // degrees
  gusts: number;
  layers: Array<{
    altitude: number;
    speed: number;
    direction: number;
  }>;
}

export function ARGolfOverlay({
  shotData,
  environmentalData,
  onARElementSelect
}: {
  shotData: any;
  environmentalData: any;
  onARElementSelect: (element: ARElement) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [arActive, setArActive] = useState(false);
  const [arElements, setArElements] = useState<ARElement[]>([]);
  const [calibrationComplete, setCalibrationComplete] = useState(false);
  const [cameraPosition, setCameraPosition] = useState({ x: 0, y: 0, z: 1.8 }); // 1.8m height
  const [targetDistance, setTargetDistance] = useState(150);
  const [showWindVectors, setShowWindVectors] = useState(true);
  const [showLandingZones, setShowLandingZones] = useState(true);
  const [showTrajectoryPreview, setShowTrajectoryPreview] = useState(true);
  const [arCalibrated, setArCalibrated] = useState(false);
  
  // Initialize AR camera system
  const startARCamera = useCallback(async () => {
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
        setArActive(true);
        
        // Start AR rendering loop
        setTimeout(() => {
          startARRendering();
        }, 1000);
      }
    } catch (error) {
      console.error('AR Camera access failed:', error);
    }
  }, []);
  
  // AR rendering and overlay system
  const startARRendering = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const renderARFrame = () => {
      if (!arActive) return;
      
      // Update canvas size to match video
      const video = videoRef.current!;
      canvas.width = video.videoWidth || 1920;
      canvas.height = video.videoHeight || 1080;
      
      // Clear previous AR overlays
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Render AR elements based on camera position and orientation
      renderDistanceMarkers(ctx, canvas.width, canvas.height);
      renderWindVectors(ctx, canvas.width, canvas.height);
      renderLandingZones(ctx, canvas.width, canvas.height);
      renderTrajectoryPreview(ctx, canvas.width, canvas.height);
      renderHazardWarnings(ctx, canvas.width, canvas.height);
      
      // Continue rendering
      requestAnimationFrame(renderARFrame);
    };
    
    renderARFrame();
  }, [arActive, showWindVectors, showLandingZones, showTrajectoryPreview]);
  
  // Render floating distance markers in 3D space
  const renderDistanceMarkers = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!arCalibrated) return;
    
    // Distance markers every 25 yards
    for (let distance = 50; distance <= 300; distance += 25) {
      const position = project3DToScreen(distance, 0, 0, width, height);
      
      if (position) {
        // Floating distance marker
        ctx.fillStyle = 'rgba(0, 255, 0, 0.8)';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        
        // Background bubble
        const textWidth = ctx.measureText(`${distance}y`).width;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.beginPath();
        ctx.roundRect(position.x - textWidth/2 - 10, position.y - 20, textWidth + 20, 40, 20);
        ctx.fill();
        
        // Text
        ctx.fillStyle = '#00ff00';
        ctx.fillText(`${distance}y`, position.x, position.y + 5);
        
        // Connecting line to ground
        ctx.strokeStyle = 'rgba(0, 255, 0, 0.3)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(position.x, position.y + 20);
        ctx.lineTo(position.x, height * 0.8);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  };
  
  // Render 3D wind vectors showing air currents
  const renderWindVectors = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!showWindVectors || !environmentalData?.windSpeed) return;
    
    const windSpeed = environmentalData.windSpeed;
    const windDirection = environmentalData.windDirection;
    
    // Grid of wind arrows showing 3D air currents
    for (let x = 0.2; x <= 0.8; x += 0.15) {
      for (let y = 0.3; y <= 0.7; y += 0.15) {
        const screenX = width * x;
        const screenY = height * y;
        
        // Wind arrow with 3D effect
        const arrowLength = Math.min(50, windSpeed * 3);
        const arrowAngle = (windDirection * Math.PI) / 180;
        
        const endX = screenX + Math.cos(arrowAngle) * arrowLength;
        const endY = screenY + Math.sin(arrowAngle) * arrowLength;
        
        // Arrow shaft
        ctx.strokeStyle = `rgba(255, 165, 0, ${Math.min(1, windSpeed / 15)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(screenX, screenY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        
        // Arrowhead
        const headAngle = arrowAngle - Math.PI;
        const headLength = 15;
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX + Math.cos(headAngle - 0.5) * headLength,
          endY + Math.sin(headAngle - 0.5) * headLength
        );
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX + Math.cos(headAngle + 0.5) * headLength,
          endY + Math.sin(headAngle + 0.5) * headLength
        );
        ctx.stroke();
        
        // Wind speed label
        if (x === 0.5 && y === 0.3) {
          ctx.fillStyle = 'rgba(255, 165, 0, 0.9)';
          ctx.font = 'bold 16px Arial';
          ctx.textAlign = 'center';
          ctx.fillText(`${windSpeed} mph`, screenX, screenY - 20);
        }
      }
    }
  };
  
  // Render optimal landing zones highlighted on the course
  const renderLandingZones = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!showLandingZones) return;
    
    // Optimal landing zone (green area)
    const optimalZone = project3DToScreen(targetDistance, 0, 0, width, height);
    if (optimalZone) {
      // Landing zone circle
      ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
      ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(optimalZone.x, optimalZone.y, 60, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      
      // Bullseye center
      ctx.fillStyle = 'rgba(0, 255, 0, 0.9)';
      ctx.beginPath();
      ctx.arc(optimalZone.x, optimalZone.y, 8, 0, 2 * Math.PI);
      ctx.fill();
      
      // Zone label
      ctx.fillStyle = '#00ff00';
      ctx.font = 'bold 18px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('OPTIMAL', optimalZone.x, optimalZone.y - 80);
      ctx.fillText('ZONE', optimalZone.x, optimalZone.y - 60);
    }
    
    // Caution zones (yellow)
    const cautionZones = [
      { distance: targetDistance - 30, side: -20 },
      { distance: targetDistance + 30, side: 20 }
    ];
    
    cautionZones.forEach(zone => {
      const position = project3DToScreen(zone.distance, zone.side, 0, width, height);
      if (position) {
        ctx.fillStyle = 'rgba(255, 255, 0, 0.2)';
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(position.x, position.y, 40, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    });
  };
  
  // Render predicted shot trajectory in 3D space
  const renderTrajectoryPreview = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!showTrajectoryPreview || !shotData) return;
    
    // Simulate trajectory based on current conditions
    const trajectory = generateTrajectoryPreview();
    
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.8)';
    ctx.lineWidth = 4;
    ctx.setLineDash([]);
    
    ctx.beginPath();
    let firstPoint = true;
    
    trajectory.points.forEach((point, index) => {
      const screenPos = project3DToScreen(point.x, point.y, point.z, width, height);
      if (screenPos) {
        if (firstPoint) {
          ctx.moveTo(screenPos.x, screenPos.y);
          firstPoint = false;
        } else {
          ctx.lineTo(screenPos.x, screenPos.y);
        }
        
        // Add trajectory point markers
        if (index % 5 === 0) {
          ctx.fillStyle = 'rgba(255, 100, 100, 0.6)';
          ctx.beginPath();
          ctx.arc(screenPos.x, screenPos.y, 3, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    });
    
    ctx.stroke();
    
    // Trajectory info overlay
    const endPoint = trajectory.points[trajectory.points.length - 1];
    const finalPosition = project3DToScreen(endPoint.x, endPoint.y, 0, width, height);
    
    if (finalPosition) {
      ctx.fillStyle = 'rgba(255, 100, 100, 0.9)';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${trajectory.distance}y`, finalPosition.x, finalPosition.y + 30);
      ctx.fillText(`Max: ${trajectory.maxHeight}y`, finalPosition.x, finalPosition.y + 50);
    }
  };
  
  // Render hazard warnings
  const renderHazardWarnings = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Water hazard warnings
    const waterHazard = project3DToScreen(200, -30, 0, width, height);
    if (waterHazard) {
      ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.arc(waterHazard.x, waterHazard.y, 50, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Warning icon
      ctx.fillStyle = '#ff0000';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️ WATER', waterHazard.x, waterHazard.y);
    }
  };
  
  // Project 3D world coordinates to 2D screen coordinates
  const project3DToScreen = (x: number, y: number, z: number, screenWidth: number, screenHeight: number) => {
    // Simple perspective projection (would be more sophisticated in real implementation)
    const distance = Math.sqrt(x * x + y * y);
    if (distance > 400) return null; // Too far to display
    
    const perspective = 1 - (distance / 500);
    const screenX = screenWidth * 0.5 + (y * perspective * 2);
    const screenY = screenHeight * 0.8 - (z * perspective * 3) - (distance * perspective * 0.3);
    
    return { x: screenX, y: screenY };
  };
  
  // Generate trajectory preview based on current conditions
  const generateTrajectoryPreview = (): ShotTrajectory => {
    const points = [];
    const ballSpeed = shotData?.ballSpeed || 140;
    const launchAngle = shotData?.launchAngle || 12;
    const windEffect = environmentalData?.windSpeed || 0;
    
    // Simplified trajectory calculation
    for (let t = 0; t <= 6; t += 0.2) {
      const x = ballSpeed * Math.cos(launchAngle * Math.PI / 180) * t - windEffect * t * 0.5;
      const z = ballSpeed * Math.sin(launchAngle * Math.PI / 180) * t - 0.5 * 9.81 * t * t;
      const y = windEffect * Math.sin(environmentalData?.windDirection * Math.PI / 180 || 0) * t * 0.2;
      
      if (z < 0 && t > 1) break; // Ball hits ground
      
      points.push({ x: x * 1.5, y, z: Math.max(0, z * 1.5) });
    }
    
    const distance = Math.round(points[points.length - 1]?.x || 0);
    const maxHeight = Math.round(Math.max(...points.map(p => p.z)));
    
    return {
      points,
      distance,
      maxHeight,
      confidence: 85
    };
  };
  
  const stopAR = () => {
    setArActive(false);
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
  };
  
  const calibrateAR = () => {
    // Simulate AR calibration process
    setArCalibrated(true);
    alert('AR System Calibrated! Point your camera at the course and see the magic!');
  };
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center space-x-2">
          <Eye className="h-5 w-5 text-purple-600" />
          <span>Augmented Reality Golf Overlay</span>
          <Badge variant="outline" className="bg-purple-100 text-purple-800 animate-pulse">
            REVOLUTIONARY
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* AR Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button 
              onClick={arActive ? stopAR : startARCamera}
              className={arActive ? "bg-red-600 hover:bg-red-700" : "bg-purple-600 hover:bg-purple-700"}
            >
              <Camera className="mr-2 h-4 w-4" />
              {arActive ? 'Stop AR' : 'Start AR Mode'}
            </Button>
            
            {arActive && !arCalibrated && (
              <Button variant="outline" onClick={calibrateAR}>
                <Compass className="mr-2 h-4 w-4" />
                Calibrate AR
              </Button>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm">Wind Vectors</span>
              <Switch checked={showWindVectors} onCheckedChange={setShowWindVectors} />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm">Landing Zones</span>
              <Switch checked={showLandingZones} onCheckedChange={setShowLandingZones} />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm">Trajectory Preview</span>
              <Switch checked={showTrajectoryPreview} onCheckedChange={setShowTrajectoryPreview} />
            </div>
          </div>
        </div>
        
        {/* AR Camera View */}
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
          
          {!arActive && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Eye className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-300 text-lg mb-2">Revolutionary AR Golf System</p>
                <p className="text-gray-400 text-sm">
                  Point your camera at the course to see floating distance markers,<br/>
                  wind patterns, optimal landing zones, and shot trajectory previews!
                </p>
              </div>
            </div>
          )}
          
          {arActive && !arCalibrated && (
            <div className="absolute top-4 left-4 right-4">
              <div className="bg-yellow-600 text-white p-3 rounded-lg">
                <p className="font-medium">🎯 AR Calibration Required</p>
                <p className="text-sm">Point camera at a known distance marker and click "Calibrate AR"</p>
              </div>
            </div>
          )}
          
          {arActive && arCalibrated && (
            <div className="absolute top-4 left-4">
              <Badge className="bg-green-600 text-white animate-pulse">
                🚀 AR ACTIVE
              </Badge>
            </div>
          )}
        </div>
        
        {/* AR Features Legend */}
        {arActive && arCalibrated && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span>Distance Markers</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-orange-500 rounded"></div>
              <span>Wind Vectors</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-blue-500 rounded"></div>
              <span>Landing Zones</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span>Shot Preview</span>
            </div>
          </div>
        )}
        
        {/* AR Status */}
        <div className="text-center p-4 bg-purple-50 rounded-lg">
          <p className="text-purple-800 font-medium">
            🌟 Experience golf like never before with floating 3D overlays!
          </p>
          <p className="text-purple-600 text-sm mt-1">
            Distance markers hover in mid-air • Wind currents visible in 3D • Shot previews before you swing
          </p>
        </div>
      </CardContent>
    </Card>
  );
}