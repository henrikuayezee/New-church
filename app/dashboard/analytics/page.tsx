'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { 
  AttendanceTrend, 
  MemberEngagementMetrics, 
  GroupAnalytics, 
  ApiResponse 
} from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';
import {
  BarChart3,
  Users,
  TrendingUp,
  TrendingDown,
  Calendar,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  Filter,
  Download,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface AnalyticsSummary {
  trends: AttendanceTrend[];
  engagement: {
    members: MemberEngagementMetrics[];
    summary: any;
  };
  groups: {
    groups: GroupAnalytics[];
    summary: any;
  };
}

const ENGAGEMENT_COLORS = {
  highly_engaged: '#10B981',
  moderately_engaged: '#3B82F6',
  at_risk: '#F59E0B',
  inactive: '#EF4444'
};

const DEFAULT_DATE_RANGE = {
  startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0]
};

export default function AnalyticsPage() {
  const { data: session } = useSession();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [refreshing, setRefreshing] = useState(false);

  const hasAnalyticsPermissions = session?.user?.permissions?.includes('all') ||
                                  session?.user?.permissions?.includes('view_analytics') ||
                                  session?.user?.permissions?.includes('view_dashboard');

  const fetchAnalytics = async () => {
    if (!hasAnalyticsPermissions) return;

    try {
      setLoading(true);

      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        granularity: 'daily'
      });

      if (selectedGroup) {
        params.append('groups', selectedGroup);
      }

      // Fetch trends data
      const [trendsResponse, engagementResponse, groupsResponse] = await Promise.all([
        fetch(`/api/analytics/trends?${params}`),
        fetch(`/api/analytics/engagement?${params}&limit=10`),
        fetch(`/api/analytics/groups?${params}`)
      ]);

      const [trendsData, engagementData, groupsData] = await Promise.all([
        trendsResponse.json() as Promise<ApiResponse<any>>,
        engagementResponse.json() as Promise<ApiResponse<any>>,
        groupsResponse.json() as Promise<ApiResponse<any>>
      ]);

      if (trendsData.success && engagementData.success && groupsData.success) {
        setAnalytics({
          trends: trendsData.data.trends || [],
          engagement: engagementData.data,
          groups: groupsData.data
        });
      } else {
        throw new Error('Failed to fetch analytics data');
      }

    } catch (error) {
      console.error('Fetch analytics error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load analytics data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, selectedGroup, hasAnalyticsPermissions]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnalytics();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getEngagementStatusColor = (status: string) => {
    return ENGAGEMENT_COLORS[status as keyof typeof ENGAGEMENT_COLORS] || '#6B7280';
  };

  const getEngagementStatusLabel = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (!hasAnalyticsPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access analytics.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Insights and trends for attendance and member engagement
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={handleRefresh}
            variant="outline"
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" disabled>
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Start Date</label>
                <Input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">End Date</label>
                <Input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
            </div>
            
            <div className="min-w-[200px]">
              <label className="text-sm font-medium mb-2 block">Filter by Group</label>
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger>
                  <SelectValue placeholder="All Groups" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Groups</SelectItem>
                  {analytics?.groups.groups.map((group) => (
                    <SelectItem key={group.groupName} value={group.groupName}>
                      {group.groupName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Attendance</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {analytics?.trends.length ? 
                    Math.round(analytics.trends.reduce((sum, t) => sum + t.attendanceRate, 0) / analytics.trends.length)
                    : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Last {Math.min(analytics?.trends.length || 0, 30)} sessions
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Highly Engaged</CardTitle>
            <Target className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">
                  {analytics?.engagement.summary.highlyEngaged || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active members
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">At Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-yellow-600">
                  {analytics?.engagement.summary.atRisk || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Members need attention
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Groups</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">
                  {analytics?.groups.summary.totalGroups || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active groups
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attendance Trends Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Attendance Trends
          </CardTitle>
          <CardDescription>
            Daily attendance rates over the selected period
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : analytics?.trends.length ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analytics.trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={formatDate}
                  fontSize={12}
                />
                <YAxis 
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  fontSize={12}
                />
                <Tooltip 
                  labelFormatter={(value) => formatDate(value)}
                  formatter={(value: number, name: string) => [
                    name === 'attendanceRate' ? `${value}%` : value,
                    name === 'attendanceRate' ? 'Attendance Rate' : 
                    name === 'presentCount' ? 'Present' :
                    name === 'totalAttendees' ? 'Total Attendees' : name
                  ]}
                />
                <Line 
                  type="monotone" 
                  dataKey="attendanceRate" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No attendance data available for the selected period
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two-column layout for engagement and groups */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Member Engagement */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Member Engagement
                </CardTitle>
                <CardDescription>
                  Top engaged members and overall status
                </CardDescription>
              </div>
              <Link href="/dashboard/analytics/engagement">
                <Button variant="outline" size="sm">
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-[200px]" />
                    <Skeleton className="h-3 w-[100px]" />
                  </div>
                </div>
              ))
            ) : (
              <>
                {/* Engagement Distribution */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  {Object.entries(analytics?.engagement.summary || {}).map(([key, value]) => {
                    if (!key.includes('engaged') && key !== 'atRisk' && key !== 'inactive') return null;
                    const status = key === 'atRisk' ? 'at_risk' : 
                                  key === 'inactive' ? 'inactive' :
                                  key.replace(/([A-Z])/g, '_$1').toLowerCase();
                    
                    return (
                      <div key={key} className="text-center">
                        <div 
                          className="text-xl font-bold mb-1"
                          style={{ color: getEngagementStatusColor(status) }}
                        >
                          {value as number}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {getEngagementStatusLabel(status)}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Top Engaged Members */}
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Most Engaged Members</h4>
                  {analytics?.engagement.members.slice(0, 5).map((member, index) => (
                    <div key={member.memberId} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              {index + 1}
                            </span>
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium">{member.memberName}</p>
                          <p className="text-xs text-muted-foreground">
                            {member.attendanceRate}% attendance
                          </p>
                        </div>
                      </div>
                      <Badge 
                        variant="outline"
                        style={{ 
                          borderColor: getEngagementStatusColor(member.status),
                          color: getEngagementStatusColor(member.status)
                        }}
                      >
                        {member.engagementScore}
                      </Badge>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Group Performance */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Group Performance
                </CardTitle>
                <CardDescription>
                  Attendance rates by group
                </CardDescription>
              </div>
              <Link href="/dashboard/analytics/groups">
                <Button variant="outline" size="sm">
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : analytics?.groups.groups.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.groups.groups.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="groupName" 
                    fontSize={12}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    fontSize={12}
                  />
                  <Tooltip 
                    formatter={(value: number) => [`${value}%`, 'Attendance Rate']}
                  />
                  <Bar 
                    dataKey="averageAttendanceRate" 
                    fill="#3B82F6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No group data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Access detailed analytics and generate reports
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Link href="/dashboard/analytics/trends">
              <Button variant="outline" className="w-full justify-start">
                <TrendingUp className="h-4 w-4 mr-2" />
                Detailed Trends
              </Button>
            </Link>
            <Link href="/dashboard/analytics/engagement">
              <Button variant="outline" className="w-full justify-start">
                <Target className="h-4 w-4 mr-2" />
                Member Engagement
              </Button>
            </Link>
            <Link href="/dashboard/analytics/groups">
              <Button variant="outline" className="w-full justify-start">
                <Users className="h-4 w-4 mr-2" />
                Group Analysis
              </Button>
            </Link>
            <Link href="/dashboard/analytics/reports">
              <Button variant="outline" className="w-full justify-start">
                <BarChart3 className="h-4 w-4 mr-2" />
                Generate Reports
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}