// Augmented Reality tracking utilities for golf club and ball trajectory visualization

import * as THREE from 'three';

export interface ARTrackingData {
  clubPosition: THREE.Vector3;
  clubRotation: THREE.Euler;
  ballPosition: THREE.Vector3;
  ballVelocity: THREE.Vector3;
  trajectoryPoints: THREE.Vector3[];
  timestamp: number;
}

export interface TrajectoryPrediction {
  points: THREE.Vector3[];
  landingPoint: THREE.Vector3;
  maxHeight: number;
  totalDistance: number;
  flightTime: number;
}

export class ARGolfTracker {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer | null = null;
  private arToolkit: any;
  private isTracking = false;
  private clubMarker: THREE.Object3D | null = null;
  private trajectoryLine: THREE.Line | null = null;
  private ballObject: THREE.Mesh | null = null;
  private lastClubPositions: THREE.Vector3[] = [];
  private maxPositionHistory = 30; // For swing velocity calculation
  private webGLSupported = false;

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    
    try {
      this.renderer = new THREE.WebGLRenderer({ 
        canvas,
        alpha: true,
        antialias: true 
      });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.xr.enabled = true;
      this.webGLSupported = true;
      console.log('WebGL renderer initialized successfully');
    } catch (error) {
      console.warn('WebGL not supported, AR features will be disabled:', error);
      this.webGLSupported = false;
      this.renderer = null;
    }
  }

  // Initialize AR tracking system
  async initializeAR(): Promise<boolean> {
    if (!this.webGLSupported || !this.renderer) {
      console.warn('AR initialization skipped: WebGL not supported');
      return false;
    }

    try {
      // Check for WebXR support
      if (navigator.xr) {
        const isSupported = await navigator.xr.isSessionSupported('immersive-ar');
        if (isSupported) {
          console.log('WebXR AR supported');
          return await this.setupWebXR();
        }
      }

      // Fallback to AR.js for broader browser support
      console.log('Falling back to AR.js');
      return await this.setupARjs();
    } catch (error) {
      console.error('Failed to initialize AR:', error);
      return false;
    }
  }

  // Setup WebXR for modern AR support
  private async setupWebXR(): Promise<boolean> {
    try {
      const session = await navigator.xr?.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
      });

      if (session && this.renderer) {
        await this.renderer.xr.setSession(session);
        this.isTracking = true;
        this.startARLoop();
        return true;
      }
      return false;
    } catch (error) {
      console.error('WebXR setup failed:', error);
      return false;
    }
  }

  // Setup AR.js for broader browser compatibility
  private async setupARjs(): Promise<boolean> {
    try {
      // Initialize AR.js context (would require AR.js library)
      // This is a simplified implementation
      this.isTracking = true;
      this.startARLoop();
      return true;
    } catch (error) {
      console.error('AR.js setup failed:', error);
      return false;
    }
  }

  // Create 3D golf club model
  createClubModel(): THREE.Group {
    const clubGroup = new THREE.Group();

    // Club shaft
    const shaftGeometry = new THREE.CylinderGeometry(0.005, 0.005, 1.2, 8);
    const shaftMaterial = new THREE.MeshLambertMaterial({ color: 0x444444 });
    const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
    shaft.position.y = 0.6;
    clubGroup.add(shaft);

    // Club head (simplified driver shape)
    const headGeometry = new THREE.BoxGeometry(0.1, 0.06, 0.04);
    const headMaterial = new THREE.MeshLambertMaterial({ color: 0x888888 });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 0;
    head.position.z = 0.02;
    clubGroup.add(head);

    // Club grip
    const gripGeometry = new THREE.CylinderGeometry(0.015, 0.015, 0.25, 8);
    const gripMaterial = new THREE.MeshLambertMaterial({ color: 0x222222 });
    const grip = new THREE.Mesh(gripGeometry, gripMaterial);
    grip.position.y = 1.075;
    clubGroup.add(grip);

    return clubGroup;
  }

  // Create golf ball model
  createBallModel(): THREE.Mesh {
    const ballGeometry = new THREE.SphereGeometry(0.021, 16, 16); // Standard golf ball radius
    const ballMaterial = new THREE.MeshLambertMaterial({ 
      color: 0xffffff,
      transparent: true,
      opacity: 0.9
    });
    
    const ball = new THREE.Mesh(ballGeometry, ballMaterial);
    
    // Add dimple texture effect (simplified)
    const dimpleTexture = this.createDimpleTexture();
    ballMaterial.map = dimpleTexture;
    
    return ball;
  }

  // Create realistic golf ball dimple texture
  private createDimpleTexture(): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    
    // Base white color
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);
    
    // Add dimples
    ctx.fillStyle = '#f0f0f0';
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      const radius = Math.random() * 2 + 1;
      
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 4);
    
    return texture;
  }

  // Calculate ball trajectory based on physics
  calculateTrajectory(
    initialPosition: THREE.Vector3,
    initialVelocity: THREE.Vector3,
    options: {
      gravity?: number;
      airResistance?: number;
      wind?: THREE.Vector3;
      timeStep?: number;
      maxTime?: number;
    } = {}
  ): TrajectoryPrediction {
    const {
      gravity = 9.81,
      airResistance = 0.001,
      wind = new THREE.Vector3(0, 0, 0),
      timeStep = 0.01,
      maxTime = 10
    } = options;

    const points: THREE.Vector3[] = [];
    const position = initialPosition.clone();
    const velocity = initialVelocity.clone();
    
    let time = 0;
    let maxHeight = initialPosition.y;
    
    while (time < maxTime && position.y >= 0) {
      // Record current position
      points.push(position.clone());
      
      // Track maximum height
      if (position.y > maxHeight) {
        maxHeight = position.y;
      }
      
      // Calculate forces
      const speed = velocity.length();
      const dragForce = velocity.clone().normalize().multiplyScalar(-airResistance * speed * speed);
      const gravityForce = new THREE.Vector3(0, -gravity, 0);
      const windForce = wind.clone().multiplyScalar(0.1);
      
      // Apply forces
      const acceleration = dragForce.add(gravityForce).add(windForce);
      velocity.add(acceleration.multiplyScalar(timeStep));
      position.add(velocity.clone().multiplyScalar(timeStep));
      
      time += timeStep;
    }
    
    const landingPoint = points[points.length - 1] || initialPosition;
    const totalDistance = initialPosition.distanceTo(landingPoint);
    
    return {
      points,
      landingPoint,
      maxHeight,
      totalDistance,
      flightTime: time
    };
  }

  // Create trajectory visualization line
  createTrajectoryLine(points: THREE.Vector3[]): THREE.Line {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    
    // Create gradient material for trajectory
    const material = new THREE.LineBasicMaterial({
      color: 0xff4444,
      transparent: true,
      opacity: 0.8,
      linewidth: 3
    });
    
    return new THREE.Line(geometry, material);
  }

  // Update club tracking from camera/sensor data
  updateClubTracking(trackingData: Partial<ARTrackingData>): void {
    if (!this.isTracking) return;

    if (trackingData.clubPosition) {
      // Add to position history for velocity calculation
      this.lastClubPositions.push(trackingData.clubPosition.clone());
      if (this.lastClubPositions.length > this.maxPositionHistory) {
        this.lastClubPositions.shift();
      }

      // Update club marker position
      if (this.clubMarker) {
        this.clubMarker.position.copy(trackingData.clubPosition);
        if (trackingData.clubRotation) {
          this.clubMarker.rotation.copy(trackingData.clubRotation);
        }
      }
    }
  }

  // Detect swing and predict ball trajectory
  detectSwingAndPredict(): TrajectoryPrediction | null {
    if (this.lastClubPositions.length < 10) return null;

    // Calculate club velocity from position history
    const recentPositions = this.lastClubPositions.slice(-10);
    const velocities: THREE.Vector3[] = [];
    
    for (let i = 1; i < recentPositions.length; i++) {
      const velocity = recentPositions[i].clone().sub(recentPositions[i - 1]);
      velocities.push(velocity);
    }

    // Find peak velocity (impact moment)
    let maxVelocity = 0;
    let peakVelocityVector = new THREE.Vector3();
    
    velocities.forEach(vel => {
      const speed = vel.length();
      if (speed > maxVelocity) {
        maxVelocity = speed;
        peakVelocityVector = vel.clone();
      }
    });

    // If sufficient swing speed detected
    if (maxVelocity > 0.1) {
      const clubPosition = this.lastClubPositions[this.lastClubPositions.length - 1];
      const ballInitialVelocity = peakVelocityVector.multiplyScalar(50); // Scale factor for realistic ball speed
      
      return this.calculateTrajectory(clubPosition, ballInitialVelocity);
    }

    return null;
  }

  // Update AR visualization
  updateVisualization(prediction: TrajectoryPrediction): void {
    // Remove previous trajectory
    if (this.trajectoryLine) {
      this.scene.remove(this.trajectoryLine);
    }

    // Create new trajectory line
    this.trajectoryLine = this.createTrajectoryLine(prediction.points);
    this.scene.add(this.trajectoryLine);

    // Update ball position along trajectory
    if (this.ballObject && prediction.points.length > 0) {
      this.ballObject.position.copy(prediction.points[0]);
      this.scene.add(this.ballObject);
    }

    // Add landing target indicator
    this.addLandingTarget(prediction.landingPoint);
  }

  // Add landing target visualization
  private addLandingTarget(landingPoint: THREE.Vector3): void {
    // Remove existing landing target
    const existingTarget = this.scene.getObjectByName('landingTarget');
    if (existingTarget) {
      this.scene.remove(existingTarget);
    }

    // Create landing target ring
    const ringGeometry = new THREE.RingGeometry(0.1, 0.15, 16);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    });
    
    const landingTarget = new THREE.Mesh(ringGeometry, ringMaterial);
    landingTarget.position.copy(landingPoint);
    landingTarget.rotation.x = -Math.PI / 2; // Lay flat on ground
    landingTarget.name = 'landingTarget';
    
    this.scene.add(landingTarget);
  }

  // Start AR rendering loop
  private startARLoop(): void {
    const animate = () => {
      if (this.isTracking) {
        requestAnimationFrame(animate);
        
        // Auto-detect swing and update visualization
        const prediction = this.detectSwingAndPredict();
        if (prediction) {
          this.updateVisualization(prediction);
        }
        
        if (this.renderer) {
          this.renderer.render(this.scene, this.camera);
        }
      }
    };
    animate();
  }

  // Add lighting to the scene
  setupLighting(): void {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    this.scene.add(ambientLight);

    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    this.scene.add(directionalLight);
  }

  // Initialize the complete AR golf system
  async setupComplete(): Promise<boolean> {
    const arInitialized = await this.initializeAR();
    if (!arInitialized) return false;

    // Setup lighting
    this.setupLighting();

    // Create and add club model
    this.clubMarker = this.createClubModel();
    this.scene.add(this.clubMarker);

    // Create ball model
    this.ballObject = this.createBallModel();

    console.log('AR Golf Tracking system initialized successfully');
    return true;
  }

  // Stop AR tracking
  stopTracking(): void {
    this.isTracking = false;
    this.lastClubPositions = [];
    
    // Clean up scene
    if (this.trajectoryLine) {
      this.scene.remove(this.trajectoryLine);
    }
    if (this.ballObject) {
      this.scene.remove(this.ballObject);
    }
  }

  // Get current tracking status
  get trackingActive(): boolean {
    return this.isTracking;
  }
}

// Export singleton for global use
export const arGolfTracker = new ARGolfTracker(document.createElement('canvas'));