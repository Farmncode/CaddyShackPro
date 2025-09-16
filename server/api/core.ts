import { EventEmitter } from 'events';
import { ExperimentEngine } from './experiments.js';
import { ProductSignalsAnalyzer } from './signals.js';
import { ImprovementGenerator } from './improvements.js';
import { AutonomousFeatureGenerator } from './autonomous-features.js';
import { FeatureFlagManager } from '../adm/flags';
import { adm } from '../adm/core';

export enum APIMode {
  SENSE = 'sense',
  HYPOTHESIZE = 'hypothesize', 
  DESIGN = 'design',
  IMPLEMENT = 'implement',
  EXPERIMENT = 'experiment',
  DECIDE = 'decide',
  DOCUMENT = 'document'
}

export enum OpportunityArea {
  ACTIVATION = 'activation',
  RETENTION = 'retention',
  PERFORMANCE = 'perf',
  UX = 'ux',
  MONETIZATION = 'monetization'
}

export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium', 
  HIGH = 'high'
}

export interface ProductOpportunity {
  id: string;
  area: OpportunityArea;
  hypothesis: string;
  expectedLift: number;
  confidence: number;
  riskLevel: RiskLevel;
  affectedUsers: number;
  implementation: 'copy' | 'layout' | 'feature' | 'performance' | 'config';
  priority: number;
  createdAt: Date;
}

export interface Improvement {
  id: string;
  opportunityId: string;
  title: string;
  description: string;
  type: 'ui' | 'copy' | 'feature' | 'performance' | 'config';
  flagName: string;
  implementation: {
    files: Array<{ path: string; patch: string }>;
    tests: string[];
    analytics: string[];
  };
  experiment?: {
    name: string;
    variants: Array<{ name: string; allocation: number }>;
    sampleSize: number;
    duration: number;
  };
  rollout: {
    strategy: 'immediate' | 'canary' | 'ab_test';
    startPercent: number;
    watchMinutes: number;
  };
  guardrails: {
    crashRate: string;
    latencyP95: string;
    memoryUsage: string;
  };
  status: 'planned' | 'implementing' | 'testing' | 'experimenting' | 'promoting' | 'completed' | 'rolled_back';
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductSignals {
  userMetrics: {
    activationD1: number;
    retentionD7: number;
    retentionD30: number;
    crashRate: number;
    averageSessionDuration: number;
    conversionRate: number;
  };
  performanceMetrics: {
    p95LatencyMs: number;
    errorRate: number;
    bounceRate: number;
    timeToFirstInteraction: number;
  };
  engagementMetrics: {
    dailyActiveUsers: number;
    weeklyActiveUsers: number;
    postsPerUser: number;
    likesPerPost: number;
    commentsPerPost: number;
  };
  businessMetrics: {
    subscriptionRate: number;
    churnRate: number;
    averageRevenue: number;
    supportTickets: number;
  };
  feedbackSignals: {
    appStoreRating: number;
    npsScore: number;
    supportSentiment: number;
  };
}

export class APICore extends EventEmitter {
  private mode: APIMode = APIMode.SENSE;
  private isRunning = false;
  private improvementCycle?: NodeJS.Timeout;
  
  private experimentsEngine: ExperimentEngine;
  private signalsAnalyzer: ProductSignalsAnalyzer;
  private improvementGenerator: ImprovementGenerator;
  private featureGenerator: AutonomousFeatureGenerator;
  private featureFlags: FeatureFlagManager;
  
  private activeOpportunities = new Map<string, ProductOpportunity>();
  private activeImprovements = new Map<string, Improvement>();
  private completedImprovements: Improvement[] = [];
  private cycleCount = 0;

