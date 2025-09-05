import { EventEmitter } from 'events';

export interface TelemetrySignals {
  timestamp: Date;
  errorRate: number;
  errorCount: number;
  latencyP95: number;
  latencyP99: number;
  activeUsers: number;
  memoryUsage: number;
  cpuUsage: number;
  requestsPerMinute: number;
  responseTime: number;
  errors: ErrorSignature[];
  traces: TraceData[];
}

export interface ErrorSignature {
  signature: string;
  count: number;
  lastSeen: Date;
  stackTrace: string;
  endpoint?: string;
  userAgent?: string;
}

export interface TraceData {
  span: string;
  duration: number;
  endpoint: string;
  statusCode: number;
}

export class TelemetryCollector extends EventEmitter {
  private isCollecting = false;
  private collectionInterval?: NodeJS.Timeout;
  private metricsHistory: TelemetrySignals[] = [];
  private maxHistorySize = 1000; // Keep last 1000 data points
  
  // Real-time counters
  private errorCount = 0;
  private requestCount = 0;
  private responseTimeSum = 0;
  private responseTimeCount = 0;
  private recentErrors: ErrorSignature[] = [];
  private recentTraces: TraceData[] = [];
  private startTime = Date.now();

  constructor() {
    super();
  }

  public async start(): Promise<void> {
    if (this.isCollecting) return;
    
    console.log('📊 Telemetry: Starting collection');
    this.isCollecting = true;
    this.startTime = Date.now();
    
    // Collect metrics every 10 seconds
    this.collectionInterval = setInterval(() => {
      this.collectMetrics();
    }, 10000);
    
    // Set up Express middleware for request tracking
    this.setupRequestTracking();
    
    // Set up process monitoring
    this.setupProcessMonitoring();
  }

