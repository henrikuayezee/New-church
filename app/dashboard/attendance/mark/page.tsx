'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Member, AttendanceSession, AttendanceRecord, ApiResponse, MarkAttendanceRequest, BulkAttendanceRequest } from '@/types';
import { ATTENDANCE_STATUS } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
  Save,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Users,
  Calendar,
  ArrowLeft,
  Loader2,
  Filter,
} from 'lucide-react';

type AttendanceStatus = 'present' | 'absent' | 'excused';

interface MemberAttendance {
  member: Member;
  status: AttendanceStatus;
  notes?: string;
  existingRecord?: AttendanceRecord;
}

export default function MarkAttendancePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');

  const [members, setMembers] = useState<Member[]>([]);
  const [attendanceSession, setAttendanceSession] = useState<AttendanceSession | null>(null);
  const [memberAttendance, setMemberAttendance] = useState<MemberAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const hasMarkPermissions = session?.user?.permissions?.includes('all') ||
                            session?.user?.permissions?.includes('mark_attendance');

  // Fetch session details
  const fetchSession = async (id: string) => {
    try {
      setSessionLoading(true);
      const response = await fetch(`/api/attendance/sessions/${id}`);
      const data: ApiResponse<AttendanceSession> = await response.json();

      if (data.success && data.data) {
        setAttendanceSession(data.data);
      } else {
        toast({
          title: 'Error',
          description: 'Failed to load attendance session',
          variant: 'destructive',
        });
        router.push('/dashboard/attendance');
      }
    } catch (error) {
      console.error('Fetch session error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load attendance session',
        variant: 'destructive',
      });
    } finally {
      setSessionLoading(false);
    }
  };

  // Fetch members and existing attendance
  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch members
      const membersResponse = await fetch('/api/members');
      const membersData: ApiResponse<Member[]> = await membersResponse.json();
      
      let membersList: Member[] = [];
      if (membersData.success && membersData.data) {
        membersList = membersData.data.filter(member => member.status === 'active');
        setMembers(membersList);
      }

      // Fetch existing attendance records if session exists
      let existingAttendance: AttendanceRecord[] = [];
      if (sessionId) {
        const attendanceResponse = await fetch(`/api/attendance/records?sessionId=${sessionId}`);
        const attendanceData: ApiResponse<AttendanceRecord[]> = await attendanceResponse.json();
        
        if (attendanceData.success && attendanceData.data) {
          existingAttendance = attendanceData.data;
        }
      }

      // Merge members with existing attendance
      const memberAttendanceList: MemberAttendance[] = membersList.map(member => {
        const existingRecord = existingAttendance.find(record => record.memberId === member.id);
        return {
          member,
          status: (existingRecord?.status as AttendanceStatus) || 'absent',
          notes: existingRecord?.notes || '',
          existingRecord,
        };
      });

      setMemberAttendance(memberAttendanceList);

    } catch (error) {
      console.error('Fetch data error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load members and attendance data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hasMarkPermissions) {
      router.push('/dashboard/attendance');
      return;
    }

    if (sessionId) {
      fetchSession(sessionId);
    } else {
      setSessionLoading(false);
    }

    fetchData();
  }, [sessionId, hasMarkPermissions, router]);

  // Filter members based on search and filters
  const filteredMembers = useMemo(() => {
    return memberAttendance.filter(item => {
      const matchesSearch = 
        item.member.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.member.membershipNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.member.group?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesGroup = !groupFilter || item.member.group === groupFilter;
      const matchesStatus = !statusFilter || item.status === statusFilter;
      
      return matchesSearch && matchesGroup && matchesStatus;
    });
  }, [memberAttendance, searchTerm, groupFilter, statusFilter]);

  // Get unique groups for filter
  const uniqueGroups = useMemo(() => {
    const groups = members.map(member => member.group).filter(Boolean);
    return [...new Set(groups)] as string[];
  }, [members]);

  // Update attendance status
  const updateAttendanceStatus = (memberId: string, status: AttendanceStatus) => {
    setMemberAttendance(prev => 
      prev.map(item => 
        item.member.id === memberId 
          ? { ...item, status }
          : item
      )
    );
  };

  // Update attendance notes
  const updateAttendanceNotes = (memberId: string, notes: string) => {
    setMemberAttendance(prev => 
      prev.map(item => 
        item.member.id === memberId 
          ? { ...item, notes }
          : item
      )
    );
  };

  // Save attendance
  const saveAttendance = async () => {
    if (!attendanceSession) {
      toast({
        title: 'Error',
        description: 'Please select an attendance session first',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);

      // Prepare bulk attendance data
      const attendanceRecords = memberAttendance.map(item => ({
        memberId: item.member.id,
        status: item.status,
        notes: item.notes || undefined,
      }));

      const requestData: BulkAttendanceRequest = {
        sessionId: attendanceSession.id,
        attendanceRecords,
      };

      const response = await fetch('/api/attendance/mark', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result: ApiResponse<any> = await response.json();

      if (result.success) {
        toast({
          title: 'Success',
          description: result.message || 'Attendance saved successfully',
        });
        
        // Refresh data to get updated records
        await fetchData();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to save attendance',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Save attendance error:', error);
      toast({
        title: 'Error',
        description: 'Failed to save attendance',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // Quick mark all as present
  const markAllAsPresent = () => {
    setMemberAttendance(prev => 
      prev.map(item => ({ ...item, status: 'present' as AttendanceStatus }))
    );
  };

  // Quick mark all as absent
  const markAllAsAbsent = () => {
    setMemberAttendance(prev => 
      prev.map(item => ({ ...item, status: 'absent' as AttendanceStatus }))
    );
  };

  if (!hasMarkPermissions) {
    return null;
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
            <h1 className="text-3xl font-bold">Mark Attendance</h1>
            <p className="text-muted-foreground">
              {sessionLoading ? 'Loading session...' : attendanceSession 
                ? `${attendanceSession.sessionName} - ${new Date(attendanceSession.date).toLocaleDateString()}`
                : 'Select members and mark their attendance status'
              }
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={saveAttendance}
            disabled={saving || !attendanceSession}
            className="min-w-[120px]"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Attendance
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Session Info Card */}
      {attendanceSession && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Session Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Session Name</p>
                <p className="text-lg">{attendanceSession.sessionName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Date</p>
                <p className="text-lg">{new Date(attendanceSession.date).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Group</p>
                <p className="text-lg">
                  {attendanceSession.group || 'All Groups'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters and Quick Actions */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {/* Search and Filters */}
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
              
              <Select value={groupFilter} onValueChange={setGroupFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by Group" />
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

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Statuses</SelectItem>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                  <SelectItem value="excused">Excused</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={markAllAsPresent}
                variant="outline"
                size="sm"
                disabled={loading}
              >
                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                Mark All Present
              </Button>
              <Button
                onClick={markAllAsAbsent}
                variant="outline"
                size="sm"
                disabled={loading}
              >
                <XCircle className="h-4 w-4 mr-2 text-red-600" />
                Mark All Absent
              </Button>
              <Button
                onClick={() => {
                  setSearchTerm('');
                  setGroupFilter('');
                  setStatusFilter('');
                }}
                variant="outline"
                size="sm"
              >
                <Filter className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Members Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Member Attendance
            {!loading && (
              <Badge variant="outline">
                {filteredMembers.length} members
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Mark attendance status for each member. Changes are saved when you click "Save Attendance".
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
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 10 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-[120px]" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-[200px]" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">
                          {members.length === 0 ? 'No members found' : 'No members match your filters'}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((item) => (
                    <TableRow key={item.member.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{item.member.fullName}</div>
                          <div className="text-sm text-muted-foreground">
                            {item.member.membershipNumber && `#${item.member.membershipNumber}`}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.member.group ? (
                          <Badge variant="outline">
                            {item.member.group}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={item.status}
                          onValueChange={(value: AttendanceStatus) => 
                            updateAttendanceStatus(item.member.id, value)
                          }
                        >
                          <SelectTrigger className="w-[140px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="present">
                              <div className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-green-600" />
                                Present
                              </div>
                            </SelectItem>
                            <SelectItem value="absent">
                              <div className="flex items-center gap-2">
                                <XCircle className="h-4 w-4 text-red-600" />
                                Absent
                              </div>
                            </SelectItem>
                            <SelectItem value="excused">
                              <div className="flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                                Excused
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          placeholder="Add notes (optional)"
                          value={item.notes || ''}
                          onChange={(e) => updateAttendanceNotes(item.member.id, e.target.value)}
                          className="w-[200px]"
                        />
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