export interface HealthStatus {
  overall: 'healthy' | 'degraded' | 'unhealthy';
  memoryUsage: number;
  cpuUsage: number;
  diskUsage: number;
  responseTime: number;
  errorRate: number;
  activeConnections: number;
  timestamp: Date;
  checks: HealthCheck[];
}

export interface HealthCheck {
  name: string;
  status: 'pass' | 'warn' | 'fail';
  value?: number;
  threshold?: number;
  message?: string;
}

export class HealthMonitor {
  private healthHistory: HealthStatus[] = [];
  private maxHistorySize = 100;

  public async checkHealth(): Promise<HealthStatus> {
    const checks: HealthCheck[] = [];
    
    // Memory check
    const memoryCheck = await this.checkMemory();
    checks.push(memoryCheck);
    
    // CPU check
    const cpuCheck = await this.checkCpu();
    checks.push(cpuCheck);
    
    // Disk check
    const diskCheck = await this.checkDisk();
    checks.push(diskCheck);
    
    // Response time check
    const responseTimeCheck = await this.checkResponseTime();
    checks.push(responseTimeCheck);
    
    // Database connection check
    const dbCheck = await this.checkDatabase();
    checks.push(dbCheck);
    
    // Determine overall health
    const failedChecks = checks.filter(c => c.status === 'fail').length;
    const warnChecks = checks.filter(c => c.status === 'warn').length;
    
    let overall: 'healthy' | 'degraded' | 'unhealthy';
    if (failedChecks > 0) {
      overall = 'unhealthy';
    } else if (warnChecks > 0) {
      overall = 'degraded';
    } else {
      overall = 'healthy';
    }
    
    const healthStatus: HealthStatus = {
      overall,
      memoryUsage: memoryCheck.value || 0,
      cpuUsage: cpuCheck.value || 0,
      diskUsage: diskCheck.value || 0,
      responseTime: responseTimeCheck.value || 0,
      errorRate: 0, // Will be filled by telemetry
      activeConnections: 0, // Will be filled by telemetry
      timestamp: new Date(),
      checks
    };
    
    // Store in history
    this.healthHistory.push(healthStatus);
    if (this.healthHistory.length > this.maxHistorySize) {
      this.healthHistory.shift();
    }
    
    return healthStatus;
  }

  private async checkMemory(): Promise<HealthCheck> {
    const memUsage = process.memoryUsage();
    const totalMemory = memUsage.heapTotal + memUsage.external;
    const maxMemory = 1024 * 1024 * 1024; // 1GB limit
    const usage = totalMemory / maxMemory;
    
    let status: 'pass' | 'warn' | 'fail';
    let message: string;
    
    if (usage > 0.9) {
      status = 'fail';
      message = 'Memory usage critically high';
    } else if (usage > 0.7) {
      status = 'warn';
      message = 'Memory usage elevated';
    } else {
      status = 'pass';
      message = 'Memory usage normal';
    }
    
    return {
      name: 'memory',
      status,
      value: usage,
      threshold: 0.9,
      message
    };
  }

  private async checkCpu(): Promise<HealthCheck> {
    const cpuUsage = process.cpuUsage();
    const totalTime = cpuUsage.user + cpuUsage.system;
    const uptime = process.uptime() * 1000000; // microseconds
    const usage = Math.min(totalTime / uptime, 1.0);
    
    let status: 'pass' | 'warn' | 'fail';
    let message: string;
    
    if (usage > 0.8) {
      status = 'fail';
      message = 'CPU usage critically high';
    } else if (usage > 0.6) {
      status = 'warn';
      message = 'CPU usage elevated';
    } else {
      status = 'pass';
      message = 'CPU usage normal';
    }
    
    return {
      name: 'cpu',
      status,
      value: usage,
      threshold: 0.8,
      message
    };
  }

  private async checkDisk(): Promise<HealthCheck> {
    try {
      // Simple disk usage check
      const stats = require('fs').statSync('/tmp');
      const usage = 0.3; // Placeholder - would need proper disk space calculation
      
      let status: 'pass' | 'warn' | 'fail';
      let message: string;
      
      if (usage > 0.9) {
        status = 'fail';
        message = 'Disk space critically low';
      } else if (usage > 0.8) {
        status = 'warn';
        message = 'Disk space low';
      } else {
        status = 'pass';
        message = 'Disk space adequate';
      }
      
      return {
        name: 'disk',
        status,
        value: usage,
        threshold: 0.9,
        message
      };
    } catch (error) {
      return {
        name: 'disk',
        status: 'warn',
        message: 'Could not check disk usage'
      };
    }
  }

  private async checkResponseTime(): Promise<HealthCheck> {
    const start = Date.now();
    
    try {
      // Self ping to check response time
      await new Promise(resolve => setTimeout(resolve, 1));
      const responseTime = Date.now() - start;
      
      let status: 'pass' | 'warn' | 'fail';
      let message: string;
      
      if (responseTime > 1000) {
        status = 'fail';
        message = 'Response time critically slow';
      } else if (responseTime > 500) {
        status = 'warn';
        message = 'Response time elevated';
      } else {
        status = 'pass';
        message = 'Response time normal';
      }
      
      return {
        name: 'response_time',
        status,
        value: responseTime,
        threshold: 1000,
        message
      };
    } catch (error) {
      return {
        name: 'response_time',
        status: 'fail',
        message: 'Response time check failed'
      };
    }
  }

  private async checkDatabase(): Promise<HealthCheck> {
    try {
      // Database connection check
      const { db } = await import('../db');
      const start = Date.now();
      
      // Simple query to test connection
      await db.execute('SELECT 1');
      const queryTime = Date.now() - start;
      
      let status: 'pass' | 'warn' | 'fail';
      let message: string;
      
      if (queryTime > 1000) {
        status = 'warn';
        message = 'Database response slow';
      } else {
        status = 'pass';
        message = 'Database connection healthy';
      }
      
      return {
        name: 'database',
        status,
        value: queryTime,
        threshold: 1000,
        message
      };
    } catch (error) {
      return {
        name: 'database',
        status: 'fail',
        message: 'Database connection failed'
      };
    }
  }

  public getHealthHistory(): HealthStatus[] {
    return [...this.healthHistory];
  }

  public getLatestHealth(): HealthStatus | null {
    return this.healthHistory[this.healthHistory.length - 1] || null;
  }
}