  constructor() {
    super();
    this.experimentsEngine = new ExperimentEngine();
    this.signalsAnalyzer = new ProductSignalsAnalyzer();
    this.improvementGenerator = new ImprovementGenerator();
    this.featureGenerator = new AutonomousFeatureGenerator();
    this.featureFlags = new FeatureFlagManager();
    
    this.setupEventHandlers();
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    
    console.log('🚀 API: Starting AI Product Improver');
    this.isRunning = true;
    
    // Start improvement cycle - run every 5 minutes
    this.improvementCycle = setInterval(() => {
      this.performImprovementCycle();
    }, 5 * 60 * 1000);
    
    // Initial cycle
    setTimeout(() => this.performImprovementCycle(), 10000); // Start after 10 seconds
    
    this.emit('started');
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) return;
    
    console.log('🚀 API: Stopping AI Product Improver');
    this.isRunning = false;
    
    if (this.improvementCycle) {
      clearInterval(this.improvementCycle);
    }
    
    this.emit('stopped');
  }

  private async performImprovementCycle(): Promise<void> {
    try {
      console.log('🚀 API: Starting improvement cycle');
      
      // SENSE: Collect product signals
      this.setMode(APIMode.SENSE);
      const signals = await this.signalsAnalyzer.collectSignals();
      
      // HYPOTHESIZE: Generate improvement opportunities
      this.setMode(APIMode.HYPOTHESIZE);
      const opportunities = await this.signalsAnalyzer.generateOpportunities(signals);
      
      // Process each opportunity
      for (const opportunity of opportunities) {
        await this.processOpportunity(opportunity, signals);
      }
      
      // Generate killer features deterministically every 12 cycles (1 hour)
      if (this.cycleCount % 12 === 0) {
        // Only if code quality is good enough
        const codeHealthGood = await this.checkCodeQualityGate();
        if (codeHealthGood) {
          await this.generateKillerFeatures();
        } else {
          console.log('🚫 API: Blocking feature generation due to poor code quality');
        }
      }
      
      // Check running experiments
      await this.checkRunningExperiments();
      
      this.cycleCount++;
      
      this.emit('cycle-completed', {
        signals,
        opportunities: opportunities.length,
        activeImprovements: this.activeImprovements.size,
        cycleNumber: this.cycleCount
      });
      
    } catch (error) {
      console.error('🚀 API: Error in improvement cycle:', error);
      this.emit('cycle-error', error);
    }
  }

  private async generateKillerFeatures(): Promise<void> {
    console.log('🚀 API: Generating autonomous killer features...');
    
    try {
      const killerFeatures = await this.featureGenerator.generateKillerFeatures();
      
      // Automatically implement high-priority, low-risk features
      const autoImplementableFeatures = killerFeatures.filter((feature: any) => 
        feature.priority >= 8 && 
        feature.implementation.complexity === 'low' &&
        feature.businessImpact.retention > 50
      );

      for (const feature of autoImplementableFeatures) {
        console.log(`🛠️ API: Auto-implementing killer feature: ${feature.name}`);
        const success = await this.featureGenerator.implementFeature(feature.id);
        
        if (success) {
          console.log(`✅ API: Successfully implemented killer feature: ${feature.name}`);
          console.log(`📈 API: Expected impact - Revenue: +${feature.businessImpact.revenue}%, Retention: +${feature.businessImpact.retention}%, Engagement: +${feature.businessImpact.engagement}%`);
        }
      }
    } catch (error) {
      console.error('🚀 API: Error generating killer features:', error);
    }
  }

  private async checkCodeQualityGate(): Promise<boolean> {
    try {
      // Get latest code health from ADM
      const codeHealth = await adm.getCodeHealth();
      
      if (!codeHealth) {
        console.warn('🚫 API: No code health data available - blocking deployment');
        return false;
      }

      console.log(`🔍 API: Code quality gate check - Score: ${codeHealth.score}/100 (${codeHealth.overall})`);
      
      // Quality gates: Minimum 75 score and no critical issues
      const hasQualityIssues = codeHealth.overall === 'critical' || codeHealth.overall === 'poor';
      const criticalIssues = codeHealth.issues.filter(i => i.severity === 'critical').length;
      
      if (hasQualityIssues || criticalIssues > 0 || codeHealth.score < 75) {
        console.log(`🚫 API: Quality gate FAILED - Critical: ${criticalIssues}, Score: ${codeHealth.score}`);
        return false;
      }
      
      console.log(`✅ API: Quality gate PASSED - Safe to proceed with feature deployment`);
      return true;
    } catch (error) {
      console.error('🚫 API: Error checking quality gate:', error);
      return false; // Fail safe
    }
  }

