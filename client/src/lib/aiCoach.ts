// AI Golf Coach System - Personalized coaching with real-time skill analysis

export interface SwingData {
  clubSpeed: number;
  ballSpeed: number;
  launchAngle: number;
  distance: number;
  accuracy: number;
  tempo: number;
  clubPath: number;
  faceAngle: number;
  attackAngle: number;
  spinRate: number;
}

export interface PlayerProfile {
  handicap: number;
  averageDistance: Record<string, number>; // club -> distance
  strengthAreas: string[];
  improvementAreas: string[];
  playingStyle: 'aggressive' | 'conservative' | 'strategic';
  goals: string[];
}

export interface CoachingRecommendation {
  priority: 'high' | 'medium' | 'low';
  category: 'swing_mechanics' | 'strategy' | 'mental_game' | 'equipment' | 'practice';
  title: string;
  description: string;
  actionItems: string[];
  expectedImprovement: string;
  timeframe: string;
  videoTips?: string[];
}

export interface SessionAnalysis {
  sessionId: string;
  date: Date;
  totalShots: number;
  averageAccuracy: number;
  consistencyScore: number;
  improvementTrend: 'improving' | 'stable' | 'declining';
  keyInsights: string[];
  recommendations: CoachingRecommendation[];
}

export class AIGolfCoach {
  private playerProfile: PlayerProfile | null = null;
  private swingHistory: SwingData[] = [];
  private sessionData: SwingData[] = [];

  // Initialize player profile
  setPlayerProfile(profile: PlayerProfile): void {
    this.playerProfile = profile;
  }

  // Add swing data to analysis
  addSwingData(swing: SwingData): void {
    this.swingHistory.push(swing);
    this.sessionData.push(swing);
    
    // Keep only last 100 swings in memory for performance
    if (this.swingHistory.length > 100) {
      this.swingHistory = this.swingHistory.slice(-100);
    }
  }

  // Generate real-time coaching suggestions
  async getRealtimeCoaching(currentSwing: SwingData): Promise<CoachingRecommendation[]> {
    if (!this.playerProfile) {
      return [];
    }

    const recentSwings = this.swingHistory.slice(-5);
    const analysis = this.analyzeSwingPatterns(recentSwings);
    
    try {
      const response = await fetch('/api/ai-coach/realtime-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentSwing,
          recentSwings,
          playerProfile: this.playerProfile,
          analysis
        }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to get coaching advice');
      
      const recommendations: CoachingRecommendation[] = await response.json();
      return recommendations;
    } catch (error) {
      console.error('Error getting realtime coaching:', error);
      return this.getFallbackRecommendations(currentSwing);
    }
  }

  // Analyze swing patterns for trends
  private analyzeSwingPatterns(swings: SwingData[]) {
    if (swings.length === 0) return null;

    const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const std = (arr: number[]) => {
      const mean = avg(arr);
      return Math.sqrt(avg(arr.map(x => Math.pow(x - mean, 2))));
    };

    return {
      averageClubSpeed: avg(swings.map(s => s.clubSpeed)),
      averageAccuracy: avg(swings.map(s => s.accuracy)),
      consistencyScore: 100 - (std(swings.map(s => s.accuracy)) * 2),
      tempoConsistency: 100 - (std(swings.map(s => s.tempo)) * 5),
      distanceVariation: std(swings.map(s => s.distance)),
      commonIssues: this.identifyCommonIssues(swings)
    };
  }

  // Identify common swing issues
  private identifyCommonIssues(swings: SwingData[]): string[] {
    const issues: string[] = [];
    
    // Check for consistency issues
    const accuracies = swings.map(s => s.accuracy);
    const avgAccuracy = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
    
    if (avgAccuracy < 75) issues.push('accuracy_inconsistent');
    
    // Check tempo issues
    const tempos = swings.map(s => s.tempo);
    const tempoVariation = Math.max(...tempos) - Math.min(...tempos);
    if (tempoVariation > 0.3) issues.push('tempo_inconsistent');
    
    // Check club path issues
    const clubPaths = swings.map(s => Math.abs(s.clubPath));
    const avgClubPath = clubPaths.reduce((a, b) => a + b, 0) / clubPaths.length;
    if (avgClubPath > 3) issues.push('club_path_off');
    
    // Check face angle issues
    const faceAngles = swings.map(s => Math.abs(s.faceAngle));
    const avgFaceAngle = faceAngles.reduce((a, b) => a + b, 0) / faceAngles.length;
    if (avgFaceAngle > 2) issues.push('face_angle_inconsistent');

    return issues;
  }

  // Generate session analysis with comprehensive insights
  async generateSessionAnalysis(): Promise<SessionAnalysis> {
    const sessionId = `session_${Date.now()}`;
    const totalShots = this.sessionData.length;
    
    if (totalShots === 0) {
      return {
        sessionId,
        date: new Date(),
        totalShots: 0,
        averageAccuracy: 0,
        consistencyScore: 0,
        improvementTrend: 'stable',
        keyInsights: ['No shots recorded in this session'],
        recommendations: []
      };
    }

    const analysis = this.analyzeSwingPatterns(this.sessionData);
    const averageAccuracy = analysis?.averageAccuracy || 0;
    const consistencyScore = analysis?.consistencyScore || 0;
    
    // Determine improvement trend
    const improvementTrend = this.calculateImprovementTrend();
    
    try {
      const response = await fetch('/api/ai-coach/session-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionData: this.sessionData,
          playerProfile: this.playerProfile,
          analysis,
          sessionStats: {
            totalShots,
            averageAccuracy,
            consistencyScore,
            improvementTrend
          }
        }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to generate session analysis');
      
      const aiAnalysis = await response.json();
      
      // Clear session data after analysis
      this.sessionData = [];
      
      return {
        sessionId,
        date: new Date(),
        totalShots,
        averageAccuracy,
        consistencyScore,
        improvementTrend,
        keyInsights: aiAnalysis.keyInsights,
        recommendations: aiAnalysis.recommendations
      };
    } catch (error) {
      console.error('Error generating session analysis:', error);
      return this.getFallbackSessionAnalysis(sessionId, totalShots, averageAccuracy, consistencyScore, improvementTrend);
    }
  }

