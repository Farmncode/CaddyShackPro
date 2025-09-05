import { Request, Response, NextFunction } from 'express';
import { api } from './core';

// Middleware to track product metrics for API optimization
export function apiMetricsMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();
    
    // Track user actions for product analytics
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      
      // Track key user actions
      if (req.path.includes('/api/posts') && req.method === 'POST') {
        console.log('📊 API: User created post');
      }
      
      if (req.path.includes('/api/courses')) {
        console.log('📊 API: User searched courses');
      }
      
      if (req.path.includes('/api/subscribe')) {
        console.log('📊 API: Subscription event');
      }
    });
    
    next();
  };
}

// API dashboard routes
export function apiDashboardRoutes(app: any) {
  // API status endpoint
  app.get('/api/api-system/status', (req: Request, res: Response) => {
    try {
      const status = api.getStatus();
      res.json({
        success: true,
        data: status
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to get API system status'
      });
    }
  });

  // Force improvement cycle (for testing)
  app.post('/api/api-system/trigger-cycle', async (req: Request, res: Response) => {
    try {
      await api.forceImprovementCycle();
      res.json({
        success: true,
        message: 'Improvement cycle triggered'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to trigger improvement cycle'
      });
    }
  });
}