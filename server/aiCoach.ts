// AI Golf Coach Backend Service
import OpenAI from "openai";
// Types for AI Coach system
interface SwingData {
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

interface PlayerProfile {
  handicap: number;
  averageDistance: Record<string, number>;
  strengthAreas: string[];
  improvementAreas: string[];
  playingStyle: 'aggressive' | 'conservative' | 'strategic';
  goals: string[];
}

interface CoachingRecommendation {
  priority: 'high' | 'medium' | 'low';
  category: 'swing_mechanics' | 'strategy' | 'mental_game' | 'equipment' | 'practice';
  title: string;
  description: string;
  actionItems: string[];
  expectedImprovement: string;
  timeframe: string;
  videoTips?: string[];
}

interface SessionAnalysis {
  sessionId: string;
  date: Date;
  totalShots: number;
  averageAccuracy: number;
  consistencyScore: number;
  improvementTrend: 'improving' | 'stable' | 'declining';
  keyInsights: string[];
  recommendations: CoachingRecommendation[];
}

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is required for AI coaching features');
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export class AICoachService {
  
  // Generate real-time coaching advice using OpenAI
  async generateRealtimeAdvice(params: {
    currentSwing: SwingData;
    recentSwings: SwingData[];
    playerProfile: PlayerProfile;
    analysis: any;
  }): Promise<CoachingRecommendation[]> {
    
    const { currentSwing, recentSwings, playerProfile, analysis } = params;
    
    const prompt = `You are a professional golf instructor analyzing a golfer's swing data. Provide specific, actionable coaching recommendations.

Player Profile:
- Handicap: ${playerProfile.handicap}
- Playing Style: ${playerProfile.playingStyle}
- Goals: ${playerProfile.goals.join(', ')}
- Current Improvement Areas: ${playerProfile.improvementAreas.join(', ')}

Current Swing Data:
- Club Speed: ${currentSwing.clubSpeed} mph
- Ball Speed: ${currentSwing.ballSpeed} mph
- Launch Angle: ${currentSwing.launchAngle}°
- Distance: ${currentSwing.distance} yards
- Accuracy: ${currentSwing.accuracy}%
- Club Path: ${currentSwing.clubPath}°
- Face Angle: ${currentSwing.faceAngle}°
- Attack Angle: ${currentSwing.attackAngle}°
- Spin Rate: ${currentSwing.spinRate} rpm
- Tempo: ${currentSwing.tempo}

Recent Performance:
- Average Accuracy: ${analysis?.averageAccuracy?.toFixed(1)}%
- Consistency Score: ${analysis?.consistencyScore?.toFixed(1)}%
- Common Issues: ${analysis?.commonIssues?.join(', ') || 'None identified'}

Provide 2-3 specific coaching recommendations in JSON format:
{
  "recommendations": [
    {
      "priority": "high|medium|low",
      "category": "swing_mechanics|strategy|mental_game|equipment|practice",
      "title": "Specific recommendation title",
      "description": "Detailed explanation of the issue and why it matters",
      "actionItems": ["Specific drill or exercise", "Another actionable item"],
      "expectedImprovement": "What improvement to expect",
      "timeframe": "How long to see results"
    }
  ]
}

Focus on the most impactful improvements for this player's skill level and goals.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4", // Using GPT-4 for highest quality coaching advice
        messages: [
          {
            role: "system",
            content: "You are a PGA-certified golf instructor with 20+ years of experience. Provide practical, specific advice that amateur golfers can actually implement. Focus on fundamentals and incremental improvement."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: 1000
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error('No response from OpenAI');

      const result = JSON.parse(content);
      return result.recommendations || [];
      
    } catch (error) {
      console.error('Error generating realtime advice:', error);
      throw error;
    }
  }

  // Generate comprehensive session analysis
  async generateSessionAnalysis(params: {
    sessionData: SwingData[];
    playerProfile: PlayerProfile;
    analysis: any;
    sessionStats: any;
  }): Promise<{ keyInsights: string[]; recommendations: CoachingRecommendation[] }> {
    
    const { sessionData, playerProfile, analysis, sessionStats } = params;
    
    const prompt = `Analyze this golf practice session and provide comprehensive insights and recommendations.

Player Profile:
- Handicap: ${playerProfile.handicap}
- Playing Style: ${playerProfile.playingStyle}
- Goals: ${playerProfile.goals.join(', ')}

Session Statistics:
- Total Shots: ${sessionStats.totalShots}
- Average Accuracy: ${sessionStats.averageAccuracy?.toFixed(1)}%
- Consistency Score: ${sessionStats.consistencyScore?.toFixed(1)}%
- Improvement Trend: ${sessionStats.improvementTrend}

Swing Analysis:
- Average Club Speed: ${analysis?.averageClubSpeed?.toFixed(1)} mph
- Distance Variation: ${analysis?.distanceVariation?.toFixed(1)} yards
- Tempo Consistency: ${analysis?.tempoConsistency?.toFixed(1)}%
- Common Issues: ${analysis?.commonIssues?.join(', ') || 'None'}

Session Performance Summary:
${sessionData.slice(0, 5).map((swing, i) => `
Shot ${i + 1}: ${swing.distance}y, ${swing.accuracy}% accuracy, ${swing.clubSpeed}mph club speed`).join('')}

Provide a comprehensive analysis in JSON format:
{
  "keyInsights": [
    "Key observation about performance",
    "Another important insight",
    "Trend or pattern noticed"
  ],
  "recommendations": [
    {
      "priority": "high|medium|low",
      "category": "swing_mechanics|strategy|mental_game|equipment|practice",
      "title": "Recommendation title",
      "description": "Detailed explanation",
      "actionItems": ["Specific action", "Another action"],
      "expectedImprovement": "Expected outcome",
      "timeframe": "Timeline for improvement"
    }
  ]
}

Focus on actionable insights and prioritized recommendations for the next practice session.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          {
            role: "system", 
            content: "You are an expert golf performance analyst. Provide detailed session analysis with specific insights about swing patterns, consistency, and areas for improvement."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.8,
        max_tokens: 1500
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error('No response from OpenAI');

      const result = JSON.parse(content);
      return {
        keyInsights: result.keyInsights || [],
        recommendations: result.recommendations || []
      };
      
    } catch (error) {
      console.error('Error generating session analysis:', error);
      throw error;
    }
  }

  // Generate personalized practice plan
  async generatePracticePlan(playerProfile: PlayerProfile, recentPerformance: any): Promise<{
    plan: {
      duration: string;
      focus: string;
      drills: Array<{
        name: string;
        description: string;
        duration: string;
        difficulty: 'beginner' | 'intermediate' | 'advanced';
        equipment: string[];
      }>;
    };
  }> {
    
    const prompt = `Create a personalized golf practice plan for this player.

Player Profile:
- Handicap: ${playerProfile.handicap}
- Improvement Areas: ${playerProfile.improvementAreas.join(', ')}
- Goals: ${playerProfile.goals.join(', ')}
- Playing Style: ${playerProfile.playingStyle}

Recent Performance Data:
- Average Accuracy: ${recentPerformance.averageAccuracy}%
- Consistency Issues: ${recentPerformance.commonIssues?.join(', ') || 'None'}
- Improvement Trend: ${recentPerformance.trend}

Create a structured practice plan in JSON format:
{
  "plan": {
    "duration": "Recommended session length",
    "focus": "Primary focus area for this practice",
    "drills": [
      {
        "name": "Drill name",
        "description": "What to do and why",
        "duration": "How long to spend",
        "difficulty": "beginner|intermediate|advanced",
        "equipment": ["List of needed equipment"]
      }
    ]
  }
}

Include 4-6 specific drills that target this player's improvement areas.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: "You are a golf instructor creating personalized practice plans. Focus on drills that can be done at a driving range or practice facility."
          },
          {
            role: "user", 
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: 1200
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error('No response from OpenAI');

      return JSON.parse(content);
      
    } catch (error) {
      console.error('Error generating practice plan:', error);
      throw error;
    }
  }
}

export const aiCoachService = new AICoachService();