'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { AttendanceSession, AttendanceSessionListResponse, ApiResponse, AttendanceStats } from '@/types';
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
  Plus,
  Search,
  Calendar,
  Users,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { CreateAttendanceSessionDialog } from '@/components/attendance/create-session-dialog';

export default function AttendancePage() {
  const { data: session } = useSession();
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [totalSessions, setTotalSessions] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const hasMarkPermissions = session?.user?.permissions?.includes('all') ||
                            session?.user?.permissions?.includes('mark_attendance');
  const hasViewPermissions = hasMarkPermissions ||
                            session?.user?.permissions?.includes('view_dashboard');

  const fetchSessions = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
      });
      
      if (dateFilter) {
        const startDate = dateFilter;
        const endDate = dateFilter;
        params.append('startDate', startDate);
        params.append('endDate', endDate);
      }

      const response = await fetch(`/api/attendance/sessions?${params}`);
      const data: ApiResponse<AttendanceSessionListResponse> = await response.json();

      if (data.success && data.data) {
        setSessions(data.data.sessions);
        setTotalSessions(data.data.total);
      } else {
        toast({
          title: 'Error',
          description: data.error || 'Failed to fetch attendance sessions',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch attendance sessions',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      
      // Get stats for the last 30 days
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const params = new URLSearchParams({
        startDate,
        endDate,
      });

      const response = await fetch(`/api/attendance/stats?${params}`);
      const data: ApiResponse<AttendanceStats> = await response.json();

      if (data.success && data.data) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch attendance stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (hasViewPermissions) {
      fetchSessions();
      fetchStats();
    }
  }, [currentPage, dateFilter, hasViewPermissions]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getAttendanceRate = (session: AttendanceSession) => {
    if (session.totalCount === 0) return 0;
    return Math.round((session.presentCount / session.totalCount) * 100);
  };

  const filteredSessions = sessions.filter(session =>
    session.sessionName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    session.group?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!hasViewPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access attendance management.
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
          <h1 className="text-3xl font-bold">Attendance Tracking</h1>
          <p className="text-muted-foreground">
            Track and manage church attendance sessions
          </p>
        </div>
        <div className="flex gap-2">
          {hasMarkPermissions && (
            <>
              <Button onClick={() => setShowCreateDialog(true)} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                New Session
              </Button>
              <Link href="/dashboard/attendance/mark">
                <Button>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark Attendance
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSessions}</div>
            <p className="text-xs text-muted-foreground">
              All time sessions
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Attendance</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {stats ? Math.round(stats.attendanceRate) : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Last 30 days
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present Today</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {stats ? stats.totalPresent : 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Members present
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {stats ? stats.totalMembers : 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Tracked members
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search sessions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full sm:w-[180px]"
            />
            
            <Button 
              variant="outline" 
              onClick={() => {
                setDateFilter('');
                setSearchTerm('');
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Sessions Table */}
      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Created</TableHead>
                  {hasMarkPermissions && (
                    <TableHead className="text-right">Actions</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-[60px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      {hasMarkPermissions && (
                        <TableCell><Skeleton className="h-8 w-[100px]" /></TableCell>
                      )}
                    </TableRow>
                  ))
                ) : filteredSessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={hasMarkPermissions ? 7 : 6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Calendar className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">No attendance sessions found</p>
                        {hasMarkPermissions && (
                          <Button onClick={() => setShowCreateDialog(true)} variant="outline">
                            Create your first session
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSessions.map((session) => (
                    <TableRow key={session.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{session.sessionName}</div>
                          <div className="text-sm text-muted-foreground">
                            ID: {session.id}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatDate(session.date)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {session.group ? (
                          <Badge variant="outline">
                            {session.group}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">All Groups</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <CheckCircle className="h-3 w-3 text-green-600" />
                          {session.presentCount}
                          <XCircle className="h-3 w-3 text-red-600 ml-2" />
                          {session.absentCount}
                          <AlertTriangle className="h-3 w-3 text-yellow-600 ml-2" />
                          {session.excusedCount}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {session.totalCount} total
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={getAttendanceRate(session) >= 80 ? 'success' : 
                                   getAttendanceRate(session) >= 60 ? 'default' : 'destructive'}
                        >
                          {getAttendanceRate(session)}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {formatDate(session.createdDate)}
                        </div>
                      </TableCell>
                      {hasMarkPermissions && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/dashboard/attendance/mark?session=${session.id}`}>
                              <Button variant="outline" size="sm">
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Mark
                              </Button>
                            </Link>
                            <Link href={`/dashboard/attendance/view/${session.id}`}>
                              <Button variant="outline" size="sm">
                                <BarChart3 className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </Link>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create Session Dialog */}
      <CreateAttendanceSessionDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSessionCreated={fetchSessions}
      />
    </div>
  );
}