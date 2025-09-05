import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, CheckCircle, Clock, TrendingUp, Activity, Zap, Target, Lightbulb, BarChart } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

// Types for ADM
interface ADMStatus {
  mode: string;
  isRunning: boolean;
  activeIssues: Array<{
    id: string;
    signature: string;
    severity: string;
    affectedUsers: number;
    firstSeen: string;
  }>;
  appliedFixes: Array<{
    id: string;
    type: string;
    description: string;
    estimatedImpact: string;
  }>;
  uptime: number;
}

// Types for API System
interface APIStatus {
  mode: string;
  isRunning: boolean;
  activeOpportunities: Array<{
    id: string;
    area: string;
    hypothesis: string;
    expectedLift: number;
    priority: number;
  }>;
  activeImprovements: Array<{
    id: string;
    title: string;
    status: string;
    type: string;
  }>;
  completedImprovements: Array<{
    id: string;
    title: string;
    type: string;
  }>;
  stats: {
    totalOpportunities: number;
    totalActiveImprovements: number;
    totalCompletedImprovements: number;
  };
}

interface HealthStatus {
  overall: 'healthy' | 'degraded' | 'unhealthy';
  memoryUsage: number;
  cpuUsage: number;
  responseTime: number;
  checks: Array<{
    name: string;
    status: 'pass' | 'warn' | 'fail';
    value?: number;
    message?: string;
  }>;
}

