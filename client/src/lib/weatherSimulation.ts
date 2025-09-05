// Interactive Weather Simulation with Dynamic Course Conditions

export interface WeatherCondition {
  type: 'sunny' | 'cloudy' | 'rainy' | 'windy' | 'foggy' | 'stormy';
  intensity: 'light' | 'moderate' | 'heavy';
  temperature: number; // Fahrenheit
  humidity: number; // Percentage
  windSpeed: number; // mph
  windDirection: number; // degrees (0-360)
  pressure: number; // inHg
  visibility: number; // miles
}

export interface CourseCondition {
  fairwayFirmness: 'soft' | 'firm' | 'very_firm';
  greenSpeed: 'slow' | 'medium' | 'fast' | 'very_fast';
  roughHeight: 'light' | 'moderate' | 'thick';
  pinPositions: 'easy' | 'medium' | 'difficult';
  courseRating: number; // Adjusted for conditions
  moistureLevel: number; // 0-100
}

export interface PlayingCondition {
  weather: WeatherCondition;
  course: CourseCondition;
  ballFlight: {
    carryAdjustment: number; // Percentage change
    rollAdjustment: number;
    lateralDrift: number; // Wind effect
  };
  clubSelection: {
    temperatureAdjustment: number; // Distance change per degree
    windResistance: number;
    spinEffect: number;
  };
}

export class WeatherSimulator {
  private currentConditions: PlayingCondition;
  private historicalPatterns: WeatherCondition[] = [];
  private courseHistory: CourseCondition[] = [];

  constructor() {
    this.currentConditions = this.generateDefaultConditions();
  }

  // Generate realistic default playing conditions
  private generateDefaultConditions(): PlayingCondition {
    return {
      weather: {
        type: 'sunny',
        intensity: 'light',
        temperature: 72,
        humidity: 45,
        windSpeed: 8,
        windDirection: 225, // SW wind
        pressure: 30.12,
        visibility: 10
      },
      course: {
        fairwayFirmness: 'firm',
        greenSpeed: 'medium',
        roughHeight: 'moderate',
        pinPositions: 'medium',
        courseRating: 72.1,
        moistureLevel: 40
      },
      ballFlight: {
        carryAdjustment: 0,
        rollAdjustment: 0,
        lateralDrift: 0
      },
      clubSelection: {
        temperatureAdjustment: 0.2, // 2 yards per 10 degrees
        windResistance: 1.0,
        spinEffect: 1.0
      }
    };
  }

  // Simulate weather progression over time
  simulateWeatherProgression(timeMinutes: number): WeatherCondition[] {
    const progression: WeatherCondition[] = [];
    let currentWeather = { ...this.currentConditions.weather };
    
    const intervals = Math.ceil(timeMinutes / 15); // 15-minute intervals
    
    for (let i = 0; i < intervals; i++) {
      // Natural weather evolution
      currentWeather = this.evolveWeather(currentWeather, 15);
      progression.push({ ...currentWeather });
    }
    
    return progression;
  }

  // Evolve weather conditions naturally over time
  private evolveWeather(current: WeatherCondition, minutesElapsed: number): WeatherCondition {
    const evolved = { ...current };
    
    // Temperature changes
    const hourlyTempChange = this.getHourlyTemperatureChange();
    evolved.temperature += (hourlyTempChange * minutesElapsed) / 60;
    
    // Wind variations
    evolved.windSpeed += (Math.random() - 0.5) * 4; // ±2 mph variation
    evolved.windSpeed = Math.max(0, Math.min(50, evolved.windSpeed));
    evolved.windDirection += (Math.random() - 0.5) * 30; // ±15 degree shift
    evolved.windDirection = (evolved.windDirection + 360) % 360;
    
    // Weather type transitions
    evolved.type = this.determineWeatherTransition(current.type, minutesElapsed);
    
    // Adjust related conditions
    this.adjustRelatedConditions(evolved);
    
    return evolved;
  }

  private getHourlyTemperatureChange(): number {
    const hour = new Date().getHours();
    // Simulate natural temperature curve
    if (hour >= 6 && hour <= 14) return 2; // Morning warming
    if (hour >= 15 && hour <= 18) return -1; // Afternoon cooling
    return -0.5; // Evening/night cooling
  }

