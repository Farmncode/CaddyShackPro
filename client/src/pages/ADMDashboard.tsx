import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle, Clock, TrendingUp, Activity, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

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

interface Metrics {
  errorRate: number;
  latencyP95: number;
  activeUsers: number;
  requestsPerMinute: number;
}

export default function ADMDashboard() {
  const { data: status } = useQuery<ADMStatus>({
    queryKey: ['/api/adm/status'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const { data: health } = useQuery<HealthStatus>({
    queryKey: ['/api/adm/health'],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const { data: metrics } = useQuery<Metrics>({
    queryKey: ['/api/adm/metrics'],
    refetchInterval: 5000,
  });

  if (!status) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading ADM Dashboard...</div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'degraded': return 'text-yellow-600';
      case 'unhealthy': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'SEV0': return 'destructive';
      case 'SEV1': return 'destructive';
      case 'SEV2': return 'default';
      case 'SEV3': return 'secondary';
      case 'SEV4': return 'outline';
      default: return 'outline';
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="adm-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">🤖 AI Debugging Machine</h1>
          <p className="text-muted-foreground">24/7 Autonomous System Monitoring</p>
        </div>
        <div className="flex items-center space-x-2">
          {status.isRunning ? (
            <Badge variant="default" className="bg-green-600">
              <Activity className="w-3 h-3 mr-1" />
              ACTIVE
            </Badge>
          ) : (
            <Badge variant="destructive">
              <AlertCircle className="w-3 h-3 mr-1" />
              STOPPED
            </Badge>
          )}
          <Badge variant="outline">{status.mode.toUpperCase()}</Badge>
        </div>
      </div>

      {/* Key Metrics */}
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
              {health?.checks.filter(c => c.status === 'pass').length || 0} of {health?.checks.length || 0} checks passing
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Issues</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{status.activeIssues.length}</div>
            <p className="text-xs text-muted-foreground">
              {status.activeIssues.filter(i => i.severity.startsWith('SEV0') || i.severity.startsWith('SEV1')).length} critical
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Applied Fixes</CardTitle>
            <Zap className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{status.appliedFixes.length}</div>
            <p className="text-xs text-muted-foreground">
              Auto-remediation active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Uptime</CardTitle>
            <Clock className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.floor(status.uptime / 3600)}h {Math.floor((status.uptime % 3600) / 60)}m
            </div>
            <p className="text-xs text-muted-foreground">
              Running smoothly
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      {metrics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Performance Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Error Rate</p>
                <p className="text-2xl font-bold">{(metrics.errorRate * 100).toFixed(2)}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">P95 Latency</p>
                <p className="text-2xl font-bold">{metrics.latencyP95}ms</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Active Users</p>
                <p className="text-2xl font-bold">{metrics.activeUsers}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Requests/min</p>
                <p className="text-2xl font-bold">{Math.round(metrics.requestsPerMinute)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Issues */}
      {status.activeIssues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertCircle className="w-5 h-5 mr-2 text-red-600" />
              Active Issues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {status.activeIssues.map((issue) => (
                <div key={issue.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <Badge variant={getSeverityColor(issue.severity)}>{issue.severity}</Badge>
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
      {status.appliedFixes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Zap className="w-5 h-5 mr-2 text-blue-600" />
              Applied Fixes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {status.appliedFixes.map((fix) => (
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
          </CardContent>
        </Card>
      )}

      {/* Health Checks */}
      {health && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Health Checks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {health.checks.map((check) => (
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
    </div>
  );
}