  // Calculate improvement trend over recent sessions
  private calculateImprovementTrend(): 'improving' | 'stable' | 'declining' {
    if (this.swingHistory.length < 10) return 'stable';
    
    const recent = this.swingHistory.slice(-10);
    const older = this.swingHistory.slice(-20, -10);
    
    if (older.length === 0) return 'stable';
    
    const recentAvgAccuracy = recent.reduce((sum, swing) => sum + swing.accuracy, 0) / recent.length;
    const olderAvgAccuracy = older.reduce((sum, swing) => sum + swing.accuracy, 0) / older.length;
    
    const improvement = recentAvgAccuracy - olderAvgAccuracy;
    
    if (improvement > 2) return 'improving';
    if (improvement < -2) return 'declining';
    return 'stable';
  }

  // Fallback recommendations when AI service is unavailable
  private getFallbackRecommendations(swing: SwingData): CoachingRecommendation[] {
    const recommendations: CoachingRecommendation[] = [];
    
    if (swing.accuracy < 70) {
      recommendations.push({
        priority: 'high',
        category: 'swing_mechanics',
        title: 'Improve Shot Accuracy',
        description: 'Your recent shots show accuracy challenges. Focus on fundamentals.',
        actionItems: [
          'Ensure proper alignment at setup',
          'Maintain steady head position during swing',
          'Practice with alignment sticks on the range'
        ],
        expectedImprovement: '10-15% accuracy improvement',
        timeframe: '2-3 practice sessions'
      });
    }
    
    if (Math.abs(swing.clubPath) > 3) {
      recommendations.push({
        priority: 'medium',
        category: 'swing_mechanics',
        title: 'Club Path Correction',
        description: 'Your swing path is causing directional issues.',
        actionItems: [
          'Practice with headcover behind ball drill',
          'Focus on inside-out swing path',
          'Use impact tape to check contact patterns'
        ],
        expectedImprovement: 'Straighter ball flight',
        timeframe: '1-2 weeks'
      });
    }

    return recommendations;
  }

  // Fallback session analysis
  private getFallbackSessionAnalysis(
    sessionId: string,
    totalShots: number, 
    averageAccuracy: number,
    consistencyScore: number,
    improvementTrend: 'improving' | 'stable' | 'declining'
  ): SessionAnalysis {
    const keyInsights: string[] = [];
    const recommendations: CoachingRecommendation[] = [];
    
    if (totalShots < 20) {
      keyInsights.push('Short practice session - consider longer sessions for better improvement');
    }
    
    if (averageAccuracy < 70) {
      keyInsights.push('Focus needed on accuracy and consistency');
      recommendations.push({
        priority: 'high',
        category: 'practice',
        title: 'Accuracy Training',
        description: 'Dedicate time to accuracy-focused practice',
        actionItems: ['Use target practice drills', 'Start with shorter clubs', 'Focus on quality over quantity'],
        expectedImprovement: 'Better shot dispersion',
        timeframe: 'Next practice session'
      });
    }
    
    if (consistencyScore < 60) {
      keyInsights.push('Swing consistency needs improvement');
    }
    
    return {
      sessionId,
      date: new Date(),
      totalShots,
      averageAccuracy,
      consistencyScore,
      improvementTrend,
      keyInsights,
      recommendations
    };
  }

  // Get player progress tracking
  getProgressMetrics(): {
    handicapTrend: number[];
    accuracyTrend: number[];
    distanceTrend: number[];
    consistencyTrend: number[];
    sessionsPlayed: number;
  } {
    const recentSwings = this.swingHistory.slice(-50);
    const batchSize = 10;
    const batches = [];
    
    for (let i = 0; i < recentSwings.length; i += batchSize) {
      batches.push(recentSwings.slice(i, i + batchSize));
    }
    
    const accuracyTrend = batches.map(batch => 
      batch.reduce((sum, swing) => sum + swing.accuracy, 0) / batch.length
    );
    
    const distanceTrend = batches.map(batch => 
      batch.reduce((sum, swing) => sum + swing.distance, 0) / batch.length
    );
    
    const consistencyTrend = batches.map(batch => {
      const accuracies = batch.map(s => s.accuracy);
      const mean = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
      const variance = accuracies.reduce((sum, acc) => sum + Math.pow(acc - mean, 2), 0) / accuracies.length;
      return 100 - Math.sqrt(variance);
    });
    
    return {
      handicapTrend: [18, 17, 16, 15.5, 15], // Mock data - would be calculated from actual rounds
      accuracyTrend,
      distanceTrend,
      consistencyTrend,
      sessionsPlayed: Math.floor(this.swingHistory.length / 20)
    };
  }
}

// Global AI Coach instance
export const aiGolfCoach = new AIGolfCoach();