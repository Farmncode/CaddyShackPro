export interface ExperimentVariant {
  name: string;
  allocation: number;
  config?: Record<string, any>;
}

export interface Experiment {
  name: string;
  hypothesis: string;
  variants: ExperimentVariant[];
  sampleSize: number;
  duration: number; // days
  primaryMetric: string;
  secondaryMetrics: string[];
  guardrails: string[];
  startDate: Date;
  endDate?: Date;
  status: 'planning' | 'running' | 'analyzing' | 'completed' | 'stopped';
}

export interface ExperimentResults {
  experimentName: string;
  isComplete: boolean;
  isSuccessful: boolean;
  confidenceLevel: number;
  primaryMetricLift: number;
  secondaryMetricLifts: Record<string, number>;
  guardrailBreaches: string[];
  participantCount: number;
  analysis: {
    winner?: string;
    pValue: number;
    confidenceInterval: [number, number];
    statisticalPower: number;
  };
}

export class ExperimentEngine {
  private activeExperiments = new Map<string, Experiment>();
  private experimentResults = new Map<string, ExperimentResults>();

  public async startExperiment(experiment: Experiment): Promise<void> {
    console.log(`🧪 API: Starting experiment: ${experiment.name}`);
    
    experiment.status = 'running';
    experiment.startDate = new Date();
    experiment.endDate = new Date(Date.now() + experiment.duration * 24 * 60 * 60 * 1000);
    
    this.activeExperiments.set(experiment.name, experiment);
    
    // In a real system, this would:
    // 1. Configure experiment in analytics platform
    // 2. Set up user bucketing
    // 3. Initialize tracking
    
    console.log(`🧪 API: Experiment ${experiment.name} is now running`);
  }

  public async stopExperiment(experimentName: string): Promise<void> {
    const experiment = this.activeExperiments.get(experimentName);
    if (!experiment) return;
    
    console.log(`🧪 API: Stopping experiment: ${experimentName}`);
    experiment.status = 'stopped';
    experiment.endDate = new Date();
    
    // Analyze results
    await this.analyzeExperiment(experimentName);
  }

  public async analyzeExperiment(experimentName: string): Promise<ExperimentResults> {
    const experiment = this.activeExperiments.get(experimentName);
    if (!experiment) {
      throw new Error(`Experiment ${experimentName} not found`);
    }
    
    console.log(`🧪 API: Analyzing experiment: ${experimentName}`);
    
    // Check if experiment should be complete
    const now = new Date();
    const isTimeComplete = experiment.endDate ? now >= experiment.endDate : false;
    const hasEnoughData = this.calculateParticipantCount(experiment) >= experiment.sampleSize;
    
    const isComplete = isTimeComplete || hasEnoughData;
    
    if (!isComplete) {
      return {
        experimentName,
        isComplete: false,
        isSuccessful: false,
        confidenceLevel: 0,
        primaryMetricLift: 0,
        secondaryMetricLifts: {},
        guardrailBreaches: [],
        participantCount: this.calculateParticipantCount(experiment),
        analysis: {
          pValue: 1,
          confidenceInterval: [0, 0],
          statisticalPower: 0
        }
      };
    }
    
    // Simulate experiment analysis (in real system, query analytics)
    const results = this.simulateExperimentResults(experiment);
    
    experiment.status = 'completed';
    this.experimentResults.set(experimentName, results);
    
    console.log(`🧪 API: Experiment ${experimentName} completed - ${results.isSuccessful ? 'SUCCESS' : 'FAILURE'}`);
    
    return results;
  }

