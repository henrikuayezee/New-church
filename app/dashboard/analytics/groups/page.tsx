'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { GroupAnalytics, ApiResponse } from '@/types';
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
  Users,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Award,
  AlertTriangle,
  Calendar,
  Target,
  Download,
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const DEFAULT_DATE_RANGE = {
  startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0]
};

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'];

export default function GroupAnalyticsPage() {
  const { data: session } = useSession();
  const [groupsData, setGroupsData] = useState<{
    groups: GroupAnalytics[];
    summary: any;
    insights: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<GroupAnalytics | null>(null);

  const hasAnalyticsPermissions = session?.user?.permissions?.includes('all') ||
                                  session?.user?.permissions?.includes('view_analytics') ||
                                  session?.user?.permissions?.includes('view_dashboard');

  const fetchGroupsData = async () => {
    if (!hasAnalyticsPermissions) return;

    try {
      setLoading(true);

      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        includeDetails: 'true'
      });

      const response = await fetch(`/api/analytics/groups?${params}`);
      const data: ApiResponse<any> = await response.json();

      if (data.success) {
        setGroupsData(data.data);
      } else {
        throw new Error(data.error || 'Failed to fetch groups data');
      }

    } catch (error) {
      console.error('Fetch groups data error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load groups data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupsData();
  }, [dateRange, hasAnalyticsPermissions]);

  const filteredGroups = useMemo(() => {
    if (!groupsData) return [];
    
    return groupsData.groups.filter(group =>
      group.groupName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [groupsData, searchTerm]);

  const getPerformanceLevel = (attendanceRate: number) => {
    if (attendanceRate >= 75) return { level: 'excellent', color: '#10B981', label: 'Excellent' };
    if (attendanceRate >= 60) return { level: 'good', color: '#3B82F6', label: 'Good' };
    if (attendanceRate >= 40) return { level: 'fair', color: '#F59E0B', label: 'Fair' };
    return { level: 'needs_attention', color: '#EF4444', label: 'Needs Attention' };
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Prepare chart data
  const attendanceComparisonData = useMemo(() => {
    if (!groupsData) return [];
    
    return groupsData.groups.map((group, index) => ({
      name: group.groupName.length > 15 ? group.groupName.substring(0, 15) + '...' : group.groupName,
      fullName: group.groupName,
      attendanceRate: group.averageAttendanceRate,
      totalMembers: group.totalMembers,
      activeMembers: group.activeMembers,
      color: COLORS[index % COLORS.length]
    }));
  }, [groupsData]);

  const memberDistributionData = useMemo(() => {
    if (!groupsData) return [];
    
    return groupsData.groups.map((group, index) => ({
      name: group.groupName,
      value: group.totalMembers,
      fill: COLORS[index % COLORS.length]
    }));
  }, [groupsData]);

  if (!hasAnalyticsPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access group analytics.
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
            <h1 className="text-3xl font-bold">Group Analytics</h1>
            <p className="text-muted-foreground">
              Performance analysis and comparison across all groups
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
            
            <div className="min-w-[250px]">
              <label className="text-sm font-medium mb-2 block">Search Groups</label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search groups..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Groups</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {groupsData?.summary.totalGroups || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active groups
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Group Size</CardTitle>
            <Target className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">
                  {groupsData?.summary.averageGroupSize || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Members per group
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">
                  {groupsData?.summary.overallAttendanceRate || 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Across all groups
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Performer</CardTitle>
            <Award className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <>
                <div className="text-lg font-bold text-yellow-600 truncate">
                  {groupsData?.summary.mostEngagedGroup || 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  Highest attendance
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Attendance Comparison Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Attendance Rate Comparison</CardTitle>
            <CardDescription>
              Compare attendance rates across all groups
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={attendanceComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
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
                    formatter={(value: number, name: string, props: any) => [
                      name === 'attendanceRate' ? `${value}%` : value,
                      name === 'attendanceRate' ? 'Attendance Rate' : 
                      name === 'totalMembers' ? 'Total Members' :
                      name === 'activeMembers' ? 'Active Members' : name
                    ]}
                    labelFormatter={(label, payload) => {
                      if (payload && payload[0]) {
                        return payload[0].payload.fullName;
                      }
                      return label;
                    }}
                  />
                  <Bar 
                    dataKey="attendanceRate" 
                    fill="#3B82F6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Member Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Member Distribution</CardTitle>
            <CardDescription>
              How members are distributed across groups
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={memberDistributionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => 
                      percent > 5 ? `${(percent * 100).toFixed(0)}%` : ''
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {memberDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [value, 'Members']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Groups Table */}
      <Card>
        <CardHeader>
          <CardTitle>Group Performance Details</CardTitle>
          <CardDescription>
            Detailed metrics for each group
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Attendance Rate</TableHead>
                  <TableHead>Sessions</TableHead>
                  <TableHead>Best Session</TableHead>
                  <TableHead>Performance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[60px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-[80px]" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredGroups.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">
                          {groupsData?.groups.length === 0 ? 'No group data available' : 'No groups match your search'}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredGroups.map((group) => {
                    const performance = getPerformanceLevel(group.averageAttendanceRate);
                    
                    return (
                      <TableRow 
                        key={group.groupName}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => setSelectedGroup(group)}
                      >
                        <TableCell>
                          <div className="font-medium">{group.groupName}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-center">
                            <div className="font-medium">{group.totalMembers}</div>
                            <div className="text-xs text-muted-foreground">
                              {group.activeMembers} active
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-center">
                            <div className="font-medium">{group.averageAttendanceRate}%</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {group.totalSessions}
                        </TableCell>
                        <TableCell>
                          {group.bestAttendanceSession ? (
                            <div className="text-sm">
                              <div className="font-medium">
                                {group.bestAttendanceSession.attendanceRate}%
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {formatDate(group.bestAttendanceSession.date)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">No data</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline"
                            style={{ 
                              borderColor: performance.color,
                              color: performance.color
                            }}
                          >
                            {performance.label}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      {groupsData?.insights && groupsData.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Group Insights & Recommendations</CardTitle>
            <CardDescription>
              AI-generated insights based on group performance patterns
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {groupsData.insights.map((insight, index) => (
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
                        <BarChart3 className="h-4 w-4 text-blue-600" />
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

      {/* Selected Group Details Modal (simplified as card for now) */}
      {selectedGroup && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Group Details: {selectedGroup.groupName}</CardTitle>
                <CardDescription>
                  Detailed analysis for this specific group
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSelectedGroup(null)}
              >
                Close
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
              <div>
                <div className="text-2xl font-bold">{selectedGroup.totalMembers}</div>
                <div className="text-sm text-muted-foreground">Total Members</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600">{selectedGroup.activeMembers}</div>
                <div className="text-sm text-muted-foreground">Active Members</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{selectedGroup.averageAttendanceRate}%</div>
                <div className="text-sm text-muted-foreground">Avg Attendance</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">{selectedGroup.totalSessions}</div>
                <div className="text-sm text-muted-foreground">Total Sessions</div>
              </div>
            </div>

            {selectedGroup.trends.length > 0 && (
              <div>
                <h4 className="font-medium mb-4">Attendance Trend</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={selectedGroup.trends}>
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
                      labelFormatter={formatDate}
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
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}