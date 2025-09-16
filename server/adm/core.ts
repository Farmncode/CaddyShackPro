import { EventEmitter } from 'events';
import { TelemetryCollector } from './telemetry';
import { HealthMonitor } from './health';
import { AutoRemediator } from './remediation';
import { FeatureFlagManager } from './flags';
import { RollbackManager } from './rollback';
import { CodeQualityMonitor } from './code-quality-monitor';

export enum OperatingMode {
  OBSERVE = 'observe',
  TRIAGE = 'triage',
  PLAN = 'plan',
  PATCH = 'patch',
  VALIDATE = 'validate',
  REPORT = 'report'
}

export enum Severity {
  SEV0 = 'SEV0', // Critical - Immediate action
  SEV1 = 'SEV1', // High - Fix within 1 hour
  SEV2 = 'SEV2', // Medium - Fix within 4 hours
  SEV3 = 'SEV3', // Low - Fix within 24 hours
  SEV4 = 'SEV4'  // Minimal - Track for trends
}

export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface Issue {
  id: string;
  signature: string;
  severity: Severity;
  riskLevel: RiskLevel;
  rootCause: string;
  affectedUsers: number;
  errorCount: number;
  firstSeen: Date;
  lastSeen: Date;
  stackTrace?: string;
  context: Record<string, any>;
}

export interface Fix {
  id: string;
  issueId: string;
  type: 'code' | 'config' | 'flag' | 'restart';
  description: string;
  diff?: string;
  rolloutStrategy: 'immediate' | 'canary' | 'flagged';
  rollbackPlan: string;
  estimatedImpact: string;
  testsPassed: boolean;
}

export class ADMCore extends EventEmitter {
  private mode: OperatingMode = OperatingMode.OBSERVE;
  private isRunning = false;
  private monitoringInterval?: NodeJS.Timeout;
  
  private telemetry: TelemetryCollector;
  private healthMonitor: HealthMonitor;
  private remediator: AutoRemediator;
  private featureFlags: FeatureFlagManager;
  private rollbackManager: RollbackManager;
  private codeQualityMonitor: CodeQualityMonitor;
  
  private activeIssues = new Map<string, Issue>();
  private appliedFixes = new Map<string, Fix>();

  constructor() {
    super();
    this.telemetry = new TelemetryCollector();
    this.healthMonitor = new HealthMonitor();
    this.remediator = new AutoRemediator();
    this.featureFlags = new FeatureFlagManager();
    this.rollbackManager = new RollbackManager();
    this.codeQualityMonitor = new CodeQualityMonitor();
    
    this.setupEventHandlers();
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    
    console.log('🤖 ADM: Starting autonomous debugging machine');
    this.isRunning = true;
    
    // Start telemetry collection
    await this.telemetry.start();
    
    // Start 24/7 code quality monitoring
    await this.codeQualityMonitor.start();
    console.log('🔍 ADM: 24/7 code quality monitoring enabled');
    
    // Begin continuous monitoring
    this.monitoringInterval = setInterval(() => {
      this.performMonitoringCycle();
    }, 30000); // Check every 30 seconds
    
    this.emit('started');
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) return;
    
    console.log('🤖 ADM: Stopping autonomous debugging machine');
    this.isRunning = false;
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
    