  private determineWeatherTransition(currentType: WeatherCondition['type'], minutes: number): WeatherCondition['type'] {
    // Simple Markov chain for weather transitions
    const transitions: Record<WeatherCondition['type'], WeatherCondition['type'][]> = {
      sunny: ['sunny', 'cloudy'],
      cloudy: ['sunny', 'cloudy', 'rainy'],
      rainy: ['cloudy', 'rainy', 'stormy'],
      windy: ['sunny', 'cloudy', 'windy'],
      foggy: ['cloudy', 'foggy'],
      stormy: ['rainy', 'cloudy']
    };
    
    // Higher chance of stability for shorter time periods
    const stabilityFactor = Math.min(minutes / 60, 1); // 0-1 over an hour
    if (Math.random() > stabilityFactor * 0.3) {
      return currentType; // Stay the same
    }
    
    const possibleTypes = transitions[currentType];
    return possibleTypes[Math.floor(Math.random() * possibleTypes.length)];
  }

  private adjustRelatedConditions(weather: WeatherCondition): void {
    // Adjust humidity based on weather type
    switch (weather.type) {
      case 'rainy':
        weather.humidity = Math.min(95, weather.humidity + 10);
        weather.visibility = Math.max(1, weather.visibility - 2);
        break;
      case 'sunny':
        weather.humidity = Math.max(25, weather.humidity - 5);
        weather.visibility = 10;
        break;
      case 'foggy':
        weather.humidity = Math.min(98, weather.humidity + 15);
        weather.visibility = Math.max(0.25, Math.random() * 2);
        break;
    }
    
    // Adjust pressure
    weather.pressure += (Math.random() - 0.5) * 0.1;
    weather.pressure = Math.max(29.5, Math.min(30.8, weather.pressure));
  }

  // Calculate how weather affects ball flight
  calculateBallFlightEffects(shotData: {
    distance: number;
    launchAngle: number;
    ballSpeed: number;
    windDirection: number;
  }): {
    adjustedDistance: number;
    lateralMovement: number;
    heightChange: number;
    rollChange: number;
  } {
    const weather = this.currentConditions.weather;
    const course = this.currentConditions.course;
    
    // Wind effects
    const windEffect = this.calculateWindEffect(shotData, weather);
    
    // Temperature effects (1 yard per 10 degrees from 75°F)
    const tempEffect = (weather.temperature - 75) / 10;
    
    // Altitude effects (simplified - assume sea level for now)
    const altitudeEffect = 0;
    
    // Course conditions effect on roll
    const rollMultiplier = this.getRollMultiplier(course.fairwayFirmness, weather.type);
    
    return {
      adjustedDistance: shotData.distance + windEffect.distanceChange + tempEffect + altitudeEffect,
      lateralMovement: windEffect.lateralDrift,
      heightChange: windEffect.heightChange,
      rollChange: shotData.distance * (rollMultiplier - 1)
    };
  }

  private calculateWindEffect(shotData: any, weather: WeatherCondition) {
    const windSpeedMph = weather.windSpeed;
    const windDirectionDeg = weather.windDirection;
    const shotDirectionDeg = shotData.windDirection || 0;
    
    // Calculate relative wind angle
    const relativeWindAngle = windDirectionDeg - shotDirectionDeg;
    const relativeWindRad = (relativeWindAngle * Math.PI) / 180;
    
    // Headwind/tailwind component
    const headwindComponent = windSpeedMph * Math.cos(relativeWindRad);
    // Crosswind component
    const crosswindComponent = windSpeedMph * Math.sin(relativeWindRad);
    
    // Distance effects (rule of thumb: 1 mph headwind = 2 yards lost)
    const distanceChange = headwindComponent * -2;
    
    // Lateral drift (simplified physics)
    const lateralDrift = crosswindComponent * 0.8;
    
    // Height change (headwind increases trajectory)
    const heightChange = Math.abs(headwindComponent) * 0.1;
    
    return {
      distanceChange,
      lateralDrift,
      heightChange
    };
  }

  private getRollMultiplier(firmness: CourseCondition['fairwayFirmness'], weatherType: WeatherCondition['type']): number {
    let baseMultiplier = 1.0;
    
    // Firmness effects
    switch (firmness) {
      case 'soft': baseMultiplier = 0.7; break;
      case 'firm': baseMultiplier = 1.0; break;
      case 'very_firm': baseMultiplier = 1.4; break;
    }
    
    // Weather effects on roll
    switch (weatherType) {
      case 'rainy': return baseMultiplier * 0.5;
      case 'sunny': return baseMultiplier * 1.1;
      default: return baseMultiplier;
    }
  }

