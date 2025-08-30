'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { 
  AttendanceStats, 
  MemberEngagementMetrics, 
  AttendanceTrend,
  Member,
  AttendanceSession,
  ApiResponse 
} from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';
import {
  Users,
  Calendar,
  TrendingUp,
  TrendingDown,
  Target,
  CheckCircle,
  AlertTriangle,
  BarChart3,
  Plus,
  Clock,
  Award,
  ArrowRight,
  Activity,
  UserCheck,
  CalendarDays,
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface DashboardStats {
  totalMembers: number;
  activeMembers: number;
  todayAttendance: {
    present: number;
    total: number;
    sessions: number;
  };
  weeklyStats: AttendanceStats;
  recentSessions: AttendanceSession[];
  topEngagedMembers: MemberEngagementMetrics[];
  trends: AttendanceTrend[];
}

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444'];

export default function DashboardPage() {
  const { data: session } = useSession();
  const [dashboardData, setDashboardData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const hasViewPermissions = session?.user?.permissions?.includes('all') ||
                            session?.user?.permissions?.includes('view_dashboard');

  const hasMarkPermissions = session?.user?.permissions?.includes('all') ||
                            session?.user?.permissions?.includes('mark_attendance');

  const hasAnalyticsPermissions = session?.user?.permissions?.includes('all') ||
                                  session?.user?.permissions?.includes('view_analytics');

  const fetchDashboardData = async () => {
    if (!hasViewPermissions) return;

    try {
      setLoading(true);

      const today = new Date().toISOString().split('T')[0];
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Fetch all required data in parallel
      const [
        membersResponse,
        weeklyStatsResponse,
        recentSessionsResponse,
        trendsResponse,
        engagementResponse,
        todaySessionsResponse
      ] = await Promise.all([
        fetch('/api/members'),
        fetch(`/api/attendance/stats?startDate=${weekAgo}&endDate=${today}`),
        fetch('/api/attendance/sessions?limit=5'),
        fetch(`/api/analytics/trends?startDate=${weekAgo}&endDate=${today}&granularity=daily`),
        fetch(`/api/analytics/engagement?startDate=${weekAgo}&endDate=${today}&limit=5&sortBy=engagement_score&sortOrder=desc`),
        fetch(`/api/attendance/sessions?startDate=${today}&endDate=${today}`)
      ]);

      const [
        membersData,
        weeklyStatsData,
        recentSessionsData,
        trendsData,
        engagementData,
        todaySessionsData
      ] = await Promise.all([
        membersResponse.json() as Promise<ApiResponse<Member[]>>,
        weeklyStatsResponse.json() as Promise<ApiResponse<AttendanceStats>>,
        recentSessionsResponse.json() as Promise<ApiResponse<any>>,
        trendsResponse.json() as Promise<ApiResponse<any>>,
        engagementResponse.json() as Promise<ApiResponse<any>>,
        todaySessionsResponse.json() as Promise<ApiResponse<any>>
      ]);

      // Process data
      const members = membersData.success ? membersData.data || [] : [];
      const totalMembers = members.length;
      const activeMembers = members.filter(m => m.status === 'active').length;

      const todaySessions = todaySessionsData.success ? todaySessionsData.data?.sessions || [] : [];
      const todayAttendance = {
        present: todaySessions.reduce((sum: number, session: any) => sum + (session.presentCount || 0), 0),
        total: todaySessions.reduce((sum: number, session: any) => sum + (session.totalCount || 0), 0),
        sessions: todaySessions.length
      };

      setDashboardData({
        totalMembers,
        activeMembers,
        todayAttendance,
        weeklyStats: weeklyStatsData.success ? weeklyStatsData.data : {
          totalMembers: 0,
          totalPresent: 0,
          totalAbsent: 0,
          totalExcused: 0,
          attendanceRate: 0,
          byGroup: []
        },
        recentSessions: recentSessionsData.success ? recentSessionsData.data?.sessions || [] : [],
        topEngagedMembers: engagementData.success ? engagementData.data?.members || [] : [],
        trends: trendsData.success ? trendsData.data?.trends || [] : []
      });

    } catch (error) {
      console.error('Fetch dashboard data error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [hasViewPermissions]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const getQuickActions = () => [
    {
      title: 'Mark Attendance',
      description: 'Record attendance for today\'s service',
      icon: UserCheck,
      href: '/dashboard/attendance/mark',
      color: 'bg-green-500',
      disabled: !hasMarkPermissions
    },
    {
      title: 'New Session',
      description: 'Create a new attendance session',
      icon: Plus,
      href: '/dashboard/attendance',
      color: 'bg-blue-500',
      disabled: !hasMarkPermissions
    },
    {
      title: 'View Analytics',
      description: 'Explore attendance trends and insights',
      icon: BarChart3,
      href: '/dashboard/analytics',
      color: 'bg-purple-500',
      disabled: !hasAnalyticsPermissions
    },
    {
      title: 'Manage Members',
      description: 'Add or update member information',
      icon: Users,
      href: '/dashboard/members',
      color: 'bg-orange-500',
      disabled: false
    }
  ];

  const getRecentActivityItems = () => {
    if (!dashboardData) return [];

    const activities = [];

    // Add recent sessions
    dashboardData.recentSessions.slice(0, 3).forEach(session => {
      activities.push({
        id: `session-${session.id}`,
        type: 'session',
        title: `${session.sessionName} completed`,
        description: `${session.presentCount} of ${session.totalCount} members attended`,
        time: new Date(session.createdDate).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        date: formatDate(session.date),
        icon: Calendar,
        color: 'text-blue-600'
      });
    });

    return activities.sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    ).slice(0, 5);
  };

  if (!hasViewPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access the dashboard.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            Welcome back, {session?.user?.fullName?.split(' ')[0] || 'User'}! 👋
          </h1>
          <p className="text-muted-foreground">
            Here's what's happening with your church attendance today
          </p>
        </div>
        <div className="text-sm text-muted-foreground">
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{dashboardData?.totalMembers || 0}</div>
                <p className="text-xs text-muted-foreground">
                  {dashboardData?.activeMembers || 0} active
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Attendance</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">
                  {dashboardData?.todayAttendance.present || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  {dashboardData?.todayAttendance.sessions || 0} session(s) today
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Average</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">
                  {Math.round(dashboardData?.weeklyStats.attendanceRate || 0)}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Last 7 days
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Engagement</CardTitle>
            <Target className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-purple-600">
                  {dashboardData?.topEngagedMembers.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Highly engaged
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Attendance Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Weekly Attendance Trend
              </span>
              {hasAnalyticsPermissions && (
                <Link href="/dashboard/analytics">
                  <Button variant="outline" size="sm">
                    View Details <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              )}
            </CardTitle>
            <CardDescription>
              Daily attendance over the last 7 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[200px] w-full" />
            ) : dashboardData?.trends.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={dashboardData.trends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(value) => formatDate(value)}
                    fontSize={12}
                  />
                  <YAxis 
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    fontSize={12}
                  />
                  <Tooltip 
                    labelFormatter={(value) => formatDate(value)}
                    formatter={(value: number) => [`${value}%`, 'Attendance Rate']}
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
              <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                No attendance data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Engaged Members */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Top Engaged Members
              </span>
              {hasAnalyticsPermissions && (
                <Link href="/dashboard/analytics/engagement">
                  <Button variant="outline" size="sm">
                    View All <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              )}
            </CardTitle>
            <CardDescription>
              Members with highest engagement scores
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center space-x-4">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-[200px]" />
                      <Skeleton className="h-3 w-[100px]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : dashboardData?.topEngagedMembers.length ? (
              <div className="space-y-3">
                {dashboardData.topEngagedMembers.map((member, index) => (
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
                    <Badge variant="outline" className="text-xs">
                      {member.engagementScore}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                No engagement data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick Actions */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks to get you started
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {getQuickActions().map((action) => {
                const IconComponent = action.icon;
                return (
                  <Link key={action.title} href={action.href}>
                    <Button
                      variant="outline"
                      className="w-full h-auto p-4 justify-start"
                      disabled={action.disabled}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${action.color} text-white`}>
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium">{action.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {action.description}
                          </div>
                        </div>
                      </div>
                    </Button>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>
              Latest attendance sessions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-[60px]" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {getRecentActivityItems().length > 0 ? (
                  getRecentActivityItems().map((activity) => {
                    const IconComponent = activity.icon;
                    return (
                      <div key={activity.id} className="flex items-start space-x-3">
                        <div className={`p-1 rounded ${activity.color}`}>
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium">{activity.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {activity.description}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{activity.date}</span>
                            <span>•</span>
                            <span>{activity.time}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    No recent activity
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Status Banner */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <div>
                <p className="text-sm font-medium">System Status: All Systems Operational</p>
                <p className="text-xs text-muted-foreground">
                  Last updated: {new Date().toLocaleTimeString()}
                </p>
              </div>
            </div>
            <Link href="/dashboard/analytics">
              <Button size="sm">
                View Full Analytics
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}