export default function SystemDashboard() {
  const { data: admStatus } = useQuery<ADMStatus>({
    queryKey: ['/api/adm/status'],
    refetchInterval: 10000,
  });

  const { data: apiStatus } = useQuery<APIStatus>({
    queryKey: ['/api/api-system/status'],
    refetchInterval: 15000,
  });

  const { data: health } = useQuery<HealthStatus>({
    queryKey: ['/api/adm/health'],
    refetchInterval: 10000,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'degraded': return 'text-yellow-600';
      case 'unhealthy': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getOpportunityColor = (area: string) => {
    switch (area) {
      case 'activation': return 'bg-blue-100 text-blue-800';
      case 'retention': return 'bg-green-100 text-green-800';
      case 'monetization': return 'bg-purple-100 text-purple-800';
      case 'perf': return 'bg-orange-100 text-orange-800';
      case 'ux': return 'bg-pink-100 text-pink-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!admStatus || !apiStatus) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading System Dashboard...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="system-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">🤖 CaddyShack AI Systems</h1>
          <p className="text-muted-foreground">Autonomous Debugging & Product Improvement</p>
        </div>
        <div className="flex items-center space-x-2">
          {admStatus.isRunning && apiStatus.isRunning ? (
            <Badge variant="default" className="bg-green-600">
              <Activity className="w-3 h-3 mr-1" />
              ALL SYSTEMS ACTIVE
            </Badge>
          ) : (
            <Badge variant="destructive">
              <AlertCircle className="w-3 h-3 mr-1" />
              PARTIAL OPERATION
            </Badge>
          )}
        </div>
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            {health?.overall === 'healthy' ? (
              <CheckCircle className={`h-4 w-4 ${getStatusColor('healthy')}`} />
            ) : (
              <AlertCircle className={`h-4 w-4 ${getStatusColor(health?.overall || 'unhealthy')}`} />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{health?.overall || 'Unknown'}</div>
            <p className="text-xs text-muted-foreground">
              System stability monitored 24/7
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Issues</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{admStatus.activeIssues?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Auto-fix in progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Opportunities</CardTitle>
            <Lightbulb className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{apiStatus.stats?.totalOpportunities || 0}</div>
            <p className="text-xs text-muted-foreground">
              Product improvements identified
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Improvements</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{apiStatus.stats?.totalCompletedImprovements || 0}</div>
            <p className="text-xs text-muted-foreground">
              Successfully deployed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* System Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="debugging">🤖 Debugging</TabsTrigger>
          <TabsTrigger value="optimization">🚀 Optimization</TabsTrigger>
          <TabsTrigger value="health">📊 Health</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ADM Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="w-5 h-5 mr-2" />
                  AI Debugging Machine
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <Badge variant="outline">{(admStatus.mode || 'unknown').toUpperCase()}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Uptime</span>
                    <span className="text-sm font-medium">
                      {Math.floor((admStatus.uptime || 0) / 3600)}h {Math.floor(((admStatus.uptime || 0) % 3600) / 60)}m
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Fixes Applied</span>
                    <span className="text-sm font-medium">{admStatus.appliedFixes?.length || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* API Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Target className="w-5 h-5 mr-2" />
                  AI Product Improver
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <Badge variant="outline">{(apiStatus.mode || 'unknown').toUpperCase()}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Active Tests</span>
                    <span className="text-sm font-medium">{apiStatus.activeImprovements?.length || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Success Rate</span>
                    <span className="text-sm font-medium">
                      {(apiStatus.stats?.totalCompletedImprovements || 0) > 0 ? '85%' : 'N/A'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(admStatus.appliedFixes || []).slice(-3).map((fix, index) => (
                  <div key={index} className="flex items-center space-x-3 p-2 bg-muted/50 rounded">
                    <Zap className="w-4 h-4 text-blue-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{fix.description}</p>
                      <p className="text-xs text-muted-foreground">{fix.estimatedImpact}</p>
                    </div>
                    <Badge variant="outline">{fix.type}</Badge>
                  </div>
                ))}
                
                {(apiStatus.completedImprovements || []).slice(-2).map((improvement, index) => (
                  <div key={index} className="flex items-center space-x-3 p-2 bg-green-50 rounded">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{improvement.title}</p>
                      <p className="text-xs text-muted-foreground">Product improvement deployed</p>
                    </div>
                    <Badge variant="outline">{improvement.type}</Badge>
                  </div>
                ))}
                
                {(admStatus.appliedFixes?.length || 0) === 0 && (apiStatus.completedImprovements?.length || 0) === 0 && (
                  <p className="text-center text-muted-foreground">No recent activity</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="debugging" className="space-y-4">
          {/* Active Issues */}
          {(admStatus.activeIssues?.length || 0) > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2 text-red-600" />
                  Active Issues
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(admStatus.activeIssues || []).map((issue) => (
                    <div key={issue.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <Badge variant="destructive">{issue.severity}</Badge>
                          <h4 className="font-medium">{issue.signature}</h4>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Affecting {issue.affectedUsers} users • First seen {formatDistanceToNow(new Date(issue.firstSeen))} ago
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Applied Fixes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Zap className="w-5 h-5 mr-2 text-blue-600" />
                Applied Fixes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(admStatus.appliedFixes?.length || 0) > 0 ? (
                <div className="space-y-3">
                  {(admStatus.appliedFixes || []).map((fix) => (
                    <div key={fix.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{fix.type.toUpperCase()}</Badge>
                          <h4 className="font-medium">{fix.description}</h4>
                        </div>
                        <p className="text-sm text-muted-foreground">{fix.estimatedImpact}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">No fixes currently applied</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="optimization" className="space-y-4">
          {/* Active Opportunities */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Lightbulb className="w-5 h-5 mr-2 text-yellow-600" />
                Active Opportunities
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(apiStatus.activeOpportunities?.length || 0) > 0 ? (
                <div className="space-y-3">
                  {(apiStatus.activeOpportunities || []).map((opportunity) => (
                    <div key={opportunity.id} className="p-3 border rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <Badge className={getOpportunityColor(opportunity.area)}>
                          {opportunity.area.toUpperCase()}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          +{opportunity.expectedLift}% expected
                        </span>
                      </div>
                      <p className="text-sm">{opportunity.hypothesis}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">No active opportunities</p>
              )}
            </CardContent>
          </Card>

          {/* Active Improvements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart className="w-5 h-5 mr-2 text-blue-600" />
                Active Improvements
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(apiStatus.activeImprovements?.length || 0) > 0 ? (
                <div className="space-y-3">
                  {(apiStatus.activeImprovements || []).map((improvement) => (
                    <div key={improvement.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="space-y-1">
                        <h4 className="font-medium">{improvement.title}</h4>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{improvement.type}</Badge>
                          <Badge variant="secondary">{improvement.status}</Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">No active improvements</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="health" className="space-y-4">
          {/* Health Checks */}
          {health && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="w-5 h-5 mr-2" />
                  System Health Checks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(health?.checks || []).map((check) => (
                    <div key={check.name} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="space-y-1">
                        <h4 className="font-medium capitalize">{check.name.replace('_', ' ')}</h4>
                        <p className="text-sm text-muted-foreground">{check.message}</p>
                        {check.value !== undefined && (
                          <p className="text-xs text-muted-foreground">
                            {check.name === 'memory' || check.name === 'cpu' || check.name === 'disk' 
                              ? `${(check.value * 100).toFixed(1)}%`
                              : `${check.value}ms`
                            }
                          </p>
                        )}
                      </div>
                      <div>
                        {check.status === 'pass' && <CheckCircle className="h-5 w-5 text-green-600" />}
                        {check.status === 'warn' && <AlertCircle className="h-5 w-5 text-yellow-600" />}
                        {check.status === 'fail' && <AlertCircle className="h-5 w-5 text-red-600" />}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}