  // Simulate different weather scenarios
  simulateWeatherScenario(scenario: 'perfect' | 'challenging' | 'extreme' | 'links' | 'tropical'): PlayingCondition {
    let conditions: PlayingCondition;
    
    switch (scenario) {
      case 'perfect':
        conditions = {
          weather: {
            type: 'sunny',
            intensity: 'light',
            temperature: 75,
            humidity: 40,
            windSpeed: 5,
            windDirection: 0,
            pressure: 30.2,
            visibility: 10
          },
          course: {
            fairwayFirmness: 'firm',
            greenSpeed: 'medium',
            roughHeight: 'light',
            pinPositions: 'easy',
            courseRating: 71.5,
            moistureLevel: 35
          },
          ballFlight: { carryAdjustment: 5, rollAdjustment: 10, lateralDrift: 0 },
          clubSelection: { temperatureAdjustment: 0.2, windResistance: 0.8, spinEffect: 1.0 }
        };
        break;
        
      case 'challenging':
        conditions = {
          weather: {
            type: 'windy',
            intensity: 'moderate',
            temperature: 68,
            humidity: 65,
            windSpeed: 18,
            windDirection: 270,
            pressure: 29.8,
            visibility: 8
          },
          course: {
            fairwayFirmness: 'very_firm',
            greenSpeed: 'fast',
            roughHeight: 'thick',
            pinPositions: 'difficult',
            courseRating: 73.8,
            moistureLevel: 25
          },
          ballFlight: { carryAdjustment: -5, rollAdjustment: 20, lateralDrift: 15 },
          clubSelection: { temperatureAdjustment: 0.2, windResistance: 1.4, spinEffect: 0.8 }
        };
        break;
        
      case 'extreme':
        conditions = {
          weather: {
            type: 'stormy',
            intensity: 'heavy',
            temperature: 62,
            humidity: 88,
            windSpeed: 35,
            windDirection: 315,
            pressure: 29.2,
            visibility: 3
          },
          course: {
            fairwayFirmness: 'soft',
            greenSpeed: 'slow',
            roughHeight: 'thick',
            pinPositions: 'difficult',
            courseRating: 75.5,
            moistureLevel: 80
          },
          ballFlight: { carryAdjustment: -15, rollAdjustment: -30, lateralDrift: 25 },
          clubSelection: { temperatureAdjustment: 0.2, windResistance: 2.0, spinEffect: 0.6 }
        };
        break;
        
      case 'links':
        conditions = {
          weather: {
            type: 'windy',
            intensity: 'moderate',
            temperature: 58,
            humidity: 70,
            windSpeed: 22,
            windDirection: 280,
            pressure: 30.1,
            visibility: 9
          },
          course: {
            fairwayFirmness: 'very_firm',
            greenSpeed: 'very_fast',
            roughHeight: 'light',
            pinPositions: 'medium',
            courseRating: 74.2,
            moistureLevel: 20
          },
          ballFlight: { carryAdjustment: -8, rollAdjustment: 35, lateralDrift: 20 },
          clubSelection: { temperatureAdjustment: 0.2, windResistance: 1.6, spinEffect: 0.7 }
        };
        break;
        
      case 'tropical':
        conditions = {
          weather: {
            type: 'rainy',
            intensity: 'moderate',
            temperature: 84,
            humidity: 92,
            windSpeed: 12,
            windDirection: 135,
            pressure: 29.9,
            visibility: 6
          },
          course: {
            fairwayFirmness: 'soft',
            greenSpeed: 'slow',
            roughHeight: 'thick',
            pinPositions: 'easy',
            courseRating: 72.8,
            moistureLevel: 85
          },
          ballFlight: { carryAdjustment: 8, rollAdjustment: -20, lateralDrift: 5 },
          clubSelection: { temperatureAdjustment: 0.2, windResistance: 1.1, spinEffect: 1.2 }
        };
        break;
        
      default:
        conditions = this.currentConditions;
    }
    
    this.currentConditions = conditions;
    return conditions;
  }

