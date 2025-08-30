'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { AttendanceSession, AttendanceRecord, ApiResponse } from '@/types';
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
  Search,
  ArrowLeft,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Users,
  Calendar,
  Clock,
  BarChart3,
  Filter,
  Download,
  Edit,
} from 'lucide-react';

export default function ViewAttendanceSessionPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();
  const sessionId = params.id as string;

  const [attendanceSession, setAttendanceSession] = useState<AttendanceSession | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [groupFilter, setGroupFilter] = useState<string>('');

  const hasViewPermissions = session?.user?.permissions?.includes('all') ||
                            session?.user?.permissions?.includes('view_dashboard') ||
                            session?.user?.permissions?.includes('mark_attendance');

  const hasMarkPermissions = session?.user?.permissions?.includes('all') ||
                            session?.user?.permissions?.includes('mark_attendance');

  // Fetch session and attendance data
  const fetchData = async () => {
    if (!sessionId || !hasViewPermissions) return;

    try {
      setLoading(true);
      
      // Fetch session details
      const sessionResponse = await fetch(`/api/attendance/sessions/${sessionId}`);
      const sessionData: ApiResponse<AttendanceSession> = await sessionResponse.json();
      
      if (sessionData.success && sessionData.data) {
        setAttendanceSession(sessionData.data);
      } else {
        toast({
          title: 'Error',
          description: 'Failed to load attendance session',
          variant: 'destructive',
        });
        router.push('/dashboard/attendance');
        return;
      }

      // Fetch attendance records
      const recordsResponse = await fetch(`/api/attendance/records?sessionId=${sessionId}`);
      const recordsData: ApiResponse<AttendanceRecord[]> = await recordsResponse.json();
      
      if (recordsData.success && recordsData.data) {
        setAttendanceRecords(recordsData.data);
      }

    } catch (error) {
      console.error('Fetch data error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load attendance data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [sessionId, hasViewPermissions]);

  // Filter records based on search and filters
  const filteredRecords = useMemo(() => {
    return attendanceRecords.filter(record => {
      const matchesSearch = 
        record.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.membershipNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.group?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = !statusFilter || record.status === statusFilter;
      const matchesGroup = !groupFilter || record.group === groupFilter;
      
      return matchesSearch && matchesStatus && matchesGroup;
    });
  }, [attendanceRecords, searchTerm, statusFilter, groupFilter]);

  // Get unique groups for filter
  const uniqueGroups = useMemo(() => {
    const groups = attendanceRecords.map(record => record.group).filter(Boolean);
    return [...new Set(groups)] as string[];
  }, [attendanceRecords]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = attendanceRecords.length;
    const present = attendanceRecords.filter(r => r.status === 'present').length;
    const absent = attendanceRecords.filter(r => r.status === 'absent').length;
    const excused = attendanceRecords.filter(r => r.status === 'excused').length;
    const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;

    return { total, present, absent, excused, attendanceRate };
  }, [attendanceRecords]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'absent':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'excused':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    const variant = status === 'present' ? 'success' : 
                   status === 'excused' ? 'default' : 'destructive';
    return (
      <Badge variant={variant} className="capitalize">
        {getStatusIcon(status)}
        <span className="ml-1">{status}</span>
      </Badge>
    );
  };

  if (!hasViewPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to view attendance records.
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
          <Link href="/dashboard/attendance">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Sessions
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Attendance Details</h1>
            <p className="text-muted-foreground">
              {loading ? 'Loading session...' : attendanceSession 
                ? `${attendanceSession.sessionName} - ${formatDate(attendanceSession.date)}`
                : 'Session details'
              }
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          {hasMarkPermissions && attendanceSession && (
            <Link href={`/dashboard/attendance/mark?session=${attendanceSession.id}`}>
              <Button variant="outline">
                <Edit className="h-4 w-4 mr-2" />
                Edit Attendance
              </Button>
            </Link>
          )}
          <Button variant="outline" disabled>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Session Info Card */}
      {attendanceSession && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Session Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Session Name</p>
                <p className="text-lg font-medium">{attendanceSession.sessionName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Date</p>
                <p className="text-lg">{formatDate(attendanceSession.date)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Group</p>
                <p className="text-lg">
                  {attendanceSession.group || 'All Groups'}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Created By</p>
                <p className="text-lg">{attendanceSession.createdBy}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.present}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.absent}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.attendanceRate}%</div>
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
                  placeholder="Search members by name or membership number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="present">Present</SelectItem>
                <SelectItem value="absent">Absent</SelectItem>
                <SelectItem value="excused">Excused</SelectItem>
              </SelectContent>
            </Select>

            <Select value={groupFilter} onValueChange={setGroupFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Group" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Groups</SelectItem>
                {uniqueGroups.map((group) => (
                  <SelectItem key={group} value={group}>
                    {group}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
                setGroupFilter('');
              }}
              variant="outline"
            >
              <Filter className="h-4 w-4 mr-2" />
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Records Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Attendance Records
            {!loading && (
              <Badge variant="outline">
                {filteredRecords.length} members
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Detailed attendance records for this session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Time Marked</TableHead>
                  <TableHead>Marked By</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 10 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredRecords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">
                          {attendanceRecords.length === 0 ? 'No attendance records found' : 'No records match your filters'}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRecords.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{record.fullName}</div>
                          <div className="text-sm text-muted-foreground">
                            {record.membershipNumber && `#${record.membershipNumber}`}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {record.group ? (
                          <Badge variant="outline">
                            {record.group}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(record.status)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-3 w-3" />
                          {formatTime(record.timestamp)}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {record.markedBy}
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        {record.notes ? (
                          <span className="text-sm">{record.notes}</span>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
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
  );
}