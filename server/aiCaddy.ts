import type { WeatherCondition, GolfConditions } from './weatherService';
import type { GolfCourse, UserPreferences, GolfRound } from '@shared/schema';

export interface CourseRecommendation {
  course: GolfCourse;
  score: number;
  reasons: string[];
  weatherScore: number;
  bestTimeToPlay?: string;
  aiInsights: string;
  confidence: number;
}

export interface AIRecommendationRequest {
  userLocation: { latitude: number; longitude: number };
  courses: GolfCourse[];
  weather: WeatherCondition;
  golfConditions: GolfConditions;
  userPreferences?: UserPreferences;
  userHistory?: GolfRound[];
  targetDate?: string;
  targetTime?: string;
}

export class AICaddyService {
  // Main recommendation function
  async generateCourseRecommendations(request: AIRecommendationRequest): Promise<CourseRecommendation[]> {
    const recommendations: CourseRecommendation[] = [];

    for (const course of request.courses) {
      const recommendation = await this.evaluateCourse(course, request);
      recommendations.push(recommendation);
    }

    // Sort by overall score (highest first)
    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // Return top 10 recommendations
  }

  // Evaluate a single course
  private async evaluateCourse(
    course: GolfCourse, 
    request: AIRecommendationRequest
  ): Promise<CourseRecommendation> {
    const weatherScore = request.golfConditions.score;
    const distanceScore = this.calculateDistanceScore(course, request.userLocation);
    const preferenceScore = this.calculatePreferenceScore(course, request.userPreferences);
    const historyScore = this.calculateHistoryScore(course, request.userHistory);
    const priceScore = this.calculatePriceScore(course, request.userPreferences);
    const qualityScore = this.calculateQualityScore(course);

    // Weighted scoring algorithm
    const weights = {
      weather: 0.25,
      distance: 0.20,
      preference: 0.20,
      history: 0.15,
      price: 0.10,
      quality: 0.10
    };

    const overallScore = Math.round(
      (weatherScore * weights.weather) +
      (distanceScore * weights.distance) +
      (preferenceScore * weights.preference) +
      (historyScore * weights.history) +
      (priceScore * weights.price) +
      (qualityScore * weights.quality)
    );

    const reasons = this.generateReasons(
      course, 
      { weatherScore, distanceScore, preferenceScore, historyScore, priceScore, qualityScore },
      request
    );

    const aiInsights = this.generateAIInsights(course, request);
    const confidence = this.calculateConfidence(
      { weatherScore, distanceScore, preferenceScore, historyScore, priceScore, qualityScore },
      request
    );

    return {
      course,
      score: overallScore,
      reasons,
      weatherScore,
      bestTimeToPlay: request.golfConditions.bestTimeToPlay,
      aiInsights,
      confidence
    };
  }

  // Calculate distance score (closer = better)
  private calculateDistanceScore(course: GolfCourse, userLocation: { latitude: number; longitude: number }): number {
    if (!course.latitude || !course.longitude) return 50; // Default if no coordinates

    const distance = this.calculateDistance(
      userLocation.latitude, 
      userLocation.longitude,
      parseFloat(course.latitude.toString()),
      parseFloat(course.longitude.toString())
    );

    // Score based on distance (closer is better)
    if (distance <= 5) return 100;  // Within 5 miles
    if (distance <= 15) return 85;  // Within 15 miles
    if (distance <= 30) return 70;  // Within 30 miles
    if (distance <= 50) return 50;  // Within 50 miles
    return 25; // Further than 50 miles
  }

  // Calculate preference score based on user preferences
  private calculatePreferenceScore(course: GolfCourse, preferences?: UserPreferences): number {
    if (!preferences) return 70; // Default neutral score

    let score = 70;

    // Course type preference
    if (preferences.preferredCourseTypes && course.courseType) {
      const typeMatch = preferences.preferredCourseTypes.includes(course.courseType);
      score += typeMatch ? 20 : -10;
    }

    // Difficulty preference based on skill level
    if (preferences.skillLevel && course.difficulty) {
      const difficultyMatch = this.matchDifficultyToSkill(course.difficulty, preferences.skillLevel);
      score += difficultyMatch ? 15 : -5;
    }

    // Price preference
    if (course.price) {
      const priceValue = parseFloat(course.price.toString());
      const priceRange = this.getPriceRangeForSkill(preferences.skillLevel);
      if (priceValue >= priceRange.min && priceValue <= priceRange.max) {
        score += 10;
      }
    }

    return Math.min(Math.max(score, 0), 100);
  }

  // Calculate history score based on past golf rounds
  private calculateHistoryScore(course: GolfCourse, history?: GolfRound[]): number {
    if (!history || history.length === 0) return 70; // Default neutral score

    // Check if user has played this course before
    const previousRounds = history.filter(round => round.courseId === course.id);
    
    if (previousRounds.length === 0) {
      // New course - slight bonus for exploration
      return 75;
    }

    // Calculate average satisfaction from previous rounds
    const avgEnjoyment = previousRounds.reduce((sum, round) => sum + (round.enjoymentRating || 3), 0) / previousRounds.length;
    const avgCourseRating = previousRounds.reduce((sum, round) => sum + (round.courseRating || 3), 0) / previousRounds.length;
    const wouldPlayAgainCount = previousRounds.filter(round => round.wouldPlayAgain).length;

    // Convert ratings to score (1-5 stars -> 0-100 points)
    const enjoymentScore = (avgEnjoyment - 1) * 25;
    const courseScore = (avgCourseRating - 1) * 25;
    const repeatScore = (wouldPlayAgainCount / previousRounds.length) * 100;

    return Math.round((enjoymentScore + courseScore + repeatScore) / 3);
  }