  // Get club recommendations based on conditions
  getClubRecommendations(targetDistance: number, shotType: 'tee' | 'approach' | 'chip' | 'putt'): {
    recommendedClub: string;
    adjustedDistance: number;
    reasoning: string;
    alternatives: string[];
  } {
    const conditions = this.currentConditions;
    
    // Base club selection (simplified)
    let baseClub = this.selectBaseClub(targetDistance, shotType);
    
    // Adjust for conditions
    const windAdjustment = this.getWindClubAdjustment(conditions.weather);
    const tempAdjustment = this.getTempClubAdjustment(conditions.weather.temperature);
    const courseAdjustment = this.getCourseClubAdjustment(conditions.course);
    
    const totalAdjustment = windAdjustment + tempAdjustment + courseAdjustment;
    const adjustedDistance = targetDistance + totalAdjustment;
    
    const recommendedClub = this.adjustClubSelection(baseClub, totalAdjustment);
    
    return {
      recommendedClub,
      adjustedDistance,
      reasoning: this.generateRecommendationReasoning(conditions, totalAdjustment),
      alternatives: this.getAlternativeClubs(recommendedClub)
    };
  }

  private selectBaseClub(distance: number, shotType: string): string {
    // Simplified club selection
    if (shotType === 'putt') return 'Putter';
    if (distance < 50) return 'Wedge';
    if (distance < 100) return '9-Iron';
    if (distance < 130) return '8-Iron';
    if (distance < 150) return '7-Iron';
    if (distance < 170) return '6-Iron';
    if (distance < 190) return '5-Iron';
    if (distance < 210) return '4-Iron';
    if (distance < 230) return '3-Wood';
    return 'Driver';
  }

  private getWindClubAdjustment(weather: WeatherCondition): number {
    const windSpeed = weather.windSpeed;
    if (windSpeed > 20) return -15; // Strong headwind, club down
    if (windSpeed > 12) return -8;
    if (windSpeed < 5) return 0;
    return -5;
  }

  private getTempClubAdjustment(temperature: number): number {
    return (temperature - 75) / 10; // 1 yard per 10 degrees
  }

  private getCourseClubAdjustment(course: CourseCondition): number {
    let adjustment = 0;
    if (course.fairwayFirmness === 'very_firm') adjustment += 8;
    if (course.fairwayFirmness === 'soft') adjustment -= 5;
    return adjustment;
  }

  private adjustClubSelection(baseClub: string, distanceAdjustment: number): string {
    // Simplified club adjustment logic
    if (Math.abs(distanceAdjustment) < 8) return baseClub;
    if (distanceAdjustment > 0) return this.clubUp(baseClub);
    return this.clubDown(baseClub);
  }

  private clubUp(club: string): string {
    const clubs = ['Wedge', '9-Iron', '8-Iron', '7-Iron', '6-Iron', '5-Iron', '4-Iron', '3-Wood', 'Driver'];
    const index = clubs.indexOf(club);
    return index < clubs.length - 1 ? clubs[index + 1] : club;
  }

  private clubDown(club: string): string {
    const clubs = ['Wedge', '9-Iron', '8-Iron', '7-Iron', '6-Iron', '5-Iron', '4-Iron', '3-Wood', 'Driver'];
    const index = clubs.indexOf(club);
    return index > 0 ? clubs[index - 1] : club;
  }

  private generateRecommendationReasoning(conditions: PlayingCondition, adjustment: number): string {
    const reasons = [];
    
    if (conditions.weather.windSpeed > 15) {
      reasons.push(`${conditions.weather.windSpeed}mph wind requiring club adjustment`);
    }
    
    if (Math.abs(conditions.weather.temperature - 75) > 10) {
      reasons.push(`${conditions.weather.temperature}°F temperature affecting ball flight`);
    }
    
    if (conditions.course.fairwayFirmness !== 'firm') {
      reasons.push(`${conditions.course.fairwayFirmness} fairways affecting roll`);
    }
    
    return reasons.join(', ') || 'Standard conditions';
  }

  private getAlternativeClubs(recommendedClub: string): string[] {
    return [this.clubUp(recommendedClub), this.clubDown(recommendedClub)].filter(club => club !== recommendedClub);
  }

  // Get current playing conditions
  getCurrentConditions(): PlayingCondition {
    return { ...this.currentConditions };
  }

  // Update conditions manually
  updateConditions(newConditions: Partial<PlayingCondition>): void {
    this.currentConditions = { ...this.currentConditions, ...newConditions };
  }
}

// Global weather simulator instance
export const weatherSimulator = new WeatherSimulator();