  private simulateExperimentResults(experiment: Experiment): ExperimentResults {
    // This simulates realistic experiment results
    // In a real system, this would query actual analytics data
    
    const participantCount = this.calculateParticipantCount(experiment);
    const baselineConversion = 0.15; // 15% baseline
    
    // Simulate lift based on experiment type
    let primaryMetricLift = 0;
    const experimentType = this.inferExperimentType(experiment);
    
    switch (experimentType) {
      case 'ui_improvement':
        primaryMetricLift = Math.random() * 0.1 - 0.02; // -2% to +8%
        break;
      case 'copy_change':
        primaryMetricLift = Math.random() * 0.06 - 0.01; // -1% to +5%
        break;
      case 'feature_addition':
        primaryMetricLift = Math.random() * 0.15 - 0.05; // -5% to +10%
        break;
      default:
        primaryMetricLift = Math.random() * 0.08 - 0.02; // -2% to +6%
    }
    
    // Statistical significance calculation
    const standardError = Math.sqrt((baselineConversion * (1 - baselineConversion)) / participantCount);
    const zScore = Math.abs(primaryMetricLift) / standardError;
    const pValue = 2 * (1 - this.normalCDF(zScore)); // Two-tailed test
    
    const isStatisticallySignificant = pValue < 0.05;
    const isPracticallySignificant = Math.abs(primaryMetricLift) > 0.01; // 1% minimum
    const isSuccessful = isStatisticallySignificant && isPracticallySignificant && primaryMetricLift > 0;
    
    // Check guardrails
    const guardrailBreaches: string[] = [];
    if (primaryMetricLift < -0.05) { // 5% negative impact
      guardrailBreaches.push('Primary metric severely degraded');
    }
    
    // Confidence interval
    const marginOfError = 1.96 * standardError; // 95% confidence
    const confidenceInterval: [number, number] = [
      primaryMetricLift - marginOfError,
      primaryMetricLift + marginOfError
    ];
    
    return {
      experimentName: experiment.name,
      isComplete: true,
      isSuccessful: isSuccessful && guardrailBreaches.length === 0,
      confidenceLevel: isStatisticallySignificant ? 95 : Math.round((1 - pValue) * 100),
      primaryMetricLift: primaryMetricLift * 100, // Convert to percentage
      secondaryMetricLifts: this.generateSecondaryMetricLifts(primaryMetricLift),
      guardrailBreaches,
      participantCount,
      analysis: {
        winner: isSuccessful ? 'variant_b' : 'control',
        pValue,
        confidenceInterval: [confidenceInterval[0] * 100, confidenceInterval[1] * 100],
        statisticalPower: this.calculateStatisticalPower(participantCount, primaryMetricLift, standardError)
      }
    };
  }

  private calculateParticipantCount(experiment: Experiment): number {
    // Estimate participants based on time running and daily active users
    const daysRunning = experiment.endDate ? 
      Math.min((Date.now() - experiment.startDate.getTime()) / (1000 * 60 * 60 * 24), experiment.duration) :
      (Date.now() - experiment.startDate.getTime()) / (1000 * 60 * 60 * 24);
    
    const dailyActiveUsers = 500; // Estimate for CaddyShack
    const participationRate = 0.8; // 80% of users see the experiment
    
    return Math.round(daysRunning * dailyActiveUsers * participationRate);
  }

  private inferExperimentType(experiment: Experiment): string {
    const name = experiment.name.toLowerCase();
    if (name.includes('copy') || name.includes('text')) return 'copy_change';
    if (name.includes('ui') || name.includes('button') || name.includes('layout')) return 'ui_improvement';
    if (name.includes('feature') || name.includes('new')) return 'feature_addition';
    return 'other';
  }

  private generateSecondaryMetricLifts(primaryLift: number): Record<string, number> {
    // Correlated secondary metrics
    return {
      'retention_d7': primaryLift * 0.6 + (Math.random() * 0.02 - 0.01),
      'session_duration': primaryLift * 0.4 + (Math.random() * 0.02 - 0.01),
      'bounce_rate': -primaryLift * 0.3 + (Math.random() * 0.02 - 0.01)
    };
  }

  private normalCDF(x: number): number {
    // Approximation of the standard normal cumulative distribution function
    // Using Abramowitz and Stegun approximation
    const a1 =  0.254829592;
    const a2 = -0.284496736;
    const a3 =  1.421413741;
    const a4 = -1.453152027;
    const a5 =  1.061405429;
    const p  =  0.3275911;
    
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    
    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    
    return 0.5 * (1.0 + sign * y);
  }

  private calculateStatisticalPower(sampleSize: number, effect: number, standardError: number): number {
    // Simplified power calculation
    const zAlpha = 1.96; // 5% significance level
    const zBeta = (Math.abs(effect) / standardError) - zAlpha;
    return Math.max(0, Math.min(1, this.normalCDF(zBeta)));
  }

  public getActiveExperiments(): Experiment[] {
    return Array.from(this.activeExperiments.values());
  }

  public getExperimentResults(experimentName: string): ExperimentResults | undefined {
    return this.experimentResults.get(experimentName);
  }

  public getAllResults(): ExperimentResults[] {
    return Array.from(this.experimentResults.values());
  }
}