  // Calculate price score (value for money)
  private calculatePriceScore(course: GolfCourse, preferences?: UserPreferences): number {
    if (!course.price) return 70; // Default if no price

    const priceValue = parseFloat(course.price.toString());
    
    // Price scoring based on value
    if (priceValue <= 50) return 100;  // Great value
    if (priceValue <= 80) return 85;   // Good value
    if (priceValue <= 120) return 70;  // Fair value
    if (priceValue <= 180) return 50;  // Expensive
    return 30; // Very expensive
  }

  // Calculate course quality score
  private calculateQualityScore(course: GolfCourse): number {
    let score = 70; // Base score

    // Rating bonus
    if (course.rating) {
      const rating = parseFloat(course.rating.toString());
      score += (rating - 3) * 15; // +/- 15 points per star difference from 3
    }

    // Amenities bonus
    if (course.amenities && course.amenities.length > 0) {
      score += Math.min(course.amenities.length * 3, 15); // Max 15 points for amenities
    }

    // Course type bonus
    if (course.courseType === 'private' || course.courseType === 'semi_private') {
      score += 10; // Premium course bonus
    }

    return Math.min(Math.max(score, 0), 100);
  }

  // Generate human-readable reasons for the recommendation
  private generateReasons(
    course: GolfCourse, 
    scores: any, 
    request: AIRecommendationRequest
  ): string[] {
    const reasons: string[] = [];

    // Weather-based reasons
    if (scores.weatherScore >= 85) {
      reasons.push(`Excellent weather conditions (${request.golfConditions.playability})`);
    } else if (scores.weatherScore >= 70) {
      reasons.push(`Good weather for golf (${request.golfConditions.playability})`);
    } else if (scores.weatherScore >= 50) {
      reasons.push(`Playable conditions with precautions`);
    }

    // Distance reasons
    const distance = this.calculateDistance(
      request.userLocation.latitude,
      request.userLocation.longitude,
      parseFloat(course.latitude?.toString() || '0'),
      parseFloat(course.longitude?.toString() || '0')
    );
    
    if (distance <= 15) {
      reasons.push(`Close to your location (${distance.toFixed(1)} miles)`);
    }

    // Quality reasons
    if (course.rating && parseFloat(course.rating.toString()) >= 4.0) {
      reasons.push(`Highly rated course (${course.rating} stars)`);
    }

    // Price reasons
    if (course.price && parseFloat(course.price.toString()) <= 80) {
      reasons.push(`Great value at $${course.price}`);
    }

    // Special features
    if (course.amenities?.includes('practice_range')) {
      reasons.push('Has practice facilities for warmup');
    }

    return reasons.slice(0, 4); // Limit to top 4 reasons
  }

  // Generate AI insights and recommendations
  private generateAIInsights(course: GolfCourse, request: AIRecommendationRequest): string {
    const insights: string[] = [];

    // Weather-specific advice
    if (request.weather.windSpeed > 15) {
      insights.push('Strong winds expected - consider club selection adjustments');
    }

    if (request.weather.temperature < 60) {
      insights.push('Cool weather - dress warmly and expect the ball to fly shorter');
    }

    if (request.weather.precipitation.probability > 30) {
      insights.push('Possible rain - bring waterproof gear and extra towels');
    }

    // Course-specific advice
    if (course.difficulty === 'championship') {
      insights.push('Championship course - bring your A-game and extra balls');
    }

    if (course.courseType === 'links') {
      insights.push('Links-style course - expect wind challenges and firm conditions');
    }

    // Best time recommendation
    if (request.golfConditions.bestTimeToPlay) {
      insights.push(`Optimal tee time: ${request.golfConditions.bestTimeToPlay}`);
    }

    return insights.join('. ') + '.';
  }

  // Calculate confidence score for the recommendation
  private calculateConfidence(scores: any, request: AIRecommendationRequest): number {
    let confidence = 70; // Base confidence

    // Weather data confidence
    if (request.weather) confidence += 15;
    
    // User data confidence
    if (request.userPreferences) confidence += 10;
    if (request.userHistory && request.userHistory.length > 0) confidence += 5;
    
    // Course data confidence
    if (scores.course?.rating) confidence += 5;
    if (scores.course?.amenities?.length > 0) confidence += 3;
    
    return Math.min(confidence, 100);
  }

  // Utility functions
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 3959; // Earth's radius in miles
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private matchDifficultyToSkill(difficulty: string, skillLevel: string): boolean {
    const skillMap: Record<string, string[]> = {
      'beginner': ['easy'],
      'intermediate': ['easy', 'medium'],
      'advanced': ['medium', 'hard'],
      'pro': ['hard', 'championship']
    };
    
    return skillMap[skillLevel]?.includes(difficulty) || false;
  }

  private getPriceRangeForSkill(skillLevel?: string): { min: number; max: number } {
    const ranges: Record<string, { min: number; max: number }> = {
      'beginner': { min: 20, max: 80 },
      'intermediate': { min: 40, max: 120 },
      'advanced': { min: 60, max: 180 },
      'pro': { min: 80, max: 300 }
    };
    
    return ranges[skillLevel || 'intermediate'];
  }
}

export const aiCaddyService = new AICaddyService();