    await this.telemetry.stop();
    await this.codeQualityMonitor.stop();
    this.emit('stopped');
  }

  private async performMonitoringCycle(): Promise<void> {
    try {
      this.setMode(OperatingMode.OBSERVE);
      
      // Collect latest telemetry
      const signals = await this.telemetry.collect();
      
      // Check system health
      const healthStatus = await this.healthMonitor.checkHealth();
      
      // Detect anomalies and issues
      const detectedIssues = await this.detectIssues(signals, healthStatus);
      
      if (detectedIssues.length > 0) {
        this.setMode(OperatingMode.TRIAGE);
        
        for (const issue of detectedIssues) {
          await this.handleIssue(issue);
        }
      }
      
      // Check for rollback conditions
      await this.checkRollbackConditions();
      
    } catch (error) {
      console.error('🤖 ADM: Error in monitoring cycle:', error);
      this.emit('monitoring-error', error);
    }
  }

  private async detectIssues(signals: any, healthStatus: any): Promise<Issue[]> {
    const issues: Issue[] = [];
    
    // High error rate detection
    if (signals.errorRate > 0.05) { // 5% error rate threshold
      issues.push({
        id: `error-rate-${Date.now()}`,
        signature: 'HIGH_ERROR_RATE',
        severity: signals.errorRate > 0.20 ? Severity.SEV0 : Severity.SEV1,
        riskLevel: this.calculateRiskLevel(signals.errorRate * 100, 'error_rate'),
        rootCause: `Error rate spiked to ${(signals.errorRate * 100).toFixed(2)}%`,
        affectedUsers: Math.round(signals.activeUsers * signals.errorRate),
        errorCount: signals.errorCount,
        firstSeen: new Date(),
        lastSeen: new Date(),
        context: { errorRate: signals.errorRate, threshold: 0.05 }
      });
    }
    
    // High latency detection
    if (signals.latencyP95 > 2000) { // 2 second threshold
      issues.push({
        id: `latency-${Date.now()}`,
        signature: 'HIGH_LATENCY',
        severity: signals.latencyP95 > 5000 ? Severity.SEV1 : Severity.SEV2,
        riskLevel: this.calculateRiskLevel(signals.latencyP95, 'latency'),
        rootCause: `P95 latency reached ${signals.latencyP95}ms`,
        affectedUsers: Math.round(signals.activeUsers * 0.95),
        errorCount: 1,
        firstSeen: new Date(),
        lastSeen: new Date(),
        context: { latencyP95: signals.latencyP95, threshold: 2000 }
      });
    }
    
    // Memory leak detection
    if (healthStatus.memoryUsage > 0.85) { // 85% memory usage
      issues.push({
        id: `memory-${Date.now()}`,
        signature: 'MEMORY_LEAK',
        severity: healthStatus.memoryUsage > 0.95 ? Severity.SEV0 : Severity.SEV1,
        riskLevel: this.calculateRiskLevel(healthStatus.memoryUsage * 100, 'memory'),
        rootCause: `Memory usage at ${(healthStatus.memoryUsage * 100).toFixed(1)}%`,
        affectedUsers: signals.activeUsers,
        errorCount: 1,
        firstSeen: new Date(),
        lastSeen: new Date(),
        context: { memoryUsage: healthStatus.memoryUsage, threshold: 0.85 }
      });
    }
    
    return issues;
  }

  private calculateRiskLevel(value: number, type: string): RiskLevel {
    // Risk = Impact × Uncertainty
    let impact: number;
    let uncertainty: number;
    
    switch (type) {
      case 'error_rate':
        impact = value > 20 ? 0.9 : value > 10 ? 0.6 : 0.3;
        uncertainty = 0.2; // Error rates are well understood
        break;
      case 'latency':
        impact = value > 5000 ? 0.8 : value > 2000 ? 0.5 : 0.2;
        uncertainty = 0.3; // Latency can have various causes
        break;
      case 'memory':
        impact = value > 95 ? 0.9 : value > 85 ? 0.6 : 0.3;
        uncertainty = 0.4; // Memory issues can be complex
        break;
      default:
        impact = 0.5;
        uncertainty = 0.5;
    }
    
    const riskScore = impact * uncertainty;
    
    if (riskScore > 0.7) return RiskLevel.CRITICAL;
    if (riskScore > 0.5) return RiskLevel.HIGH;
    if (riskScore > 0.3) return RiskLevel.MEDIUM;
    return RiskLevel.LOW;
  }

  private async handleIssue(issue: Issue): Promise<void> {
    console.log(`🤖 ADM: Handling ${issue.severity} issue: ${issue.signature}`);
    
    this.activeIssues.set(issue.id, issue);
    this.emit('issue-detected', issue);
    
    // Apply safety rules
    if (this.shouldEscalateToHuman(issue)) {
      console.log(`🤖 ADM: Escalating ${issue.id} to human - high risk/uncertainty`);
      this.emit('escalate-to-human', issue);
      return;
    }
    
    this.setMode(OperatingMode.PLAN);
    
    // Generate remediation plan
    const fix = await this.remediator.generateFix(issue);
    
    if (!fix) {
      console.log(`🤖 ADM: No automated fix available for ${issue.id}`);
      this.emit('no-fix-available', issue);
      return;
    }
    
    this.setMode(OperatingMode.PATCH);
    
    // Apply fix with appropriate rollout strategy
    await this.applyFix(issue, fix);
  }

  private shouldEscalateToHuman(issue: Issue): boolean {
    // Escalate high-risk issues with high uncertainty
    if (issue.riskLevel === RiskLevel.CRITICAL) return true;
    if (issue.severity === Severity.SEV0 && issue.riskLevel === RiskLevel.HIGH) return true;
    if (issue.affectedUsers > 1000) return true; // Large blast radius
    
    return false;
  }

  private async applyFix(issue: Issue, fix: Fix): Promise<void> {
    console.log(`🤖 ADM: Applying fix ${fix.id} for issue ${issue.id}`);
    
    this.appliedFixes.set(fix.id, fix);
    this.emit('fix-applied', { issue, fix });
    
    try {
      switch (fix.rolloutStrategy) {
        case 'immediate':
          await this.applyImmediateFix(fix);
          break;
        case 'canary':
          await this.applyCanaryFix(fix);
          break;
        case 'flagged':
          await this.applyFlaggedFix(fix);
          break;
      }
      
      this.setMode(OperatingMode.VALIDATE);
      await this.validateFix(issue, fix);
      
    } catch (error) {
      console.error(`🤖 ADM: Failed to apply fix ${fix.id}:`, error);
      await this.rollbackManager.rollback(fix.id);
      this.emit('fix-failed', { issue, fix, error });
    }
  }

  private async applyImmediateFix(fix: Fix): Promise<void> {
    // Apply fix directly (for low-risk changes)
    if (fix.type === 'restart') {
      // Schedule graceful restart
      setTimeout(() => {
        process.exit(0); // Let process manager restart
      }, 5000);
    }
  }

  private async applyCanaryFix(fix: Fix): Promise<void> {
    // Apply to small percentage of traffic first
    await this.featureFlags.enableCanary(fix.id, 1); // 1% rollout
    
    // Monitor for 15 minutes
    setTimeout(async () => {
      const canaryMetrics = await this.telemetry.getCanaryMetrics(fix.id);
      if (canaryMetrics.stable) {
        await this.featureFlags.enableCanary(fix.id, 10); // Expand to 10%
      } else {
        await this.rollbackManager.rollback(fix.id);
      }
    }, 15 * 60 * 1000);
  }

  private async applyFlaggedFix(fix: Fix): Promise<void> {
    // Apply behind feature flag
    await this.featureFlags.enable(fix.id);
  }

  private async validateFix(issue: Issue, fix: Fix): Promise<void> {
    // Wait for metrics to stabilize
    await new Promise(resolve => setTimeout(resolve, 30000)); // 30 seconds
    
    const postFixMetrics = await this.telemetry.collect();
    
    // Check if issue is resolved
    const issueResolved = await this.isIssueResolved(issue, postFixMetrics);
    
    if (issueResolved) {
      console.log(`🤖 ADM: Fix ${fix.id} successfully resolved issue ${issue.id}`);
      this.activeIssues.delete(issue.id);
      this.emit('issue-resolved', { issue, fix });
      
      this.setMode(OperatingMode.REPORT);
      await this.reportSuccess(issue, fix);
    } else {
      console.log(`🤖 ADM: Fix ${fix.id} did not resolve issue ${issue.id}`);
      await this.rollbackManager.rollback(fix.id);
      this.emit('fix-ineffective', { issue, fix });
    }
  }

  private async isIssueResolved(issue: Issue, currentMetrics: any): Promise<boolean> {
    switch (issue.signature) {
      case 'HIGH_ERROR_RATE':
        return currentMetrics.errorRate < 0.02; // Below 2%
      case 'HIGH_LATENCY':
        return currentMetrics.latencyP95 < 1500; // Below 1.5s
      case 'MEMORY_LEAK':
        return currentMetrics.memoryUsage < 0.7; // Below 70%
      default:
        return false;
    }
  }

  private async checkRollbackConditions(): Promise<void> {
    // Check if any applied fixes should be rolled back
    for (const [fixId, fix] of Array.from(this.appliedFixes.entries())) {
      const shouldRollback = await this.rollbackManager.shouldRollback(fixId);
      
      if (shouldRollback) {
        console.log(`🤖 ADM: Rolling back fix ${fixId} - conditions met`);
        await this.rollbackManager.rollback(fixId);
        this.appliedFixes.delete(fixId);
        this.emit('fix-rolled-back', fix);
      }
    }
  }

  private async reportSuccess(issue: Issue, fix: Fix): Promise<void> {
    const report = {
      timestamp: new Date(),
      issueId: issue.id,
      fixId: fix.id,
      resolution: `Successfully resolved ${issue.signature}`,
      impact: `Affected ${issue.affectedUsers} users`,
      timeToResolution: Date.now() - issue.firstSeen.getTime(),
      metrics: await this.telemetry.collect()
    };
    
    console.log('🤖 ADM: Success report:', report);
    this.emit('success-report', report);
  }

  private setMode(mode: OperatingMode): void {
    this.mode = mode;
    this.emit('mode-changed', mode);
  }

  private setupEventHandlers(): void {
    this.on('issue-detected', (issue) => {
      console.log(`🚨 ADM: Issue detected - ${issue.signature} (${issue.severity})`);
    });
    
    this.on('fix-applied', ({ issue, fix }) => {
      console.log(`🔧 ADM: Applied fix ${fix.type} for ${issue.signature}`);
    });
    
    this.on('issue-resolved', ({ issue, fix }) => {
      console.log(`✅ ADM: Resolved ${issue.signature} with ${fix.type} fix`);
    });
  }

  // Public API for monitoring
  public async getCodeHealth(): Promise<any> {
    return this.codeQualityMonitor.getLatestCodeHealth();
  }

  public getStatus() {
    return {
      mode: this.mode,
      isRunning: this.isRunning,
      activeIssues: Array.from(this.activeIssues.values()),
      appliedFixes: Array.from(this.appliedFixes.values()),
      uptime: process.uptime()
    };
  }

  public getMetrics() {
    return this.telemetry.getLatestMetrics();
  }
}

// Singleton instance
export const adm = new ADMCore();