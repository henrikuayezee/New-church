export type UserRole = 'super_admin' | 'admin' | 'staff' | 'viewer';

export type Permission = 
  | 'all'
  | 'view_dashboard'
  | 'mark_attendance'
  | 'manage_members'
  | 'view_analytics'
  | 'generate_reports'
  | 'view_history'
  | 'admin_panel';

export type AttendanceStatus = 'present' | 'absent' | 'excused';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  createdDate: string;
  lastLogin?: string;
  updatedDate?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface UserPermissions {
  role: UserRole;
  permissions: Permission[];
}

export interface Member {
  id: string;
  membershipNumber?: string;
  fullName: string;
  firstName: string;
  lastName: string;
  group: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  joinDate?: string;
  status: 'active' | 'inactive' | 'transferred';
  notes?: string;
  createdDate: string;
  updatedDate: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface MemberGroup {
  id: string;
  name: string;
  description?: string;
  color?: string;
  memberCount: number;
  isActive: boolean;
  createdDate: string;
  updatedDate?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  memberId: string;
  membershipNumber?: string;
  fullName: string;
  group: string;
  status: AttendanceStatus;
  timestamp: string;
  markedBy: string;
  notes?: string;
  createdDate: string;
  updatedDate?: string;
}

export interface AttendanceSession {
  id: string;
  date: string;
  sessionName: string;
  group?: string;
  attendees: AttendanceRecord[];
  totalCount: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  createdBy: string;
  createdDate: string;
  updatedDate?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
  details?: Record<string, any>;
}

// User Management Types
export interface CreateUserRequest {
  username: string;
  password: string;
  email: string;
  fullName: string;
  role: UserRole;
  mustChangePassword?: boolean;
}

export interface UpdateUserRequest {
  email?: string;
  fullName?: string;
  role?: UserRole;
  isActive?: boolean;
  mustChangePassword?: boolean;
}

export interface UserListResponse {
  users: User[];
  total: number;
  page: number;
  limit: number;
}

export interface UserActivity {
  id: string;
  userId: string;
  action: 'login' | 'password_change' | 'profile_update' | 'role_change' | 'status_change';
  timestamp: string;
  performedBy: string;
  details?: Record<string, any>;
}

// Member Management Types
export interface CreateMemberRequest {
  membershipNumber?: string;
  firstName: string;
  lastName: string;
  group: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  joinDate?: string;
  notes?: string;
}

export interface UpdateMemberRequest {
  membershipNumber?: string;
  firstName?: string;
  lastName?: string;
  group?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  joinDate?: string;
  status?: 'active' | 'inactive' | 'transferred';
  notes?: string;
}

export interface MemberListResponse {
  members: Member[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateGroupRequest {
  name: string;
  description?: string;
  color?: string;
}

export interface UpdateGroupRequest {
  name?: string;
  description?: string;
  color?: string;
  isActive?: boolean;
}

export interface MemberImportResult {
  success: number;
  failed: number;
  errors: Array<{
    row: number;
    field: string;
    message: string;
  }>;
}

// Attendance Management Types
export interface CreateAttendanceSessionRequest {
  date: string;
  sessionName: string;
  group?: string;
}

export interface MarkAttendanceRequest {
  sessionId: string;
  memberId: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface BulkAttendanceRequest {
  sessionId: string;
  attendanceRecords: Array<{
    memberId: string;
    status: AttendanceStatus;
    notes?: string;
  }>;
}

export interface AttendanceSessionListResponse {
  sessions: AttendanceSession[];
  total: number;
  page: number;
  limit: number;
}

export interface AttendanceStats {
  totalMembers: number;
  totalPresent: number;
  totalAbsent: number;
  totalExcused: number;
  attendanceRate: number;
  byGroup: Array<{
    groupName: string;
    totalMembers: number;
    present: number;
    absent: number;
    excused: number;
    attendanceRate: number;
  }>;
}

// Analytics and Reporting Types
export interface AnalyticsDateRange {
  startDate: string;
  endDate: string;
}

export interface AttendanceTrend {
  date: string;
  totalAttendees: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  attendanceRate: number;
  sessionName: string;
  sessionId: string;
}

export interface GrowthMetrics {
  period: string;
  newMembers: number;
  activeMembers: number;
  totalMembers: number;
  growthRate: number;
  retentionRate: number;
}

export interface MemberEngagementMetrics {
  memberId: string;
  memberName: string;
  membershipNumber?: string;
  group: string;
  totalSessions: number;
  attendedSessions: number;
  attendanceRate: number;
  lastAttendance: string | null;
  streakCount: number;
  engagementScore: number;
  status: 'highly_engaged' | 'moderately_engaged' | 'at_risk' | 'inactive';
}

export interface GroupAnalytics {
  groupName: string;
  totalMembers: number;
  activeMembers: number;
  averageAttendanceRate: number;
  totalSessions: number;
  bestAttendanceSession: {
    sessionId: string;
    sessionName: string;
    date: string;
    attendanceRate: number;
  } | null;
  worstAttendanceSession: {
    sessionId: string;
    sessionName: string;
    date: string;
    attendanceRate: number;
  } | null;
  trends: AttendanceTrend[];
}

export interface ComparativeAnalysis {
  period1: AnalyticsDateRange;
  period2: AnalyticsDateRange;
  metrics: {
    totalSessions: { period1: number; period2: number; change: number };
    averageAttendance: { period1: number; period2: number; change: number };
    attendanceRate: { period1: number; period2: number; change: number };
    newMembers: { period1: number; period2: number; change: number };
    activeMembers: { period1: number; period2: number; change: number };
  };
  groupComparisons: Array<{
    groupName: string;
    attendanceRate: { period1: number; period2: number; change: number };
    memberCount: { period1: number; period2: number; change: number };
  }>;
}

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  type: 'attendance_summary' | 'member_engagement' | 'growth_analysis' | 'group_comparison' | 'custom';
  parameters: {
    dateRange: AnalyticsDateRange;
    groups?: string[];
    includeCharts: boolean;
    includeDetails: boolean;
  };
  createdBy: string;
  createdDate: string;
  isPublic: boolean;
}

export interface GeneratedReport {
  id: string;
  templateId: string;
  name: string;
  generatedDate: string;
  generatedBy: string;
  parameters: ReportTemplate['parameters'];
  data: {
    summary: AttendanceStats;
    trends: AttendanceTrend[];
    memberEngagement: MemberEngagementMetrics[];
    groupAnalytics: GroupAnalytics[];
    comparativeAnalysis?: ComparativeAnalysis;
  };
  exportFormats: Array<'pdf' | 'excel' | 'csv'>;
}

export interface DashboardWidget {
  id: string;
  type: 'attendance_rate' | 'member_count' | 'recent_trends' | 'top_groups' | 'engagement_status';
  title: string;
  size: 'small' | 'medium' | 'large';
  position: { x: number; y: number };
  configuration: Record<string, any>;
  isVisible: boolean;
}

export interface AnalyticsQuery {
  dateRange: AnalyticsDateRange;
  groups?: string[];
  memberIds?: string[];
  sessionTypes?: string[];
  granularity: 'daily' | 'weekly' | 'monthly';
  metrics: Array<'attendance_rate' | 'member_growth' | 'engagement_score' | 'retention_rate'>;
}

export interface AnalyticsResponse {
  query: AnalyticsQuery;
  generatedDate: string;
  data: {
    trends: AttendanceTrend[];
    growth: GrowthMetrics[];
    engagement: MemberEngagementMetrics[];
    groups: GroupAnalytics[];
    summary: AttendanceStats;
  };
  insights: Array<{
    type: 'positive' | 'negative' | 'neutral';
    title: string;
    description: string;
    recommendation?: string;
  }>;
}