  private async processOpportunity(opportunity: ProductOpportunity, signals: ProductSignals): Promise<void> {
    console.log(`🚀 API: Processing opportunity: ${opportunity.hypothesis}`);
    
    this.activeOpportunities.set(opportunity.id, opportunity);
    
    // DESIGN & IMPLEMENT: Generate improvement
    this.setMode(APIMode.DESIGN);
    const improvement = await this.improvementGenerator.generateImprovement(opportunity, signals);
    
    if (!improvement) {
      console.log(`🚀 API: Could not generate improvement for ${opportunity.id}`);
      return;
    }
    
    this.setMode(APIMode.IMPLEMENT);
    
    // Apply safety checks
    if (await this.shouldEscalateToHuman(improvement)) {
      console.log(`🚀 API: Escalating improvement ${improvement.id} to human review`);
      this.emit('escalate-improvement', improvement);
      return;
    }
    
    // Deploy improvement
    await this.deployImprovement(improvement);
  }

  private async deployImprovement(improvement: Improvement): Promise<void> {
    console.log(`🚀 API: Deploying improvement: ${improvement.title}`);
    
    this.activeImprovements.set(improvement.id, improvement);
    improvement.status = 'implementing';
    
    try {
      // Enable feature flag
      await this.featureFlags.enable(improvement.flagName);
      
      this.setMode(APIMode.EXPERIMENT);
      
      if (improvement.experiment) {
        // Start A/B test
        const fullExperiment = {
          ...improvement.experiment,
          hypothesis: `Testing: ${improvement.title}`,
          primaryMetric: 'conversion_rate',
          secondaryMetrics: ['retention_d7', 'session_duration'],
          guardrails: ['crash_rate', 'bounce_rate'],
          startDate: new Date(),
          status: 'running' as const
        };
        await this.experimentsEngine.startExperiment(fullExperiment);
        improvement.status = 'experimenting';
      } else {
        // Canary rollout
        await this.startCanaryRollout(improvement);
      }
      
      this.emit('improvement-deployed', improvement);
      
    } catch (error) {
      console.error(`🚀 API: Failed to deploy improvement ${improvement.id}:`, error);
      await this.rollbackImprovement(improvement);
    }
  }

  private async startCanaryRollout(improvement: Improvement): Promise<void> {
    const { strategy, startPercent, watchMinutes } = improvement.rollout;
    
    if (strategy === 'immediate') {
      await this.featureFlags.enable(improvement.flagName);
      improvement.status = 'completed';
      return;
    }
    
    // Start with small percentage
    await this.featureFlags.enableCanary(improvement.flagName, startPercent);
    
    // Monitor and expand gradually
    setTimeout(async () => {
      if (await this.checkGuardrails(improvement)) {
        await this.featureFlags.enableCanary(improvement.flagName, 10);
        
        setTimeout(async () => {
          if (await this.checkGuardrails(improvement)) {
            await this.featureFlags.enableCanary(improvement.flagName, 50);
            
            setTimeout(async () => {
              if (await this.checkGuardrails(improvement)) {
                await this.featureFlags.enableCanary(improvement.flagName, 100);
                improvement.status = 'completed';
                this.completeImprovement(improvement);
              }
            }, watchMinutes * 60 * 1000);
          }
        }, watchMinutes * 60 * 1000);
      }
    }, watchMinutes * 60 * 1000);
  }

