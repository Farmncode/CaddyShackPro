import React, { useRef, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RotateCcw, Play, Pause, SkipBack, SkipForward, Maximize } from 'lucide-react';

interface TrajectoryPoint3D {
  x: number;
  y: number; 
  z: number;
  time: number;
  velocity: number;
}

interface BallFlight3DProps {
  trajectory: TrajectoryPoint3D[];
  isPlaying: boolean;
  onPlayPause: () => void;
  showTrails: boolean;
  cameraAngle: 'side' | 'overhead' | 'behind' | '3d';
  onCameraChange: (angle: string) => void;
}

export function BallFlight3D({ 
  trajectory, 
  isPlaying, 
  onPlayPause, 
  showTrails,
  cameraAngle,
  onCameraChange 
}: BallFlight3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const [currentFrame, setCurrentFrame] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  useEffect(() => {
    if (isPlaying && trajectory.length > 0) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, currentFrame, trajectory.length]);
  
  useEffect(() => {
    render3DScene();
  }, [currentFrame, trajectory, cameraAngle, showTrails]);
  
  const animate = () => {
    setCurrentFrame(prev => {
      const next = prev + playbackSpeed;
      if (next >= trajectory.length) {
        onPlayPause(); // Stop at end
        return trajectory.length - 1;
      }
      return next;
    });
    
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(animate);
    }
  };
  
  const render3DScene = () => {
    const canvas = canvasRef.current;
    if (!canvas || trajectory.length === 0) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.fillStyle = 'linear-gradient(to bottom, #87CEEB 0%, #98FB98 100%)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw ground
    drawGround(ctx, canvas.width, canvas.height);
    
    // Draw 3D trajectory based on camera angle
    draw3DTrajectory(ctx, canvas.width, canvas.height);
    
    // Draw ball at current position
    if (currentFrame < trajectory.length) {
      drawBall(ctx, canvas.width, canvas.height, trajectory[currentFrame]);
    }
    
    // Draw trajectory metrics
    drawTrajectoryMetrics(ctx, canvas.width, canvas.height);
  };
  
  const drawGround = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Ground plane
    ctx.fillStyle = '#228B22';
    ctx.fillRect(0, height * 0.8, width, height * 0.2);
    
    // Distance markers every 50 yards
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.font = '12px monospace';
    ctx.fillStyle = '#fff';
    
    for (let i = 0; i <= 300; i += 50) {
      const x = (i / 300) * width * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, height * 0.8);
      ctx.lineTo(x, height * 0.85);
      ctx.stroke();
      ctx.fillText(`${i}y`, x - 10, height * 0.9);
    }
  };
  
  const draw3DTrajectory = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (trajectory.length < 2) return;
    
    ctx.strokeStyle = showTrails ? 'rgba(255, 100, 100, 0.8)' : 'rgba(255, 100, 100, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    // Transform 3D coordinates to 2D screen coordinates based on camera angle
    const points = trajectory.slice(0, showTrails ? trajectory.length : currentFrame + 1)
      .map(point => transform3DTo2D(point, cameraAngle, width, height));
    
    if (points.length > 0) {
      ctx.moveTo(points[0].x, points[0].y);
      points.forEach(point => ctx.lineTo(point.x, point.y));
      ctx.stroke();
    }
    
    // Draw predicted trajectory in dashed line
    if (currentFrame < trajectory.length - 1) {
      ctx.strokeStyle = 'rgba(100, 100, 255, 0.5)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      
      const futurePoints = trajectory.slice(currentFrame + 1)
        .map(point => transform3DTo2D(point, cameraAngle, width, height));
      
      if (futurePoints.length > 0) {
        ctx.moveTo(points[points.length - 1].x, points[points.length - 1].y);
        futurePoints.forEach(point => ctx.lineTo(point.x, point.y));
        ctx.stroke();
      }
      
      ctx.setLineDash([]);
    }
  };
  
  const transform3DTo2D = (
    point: TrajectoryPoint3D, 
    camera: string, 
    width: number, 
    height: number
  ) => {
    const maxDistance = 300; // Max yards
    const maxHeight = 100; // Max height in yards
    
    switch (camera) {
      case 'side':
        return {
          x: (point.x / maxDistance) * width * 0.8,
          y: height * 0.8 - (point.z / maxHeight) * height * 0.6
        };
      
      case 'overhead':
        return {
          x: (point.x / maxDistance) * width * 0.8,
          y: height * 0.5 + (point.y / 50) * height * 0.3 // 50 yard lateral spread
        };
      
      case 'behind':
        // Perspective projection
        const perspective = 1 + point.x / maxDistance;
        return {
          x: width * 0.5 + (point.y / 50) * width * 0.3 / perspective,
          y: height * 0.8 - (point.z / maxHeight) * height * 0.6 / perspective
        };
      
      case '3d':
      default:
        // Isometric projection
        const isoX = point.x - point.y;
        const isoY = (point.x + point.y) * 0.5 - point.z;
        return {
          x: width * 0.5 + (isoX / maxDistance) * width * 0.3,
          y: height * 0.7 - (isoY / maxDistance) * height * 0.4
        };
    }
  };
  
  const drawBall = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    point: TrajectoryPoint3D
  ) => {
    const screenPos = transform3DTo2D(point, cameraAngle, width, height);
    
    // Ball shadow on ground
    const shadowPos = transform3DTo2D(
      { ...point, z: 0 }, 
      cameraAngle, 
      width, 
      height
    );
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(shadowPos.x, shadowPos.y, 4, 2, 0, 0, 2 * Math.PI);
    ctx.fill();
    
    // Ball with 3D shading
    const gradient = ctx.createRadialGradient(
      screenPos.x - 2, screenPos.y - 2, 0,
      screenPos.x, screenPos.y, 6
    );
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.7, '#f0f0f0');
    gradient.addColorStop(1, '#d0d0d0');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(screenPos.x, screenPos.y, 6, 0, 2 * Math.PI);
    ctx.fill();
    
    // Ball dimples effect
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * 2 * Math.PI;
      const dimpleX = screenPos.x + Math.cos(angle) * 3;
      const dimpleY = screenPos.y + Math.sin(angle) * 3;
      ctx.beginPath();
      ctx.arc(dimpleX, dimpleY, 0.5, 0, 2 * Math.PI);
      ctx.stroke();
    }
  };
  
  const drawTrajectoryMetrics = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (currentFrame >= trajectory.length) return;
    
    const point = trajectory[currentFrame];
    
    // Flight metrics overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(10, 10, 180, 120);
    
    ctx.font = '12px monospace';
    ctx.fillStyle = '#fff';
    
    const metrics = [
      `Time: ${point.time.toFixed(1)}s`,
      `Distance: ${point.x.toFixed(1)}y`,
      `Height: ${point.z.toFixed(1)}y`,
      `Lateral: ${Math.abs(point.y).toFixed(1)}y`,
      `Speed: ${point.velocity.toFixed(1)}mph`,
      `Frame: ${currentFrame + 1}/${trajectory.length}`
    ];
    
    metrics.forEach((metric, index) => {
      ctx.fillText(metric, 15, 30 + index * 15);
    });
  };
  
  const handleSeek = (direction: 'back' | 'forward') => {
    setCurrentFrame(prev => {
      if (direction === 'back') {
        return Math.max(0, prev - 10);
      } else {
        return Math.min(trajectory.length - 1, prev + 10);
      }
    });
  };
  
  const handleReset = () => {
    setCurrentFrame(0);
    onPlayPause(); // Stop playback
  };
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center justify-between">
          <span>🎯 3D Ball Flight Visualization</span>
          <Badge variant="outline" className="bg-blue-100 text-blue-800">
            Revolutionary
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 3D Canvas */}
        <div className="relative bg-gradient-to-b from-blue-300 to-green-300 rounded-lg overflow-hidden">
          <canvas
            ref={canvasRef}
            width={600}
            height={400}
            className="w-full h-auto"
            style={{ maxHeight: isFullscreen ? '80vh' : '400px' }}
          />
          
          {/* Camera Controls */}
          <div className="absolute top-2 right-2 flex space-x-1">
            {['side', 'overhead', 'behind', '3d'].map(angle => (
              <Button
                key={angle}
                size="sm"
                variant={cameraAngle === angle ? 'default' : 'outline'}
                onClick={() => onCameraChange(angle)}
                className="text-xs px-2 py-1"
              >
                {angle}
              </Button>
            ))}
          </div>
        </div>
        
        {/* Playback Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button size="sm" onClick={() => handleSeek('back')}>
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button size="sm" onClick={onPlayPause}>
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <Button size="sm" onClick={() => handleSeek('forward')}>
              <SkipForward className="h-4 w-4" />
            </Button>
            <Button size="sm" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-xs">Speed:</span>
            {[0.5, 1, 2, 4].map(speed => (
              <Button
                key={speed}
                size="sm"
                variant={playbackSpeed === speed ? 'default' : 'outline'}
                onClick={() => setPlaybackSpeed(speed)}
                className="text-xs px-2 py-1"
              >
                {speed}x
              </Button>
            ))}
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-100"
            style={{ width: `${trajectory.length > 0 ? (currentFrame / trajectory.length) * 100 : 0}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}