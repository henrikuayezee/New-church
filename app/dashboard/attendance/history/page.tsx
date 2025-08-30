'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { AttendanceRecord, Member, ApiResponse } from '@/types';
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
  Filter,
  Download,
  Calendar,
  Users,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Edit,
  Trash2,
  BarChart3,
  RefreshCw,
} from 'lucide-react';

const ATTENDANCE_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'present', label: 'Present', icon: CheckCircle, color: 'text-green-600' },
  { value: 'absent', label: 'Absent', icon: XCircle, color: 'text-red-600' },
  { value: 'excused', label: 'Excused', icon: AlertTriangle, color: 'text-yellow-600' },
];

const DEFAULT_DATE_RANGE = {
  startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0]
};

export default function AttendanceHistoryPage() {
  const { data: session } = useSession();
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [groupFilter, setGroupFilter] = useState<string>('');
  const [memberFilter, setMemberFilter] = useState<string>('');

  const hasHistoryPermissions = session?.user?.permissions?.includes('all') ||
                               session?.user?.permissions?.includes('view_history') ||
                               session?.user?.permissions?.includes('view_dashboard');

  const hasMarkPermissions = session?.user?.permissions?.includes('all') ||
                            session?.user?.permissions?.includes('mark_attendance');

  const fetchData = async () => {
    if (!hasHistoryPermissions) return;

    try {
      setLoading(true);

      // Build query parameters
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });

      if (statusFilter) params.append('status', statusFilter);
      if (groupFilter) params.append('group', groupFilter);
      if (memberFilter) params.append('memberId', memberFilter);

      // Fetch attendance records and members in parallel
      const [attendanceResponse, membersResponse] = await Promise.all([
        fetch(`/api/attendance/records?${params}`),
        fetch('/api/members')
      ]);

      const [attendanceData, membersData] = await Promise.all([
        attendanceResponse.json() as Promise<ApiResponse<AttendanceRecord[]>>,
        membersResponse.json() as Promise<ApiResponse<Member[]>>
      ]);

      if (attendanceData.success && attendanceData.data) {
        setAttendanceRecords(attendanceData.data);
        setTotalRecords(attendanceData.data.length);
      }

      if (membersData.success && membersData.data) {
        setMembers(membersData.data);
      }

    } catch (error) {
      console.error('Fetch attendance history error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load attendance history',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [dateRange, statusFilter, groupFilter, memberFilter, hasHistoryPermissions]);

  // Filter records based on search term
  const filteredRecords = useMemo(() => {
    return attendanceRecords.filter(record =>
      record.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.membershipNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.group?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.markedBy.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [attendanceRecords, searchTerm]);

  // Get unique groups and members for filters
  const uniqueGroups = useMemo(() => {
    const groups = members.map(member => member.group).filter(Boolean);
    return [...new Set(groups)] as string[];
  }, [members]);

  const activeMembers = useMemo(() => {
    return members.filter(member => member.status === 'active');
  }, [members]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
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

  const getStatusIcon = (status: string) => {
    const statusOption = ATTENDANCE_STATUS_OPTIONS.find(opt => opt.value === status);
    if (!statusOption || !statusOption.icon) return null;
    
    const IconComponent = statusOption.icon;
    return <IconComponent className={`h-4 w-4 ${statusOption.color}`} />;
  };

  const getStatusBadge = (status: string) => {
    const statusOption = ATTENDANCE_STATUS_OPTIONS.find(opt => opt.value === status);
    const variant = status === 'present' ? 'success' : 
                   status === 'excused' ? 'default' : 'destructive';
    
    return (
      <Badge variant={variant} className="capitalize">
        {getStatusIcon(status)}
        <span className="ml-1">{status}</span>
      </Badge>
    );
  };

  const handleExportData = async () => {
    try {
      const { exportAttendanceToCSV } = await import('@/lib/export/export-utils');
      exportAttendanceToCSV(filteredRecords);
      
      toast({
        title: 'Export Successful',
        description: 'Attendance history has been exported to CSV',
      });
    } catch (error) {
      toast({
        title: 'Export Failed',
        description: 'Failed to export attendance history',
        variant: 'destructive',
      });
    }
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setGroupFilter('');
    setMemberFilter('');
    setDateRange(DEFAULT_DATE_RANGE);
  };

  if (!hasHistoryPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access attendance history.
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
              Back to Attendance
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Attendance History</h1>
            <p className="text-muted-foreground">
              View and manage historical attendance records
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={fetchData} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleExportData} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRecords}</div>
            <p className="text-xs text-muted-foreground">
              {filteredRecords.length} after filters
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {filteredRecords.filter(r => r.status === 'present').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {filteredRecords.filter(r => r.status === 'absent').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Excused</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {filteredRecords.filter(r => r.status === 'excused').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {/* Date Range */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            {/* Search and Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, membership, group, or marked by..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {ATTENDANCE_STATUS_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={groupFilter} onValueChange={setGroupFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Groups</SelectItem>
                  {uniqueGroups.map(group => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={memberFilter} onValueChange={setMemberFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Member" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Members</SelectItem>
                  {activeMembers.slice(0, 50).map(member => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end">
              <Button onClick={clearAllFilters} variant="outline">
                <Filter className="h-4 w-4 mr-2" />
                Clear All Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Records Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Attendance Records
            <Badge variant="outline">
              {filteredRecords.length} records
            </Badge>
          </CardTitle>
          <CardDescription>
            Historical attendance data with filtering and search capabilities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Marked At</TableHead>
                  <TableHead>Marked By</TableHead>
                  <TableHead>Notes</TableHead>
                  {hasMarkPermissions && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 10 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      {hasMarkPermissions && <TableCell><Skeleton className="h-8 w-[100px]" /></TableCell>}
                    </TableRow>
                  ))
                ) : filteredRecords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={hasMarkPermissions ? 8 : 7} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Calendar className="h-8 w-8 text-muted-foreground" />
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
                        <div className="font-medium">{formatDate(record.date)}</div>
                      </TableCell>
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
                          <span className="text-sm truncate">{record.notes}</span>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      {hasMarkPermissions && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="outline" size="sm" disabled>
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" disabled>
                              <Trash2 className="h-3 w-3" />
                            </Button>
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
    </div>
  );
}