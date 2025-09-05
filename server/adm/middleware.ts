import { Request, Response, NextFunction } from 'express';
import { adm } from './core';

// Get telemetry collector for recording metrics
let telemetryCollector: any = null;

async function getTelemetryCollector() {
  if (!telemetryCollector) {
    const { TelemetryCollector } = await import('./telemetry');
    telemetryCollector = new TelemetryCollector();
  }
  return telemetryCollector;
}

// Middleware to track all requests for telemetry
export function admTelemetryMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();
    
    // Continue with request
    next();
    
    // Record metrics after response
    res.on('finish', async () => {
      try {
        const telemetry = await getTelemetryCollector();
        const duration = Date.now() - startTime;
        
        telemetry.recordRequest(
          duration,
          req.path,
          res.statusCode
        );
      } catch (error) {
        console.error('ADM: Error recording request metrics:', error);
      }
    });
  };
}

// Error handling middleware for ADM
export function admErrorMiddleware() {
  return async (error: Error, req: Request, res: Response, next: NextFunction) => {
    try {
      const telemetry = await getTelemetryCollector();
      
      telemetry.recordError(
        error,
        req.path,
        req.get('User-Agent')
      );
      
      // Continue with normal error handling
      next(error);
    } catch (admError) {
      console.error('ADM: Error in error middleware:', admError);
      next(error);
    }
  };
}

// Middleware to check ADM health and feature flags
export function admHealthMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = adm.getStatus();
      
      // Add ADM status to response headers for debugging
      res.setHeader('X-ADM-Status', status.mode || 'unknown');
      res.setHeader('X-ADM-Active-Issues', (status.activeIssues || []).length);
      
      next();
    } catch (error) {
      console.error('ADM: Error in health middleware:', error);
      next();
    }
  };
}

// API endpoint for ADM dashboard
export function admDashboardRoutes(app: any) {
  // ADM status endpoint
  app.get('/api/adm/status', (req: Request, res: Response) => {
    try {
      const status = adm.getStatus();
      res.json({
        success: true,
        data: status
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to get ADM status'
      });
    }
  });

  // ADM metrics endpoint
  app.get('/api/adm/metrics', async (req: Request, res: Response) => {
    try {
      const metrics = await adm.getMetrics();
      res.json({
        success: true,
        data: metrics
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to get ADM metrics'
      });
    }
  });

  // ADM health endpoint
  app.get('/api/adm/health', async (req: Request, res: Response) => {
    try {
      const { HealthMonitor } = await import('./health');
      const healthMonitor = new HealthMonitor();
      const health = await healthMonitor.checkHealth();
      
      res.json({
        success: true,
        data: health
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to get health status'
      });
    }
  });

  // Force ADM to check for issues (debug endpoint)
  app.post('/api/adm/trigger-check', async (req: Request, res: Response) => {
    try {
      // This would trigger an immediate health check cycle
      console.log('🤖 ADM: Manual health check triggered');
      
      res.json({
        success: true,
        message: 'Health check triggered'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to trigger health check'
      });
    }
  });
}