  public async stop(): Promise<void> {
    if (!this.isCollecting) return;
    
    console.log('📊 Telemetry: Stopping collection');
    this.isCollecting = false;
    
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
    }
  }

  public async collect(): Promise<TelemetrySignals> {
    const signals: TelemetrySignals = {
      timestamp: new Date(),
      errorRate: this.calculateErrorRate(),
      errorCount: this.errorCount,
      latencyP95: this.calculateLatencyPercentile(95),
      latencyP99: this.calculateLatencyPercentile(99),
      activeUsers: this.estimateActiveUsers(),
      memoryUsage: this.getMemoryUsage(),
      cpuUsage: this.getCpuUsage(),
      requestsPerMinute: this.getRequestsPerMinute(),
      responseTime: this.getAverageResponseTime(),
      errors: [...this.recentErrors],
      traces: [...this.recentTraces]
    };
    
    // Store in history
    this.metricsHistory.push(signals);
    if (this.metricsHistory.length > this.maxHistorySize) {
      this.metricsHistory.shift();
    }
    
    return signals;
  }

  public async getCanaryMetrics(fixId: string): Promise<{ stable: boolean; metrics: any }> {
    // Check if canary deployment is performing well
    const recentMetrics = this.metricsHistory.slice(-5); // Last 5 data points
    
    if (recentMetrics.length < 3) {
      return { stable: false, metrics: null };
    }
    
    const avgErrorRate = recentMetrics.reduce((sum, m) => sum + m.errorRate, 0) / recentMetrics.length;
    const avgLatency = recentMetrics.reduce((sum, m) => sum + m.latencyP95, 0) / recentMetrics.length;
    
    // Canary is stable if error rate < 2% and latency < 2s
    const stable = avgErrorRate < 0.02 && avgLatency < 2000;
    
    return {
      stable,
      metrics: {
        avgErrorRate,
        avgLatency,
        dataPoints: recentMetrics.length
      }
    };
  }

  public getLatestMetrics(): TelemetrySignals | null {
    return this.metricsHistory[this.metricsHistory.length - 1] || null;
  }

  public recordError(error: Error, endpoint?: string, userAgent?: string): void {
    this.errorCount++;
    
    const signature = this.generateErrorSignature(error);
    
    // Find existing error or create new one
    let errorSig = this.recentErrors.find(e => e.signature === signature);
    if (errorSig) {
      errorSig.count++;
      errorSig.lastSeen = new Date();
    } else {
      errorSig = {
        signature,
        count: 1,
        lastSeen: new Date(),
        stackTrace: error.stack || '',
        endpoint,
        userAgent
      };
      this.recentErrors.push(errorSig);
    }
    
    // Keep only recent errors (last 100)
    if (this.recentErrors.length > 100) {
      this.recentErrors.sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime());
      this.recentErrors = this.recentErrors.slice(0, 100);
    }
    
    this.emit('error-recorded', errorSig);
  }

  public recordRequest(duration: number, endpoint: string, statusCode: number): void {
    this.requestCount++;
    this.responseTimeSum += duration;
    this.responseTimeCount++;
    
    const trace: TraceData = {
      span: `${endpoint}_request`,
      duration,
      endpoint,
      statusCode
    };
    
    this.recentTraces.push(trace);
    
    // Keep only recent traces (last 1000)
    if (this.recentTraces.length > 1000) {
      this.recentTraces.shift();
    }
    
    this.emit('request-recorded', trace);
  }

  private collectMetrics(): void {
    if (!this.isCollecting) return;
    
    const signals = this.collect();
    this.emit('metrics-collected', signals);
    
    // Reset counters for next collection period
    this.resetCounters();
  }

  private resetCounters(): void {
    this.errorCount = 0;
    this.requestCount = 0;
    this.responseTimeSum = 0;
    this.responseTimeCount = 0;
    
    // Keep errors and traces but limit size
    this.recentErrors = this.recentErrors.slice(-50);
    this.recentTraces = this.recentTraces.slice(-500);
  }

  private calculateErrorRate(): number {
    if (this.requestCount === 0) return 0;
    return this.errorCount / this.requestCount;
  }

  private calculateLatencyPercentile(percentile: number): number {
    if (this.recentTraces.length === 0) return 0;
    
    const sortedDurations = this.recentTraces
      .map(t => t.duration)
      .sort((a, b) => a - b);
    
    const index = Math.ceil((percentile / 100) * sortedDurations.length) - 1;
    return sortedDurations[index] || 0;
  }

  private estimateActiveUsers(): number {
    // Estimate based on unique user agents in recent requests
    const uniqueUserAgents = new Set(
      this.recentErrors
        .filter(e => e.userAgent)
        .map(e => e.userAgent)
    );
    
    // Rough estimate: multiply by factor based on typical user behavior
    return Math.max(uniqueUserAgents.size * 10, 1);
  }

  private getMemoryUsage(): number {
    const memUsage = process.memoryUsage();
    const totalMemory = memUsage.heapTotal + memUsage.external;
    const maxMemory = 1024 * 1024 * 1024; // Assume 1GB max (adjust as needed)
    
    return totalMemory / maxMemory;
  }

  private getCpuUsage(): number {
    // Simple CPU usage estimation based on process uptime and user/system time
    const cpuUsage = process.cpuUsage();
    const totalTime = cpuUsage.user + cpuUsage.system;
    const uptime = process.uptime() * 1000000; // Convert to microseconds
    
    return Math.min(totalTime / uptime, 1.0);
  }

  private getRequestsPerMinute(): number {
    const runtimeMinutes = (Date.now() - this.startTime) / (1000 * 60);
    return runtimeMinutes > 0 ? this.requestCount / runtimeMinutes : 0;
  }

  private getAverageResponseTime(): number {
    return this.responseTimeCount > 0 ? this.responseTimeSum / this.responseTimeCount : 0;
  }

  private generateErrorSignature(error: Error): string {
    // Create a unique signature for the error type
    const errorType = error.constructor.name;
    const errorMessage = error.message.replace(/\d+/g, 'N'); // Replace numbers with 'N'
    const stackLines = error.stack?.split('\n').slice(0, 3) || [];
    const stackFingerprint = stackLines.join('|').replace(/:\d+/g, ':N');
    
    return `${errorType}:${errorMessage}:${stackFingerprint}`.slice(0, 200);
  }

  private setupRequestTracking(): void {
    // This will be integrated with Express middleware
    console.log('📊 Telemetry: Request tracking ready');
  }

  private setupProcessMonitoring(): void {
    // Monitor uncaught exceptions
    process.on('uncaughtException', (error) => {
      this.recordError(error, 'uncaught-exception');
    });
    
    // Monitor unhandled promise rejections
    process.on('unhandledRejection', (reason) => {
      const error = reason instanceof Error ? reason : new Error(String(reason));
      this.recordError(error, 'unhandled-rejection');
    });
    
    console.log('📊 Telemetry: Process monitoring active');
  }
}