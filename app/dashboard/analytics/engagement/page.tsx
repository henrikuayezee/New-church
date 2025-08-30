'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { MemberEngagementMetrics, ApiResponse } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/use-toast';
import {
  ArrowLeft,
  Search,
  Target,
  TrendingUp,
  TrendingDown,
  Users,
  Clock,
  Award,
  AlertTriangle,
  Filter,
  Download,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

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

export default function EngagementAnalyticsPage() {
  const { data: session } = useSession();
  const [engagementData, setEngagementData] = useState<{
    members: MemberEngagementMetrics[];
    summary: any;
    insights: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('engagement_score');
  const [sortOrder, setSortOrder] = useState<string>('desc');

  const hasAnalyticsPermissions = session?.user?.permissions?.includes('all') ||
                                  session?.user?.permissions?.includes('view_analytics') ||
                                  session?.user?.permissions?.includes('view_dashboard');

  const fetchEngagementData = async () => {
    if (!hasAnalyticsPermissions) return;

    try {
      setLoading(true);

      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        status: statusFilter,
        sortBy,
        sortOrder,
        limit: '100'
      });

      const response = await fetch(`/api/analytics/engagement?${params}`);
      const data: ApiResponse<any> = await response.json();

      if (data.success) {
        setEngagementData(data.data);
      } else {
        throw new Error(data.error || 'Failed to fetch engagement data');
      }

    } catch (error) {
      console.error('Fetch engagement data error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load engagement data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEngagementData();
  }, [dateRange, statusFilter, sortBy, sortOrder, hasAnalyticsPermissions]);

  const filteredMembers = useMemo(() => {
    if (!engagementData) return [];
    
    return engagementData.members.filter(member =>
      member.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.membershipNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.group.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [engagementData, searchTerm]);

  const getEngagementStatusColor = (status: string) => {
    return ENGAGEMENT_COLORS[status as keyof typeof ENGAGEMENT_COLORS] || '#6B7280';
  };

  const getEngagementStatusLabel = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'highly_engaged':
        return <Award className="h-4 w-4" />;
      case 'moderately_engaged':
        return <TrendingUp className="h-4 w-4" />;
      case 'at_risk':
        return <AlertTriangle className="h-4 w-4" />;
      case 'inactive':
        return <TrendingDown className="h-4 w-4" />;
      default:
        return <Users className="h-4 w-4" />;
    }
  };

  const formatLastAttendance = (dateString: string | null) => {
    if (!dateString) return 'Never';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!engagementData) return [];
    
    return Object.entries(engagementData.summary).map(([key, value]) => {
      if (!key.includes('engaged') && key !== 'atRisk' && key !== 'inactive') return null;
      
      const status = key === 'atRisk' ? 'at_risk' : 
                    key === 'inactive' ? 'inactive' :
                    key.replace(/([A-Z])/g, '_$1').toLowerCase();
      
      return {
        name: getEngagementStatusLabel(status),
        value: value as number,
        color: getEngagementStatusColor(status)
      };
    }).filter(Boolean);
  }, [engagementData]);

  if (!hasAnalyticsPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access engagement analytics.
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
        <div className="flex items-center gap-4">
          <Link href="/dashboard/analytics">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Analytics
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Member Engagement</h1>
            <p className="text-muted-foreground">
              Detailed analysis of member participation and engagement levels
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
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
            
            <div className="grid grid-cols-2 gap-4 min-w-[400px]">
              <div>
                <label className="text-sm font-medium mb-2 block">Status Filter</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="highly_engaged">Highly Engaged</SelectItem>
                    <SelectItem value="moderately_engaged">Moderately Engaged</SelectItem>
                    <SelectItem value="at_risk">At Risk</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Sort By</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="engagement_score">Engagement Score</SelectItem>
                    <SelectItem value="attendance_rate">Attendance Rate</SelectItem>
                    <SelectItem value="name">Name</SelectItem>
                    <SelectItem value="last_attendance">Last Attendance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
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
                <div className="text-2xl font-bold">
                  {engagementData?.summary.totalMembers || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active members tracked
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Attendance</CardTitle>
            <Target className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">
                  {engagementData?.summary.averageAttendanceRate || 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Across all members
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Engagement</CardTitle>
            <Award className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">
                  {engagementData?.summary.averageEngagementScore || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Out of 100 points
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Need Attention</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-yellow-600">
                  {(engagementData?.summary.atRisk || 0) + (engagementData?.summary.inactive || 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  At risk + inactive
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Engagement Distribution Chart */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Engagement Distribution</CardTitle>
            <CardDescription>
              Breakdown of members by engagement level
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[250px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number, name: string) => [value, 'Members']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Member List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Member Details</CardTitle>
                <CardDescription>
                  Individual member engagement metrics
                </CardDescription>
              </div>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search members..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 w-[250px]"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Attendance</TableHead>
                    <TableHead>Streak</TableHead>
                    <TableHead>Last Seen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 10 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-[100px]" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[60px]" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[40px]" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      </TableRow>
                    ))
                  ) : filteredMembers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <div className="flex flex-col items-center gap-2">
                          <Users className="h-8 w-8 text-muted-foreground" />
                          <p className="text-muted-foreground">
                            {engagementData?.members.length === 0 ? 'No member data available' : 'No members match your search'}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredMembers.map((member) => (
                      <TableRow key={member.memberId}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{member.memberName}</div>
                            <div className="text-sm text-muted-foreground">
                              {member.membershipNumber && `#${member.membershipNumber} • `}
                              {member.group}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline"
                            style={{ 
                              borderColor: getEngagementStatusColor(member.status),
                              color: getEngagementStatusColor(member.status)
                            }}
                          >
                            {getStatusIcon(member.status)}
                            <span className="ml-1">{getEngagementStatusLabel(member.status)}</span>
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-center">
                            <div className="font-medium">{member.engagementScore}</div>
                            <div className="text-xs text-muted-foreground">/100</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-center">
                            <div className="font-medium">{member.attendanceRate}%</div>
                            <div className="text-xs text-muted-foreground">
                              {member.attendedSessions}/{member.totalSessions}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            {member.streakCount > 0 && (
                              <Award className="h-3 w-3 text-yellow-500" />
                            )}
                            {member.streakCount}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm">
                            <Clock className="h-3 w-3" />
                            {formatLastAttendance(member.lastAttendance)}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      {engagementData?.insights && engagementData.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Insights & Recommendations</CardTitle>
            <CardDescription>
              AI-generated insights based on engagement patterns
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {engagementData.insights.map((insight, index) => (
                <div 
                  key={index}
                  className={`p-4 rounded-lg border-l-4 ${
                    insight.type === 'positive' ? 'border-green-500 bg-green-50' :
                    insight.type === 'negative' ? 'border-red-500 bg-red-50' :
                    'border-blue-500 bg-blue-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-1 rounded ${
                      insight.type === 'positive' ? 'bg-green-100' :
                      insight.type === 'negative' ? 'bg-red-100' :
                      'bg-blue-100'
                    }`}>
                      {insight.type === 'positive' ? 
                        <TrendingUp className="h-4 w-4 text-green-600" /> :
                        insight.type === 'negative' ?
                        <TrendingDown className="h-4 w-4 text-red-600" /> :
                        <Target className="h-4 w-4 text-blue-600" />
                      }
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{insight.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        {insight.description}
                      </p>
                      {insight.recommendation && (
                        <p className="text-sm font-medium mt-2">
                          💡 {insight.recommendation}
                        </p>
                      )}
                    </div>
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