  private async checkRunningExperiments(): Promise<void> {
    for (const [improvementId, improvement] of Array.from(this.activeImprovements.entries())) {
      if (improvement.status === 'experimenting' && improvement.experiment) {
        const results = await this.experimentsEngine.analyzeExperiment(improvement.experiment.name);
        
        if (results.isComplete) {
          this.setMode(APIMode.DECIDE);
          
          if (results.isSuccessful && await this.checkGuardrails(improvement)) {
            console.log(`🚀 API: Promoting successful experiment: ${improvement.experiment.name}`);
            await this.promoteImprovement(improvement);
          } else {
            console.log(`🚀 API: Rolling back unsuccessful experiment: ${improvement.experiment.name}`);
            await this.rollbackImprovement(improvement);
          }
        }
      }
    }
  }

  private async checkGuardrails(improvement: Improvement): Promise<boolean> {
    // Get current metrics from ADM
    const currentMetrics = adm.getMetrics();
    if (!currentMetrics) return false;
    
    // Check crash rate guardrail
    if (currentMetrics.errorRate > 0.02) { // 2% max
      console.log(`🚀 API: Guardrail breach - error rate: ${currentMetrics.errorRate}`);
      return false;
    }
    
    // Check latency guardrail  
    if (currentMetrics.latencyP95 > 2000) { // 2s max
      console.log(`🚀 API: Guardrail breach - latency: ${currentMetrics.latencyP95}ms`);
      return false;
    }
    
    return true;
  }

  private async promoteImprovement(improvement: Improvement): Promise<void> {
    improvement.status = 'promoting';
    await this.featureFlags.enableCanary(improvement.flagName, 100);
    this.completeImprovement(improvement);
  }

  private async rollbackImprovement(improvement: Improvement): Promise<void> {
    console.log(`🚀 API: Rolling back improvement: ${improvement.title}`);
    improvement.status = 'rolled_back';
    await this.featureFlags.disable(improvement.flagName);
    this.activeImprovements.delete(improvement.id);
    this.emit('improvement-rolled-back', improvement);
  }

  private completeImprovement(improvement: Improvement): void {
    improvement.status = 'completed';
    improvement.updatedAt = new Date();
    this.completedImprovements.push(improvement);
    this.activeImprovements.delete(improvement.id);
    
    this.setMode(APIMode.DOCUMENT);
    console.log(`🚀 API: Completed improvement: ${improvement.title}`);
    this.emit('improvement-completed', improvement);
  }

  private async shouldEscalateToHuman(improvement: Improvement): Promise<boolean> {
    // High risk changes need human approval
    if (improvement.type === 'feature' && improvement.rollout.startPercent > 5) {
      return true;
    }
    
    // Changes affecting core user flows
    if (improvement.implementation.files.some(f => 
      f.path.includes('auth') || 
      f.path.includes('payment') || 
      f.path.includes('subscription')
    )) {
      return true;
    }
    
    // Large sample size experiments
    if (improvement.experiment && improvement.experiment.sampleSize > 10000) {
      return true;
    }
    
    return false;
  }

  private setMode(mode: APIMode): void {
    this.mode = mode;
    this.emit('mode-changed', mode);
  }

  private setupEventHandlers(): void {
    this.on('improvement-deployed', (improvement) => {
      console.log(`🚀 API: Deployed ${improvement.type} improvement: ${improvement.title}`);
    });
    
    this.on('improvement-completed', (improvement) => {
      console.log(`✅ API: Successfully completed improvement: ${improvement.title}`);
    });
    
    this.on('improvement-rolled-back', (improvement) => {
      console.log(`🔄 API: Rolled back improvement: ${improvement.title}`);
    });
  }

  // Public API for monitoring
  public getStatus() {
    return {
      mode: this.mode,
      isRunning: this.isRunning,
      activeOpportunities: Array.from(this.activeOpportunities.values()),
      activeImprovements: Array.from(this.activeImprovements.values()),
      completedImprovements: this.completedImprovements.slice(-10), // Last 10
      stats: {
        totalOpportunities: this.activeOpportunities.size,
        totalActiveImprovements: this.activeImprovements.size,
        totalCompletedImprovements: this.completedImprovements.length
      }
    };
  }

  public async forceImprovementCycle(): Promise<void> {
    if (this.isRunning) {
      await this.performImprovementCycle();
    }
  }
}

// Singleton instance
export const api = new APICore();