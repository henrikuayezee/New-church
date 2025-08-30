import { Member, AttendanceRecord, AttendanceSession } from '@/types';

export interface DataIntegrityIssue {
  id: string;
  type: 'duplicate_record' | 'orphaned_record' | 'invalid_date' | 'missing_member' | 'status_inconsistency' | 'session_mismatch';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  affectedRecords: string[];
  suggestedAction: string;
  autoFixable: boolean;
}

export interface DataIntegrityReport {
  totalRecords: number;
  issues: DataIntegrityIssue[];
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  lastChecked: string;
  recommendations: string[];
}

export class DataIntegrityChecker {
  private members: Member[];
  private attendanceRecords: AttendanceRecord[];
  private attendanceSessions: AttendanceSession[];

  constructor(
    members: Member[],
    attendanceRecords: AttendanceRecord[],
    attendanceSessions: AttendanceSession[]
  ) {
    this.members = members;
    this.attendanceRecords = attendanceRecords;
    this.attendanceSessions = attendanceSessions;
  }

  async runFullCheck(): Promise<DataIntegrityReport> {
    const issues: DataIntegrityIssue[] = [];

    // Run all integrity checks
    issues.push(...this.checkDuplicateRecords());
    issues.push(...this.checkOrphanedRecords());
    issues.push(...this.checkInvalidDates());
    issues.push(...this.checkMissingMembers());
    issues.push(...this.checkStatusConsistency());
    issues.push(...this.checkSessionMismatch());

    const summary = this.generateSummary(issues);
    const recommendations = this.generateRecommendations(issues);

    return {
      totalRecords: this.attendanceRecords.length,
      issues,
      summary,
      lastChecked: new Date().toISOString(),
      recommendations,
    };
  }

  private checkDuplicateRecords(): DataIntegrityIssue[] {
    const issues: DataIntegrityIssue[] = [];
    const recordMap = new Map<string, AttendanceRecord[]>();

    // Group records by member and date
    this.attendanceRecords.forEach(record => {
      const key = `${record.memberId}-${record.date}`;
      if (!recordMap.has(key)) {
        recordMap.set(key, []);
      }
      recordMap.get(key)!.push(record);
    });

    // Find duplicates
    recordMap.forEach((records, key) => {
      if (records.length > 1) {
        const [memberId, date] = key.split('-');
        const member = this.members.find(m => m.id === memberId);
        
        issues.push({
          id: `duplicate-${key}`,
          type: 'duplicate_record',
          severity: 'high',
          description: `Member "${member?.fullName || memberId}" has ${records.length} attendance records for ${date}`,
          affectedRecords: records.map(r => r.id),
          suggestedAction: 'Keep the most recent record and remove duplicates',
          autoFixable: true,
        });
      }
    });

    return issues;
  }

  private checkOrphanedRecords(): DataIntegrityIssue[] {
    const issues: DataIntegrityIssue[] = [];
    const memberIds = new Set(this.members.map(m => m.id));

    this.attendanceRecords.forEach(record => {
      if (!memberIds.has(record.memberId)) {
        issues.push({
          id: `orphaned-${record.id}`,
          type: 'orphaned_record',
          severity: 'medium',
          description: `Attendance record exists for non-existent member ID: ${record.memberId}`,
          affectedRecords: [record.id],
          suggestedAction: 'Remove orphaned record or verify member data',
          autoFixable: false,
        });
      }
    });

    return issues;
  }

  private checkInvalidDates(): DataIntegrityIssue[] {
    const issues: DataIntegrityIssue[] = [];
    const currentDate = new Date();
    const earliestValidDate = new Date('2000-01-01');

    this.attendanceRecords.forEach(record => {
      const recordDate = new Date(record.date);
      
      // Check for invalid date format
      if (isNaN(recordDate.getTime())) {
        issues.push({
          id: `invalid-date-${record.id}`,
          type: 'invalid_date',
          severity: 'critical',
          description: `Invalid date format in attendance record: ${record.date}`,
          affectedRecords: [record.id],
          suggestedAction: 'Correct date format to YYYY-MM-DD',
          autoFixable: false,
        });
        return;
      }

      // Check for future dates
      if (recordDate > currentDate) {
        issues.push({
          id: `future-date-${record.id}`,
          type: 'invalid_date',
          severity: 'high',
          description: `Attendance record has future date: ${record.date}`,
          affectedRecords: [record.id],
          suggestedAction: 'Verify and correct the date',
          autoFixable: false,
        });
      }

      // Check for unreasonably old dates
      if (recordDate < earliestValidDate) {
        issues.push({
          id: `old-date-${record.id}`,
          type: 'invalid_date',
          severity: 'medium',
          description: `Attendance record has suspiciously old date: ${record.date}`,
          affectedRecords: [record.id],
          suggestedAction: 'Verify the date is correct',
          autoFixable: false,
        });
      }
    });

    return issues;
  }

  private checkMissingMembers(): DataIntegrityIssue[] {
    const issues: DataIntegrityIssue[] = [];
    const memberIds = new Set(this.attendanceRecords.map(r => r.memberId));
    const activeMembers = this.members.filter(m => m.status === 'active');

    activeMembers.forEach(member => {
      if (!memberIds.has(member.id)) {
        // Check if member has been recently added
        const memberJoinDate = new Date(member.joinDate || member.createdDate);
        const daysSinceJoin = Math.floor((Date.now() - memberJoinDate.getTime()) / (1000 * 60 * 60 * 24));

        if (daysSinceJoin > 30) { // Only flag if member has been active for more than 30 days
          issues.push({
            id: `no-attendance-${member.id}`,
            type: 'missing_member',
            severity: 'medium',
            description: `Active member "${member.fullName}" has no attendance records`,
            affectedRecords: [member.id],
            suggestedAction: 'Verify member status or add initial attendance record',
            autoFixable: false,
          });
        }
      }
    });

    return issues;
  }

  private checkStatusConsistency(): DataIntegrityIssue[] {
    const issues: DataIntegrityIssue[] = [];
    const validStatuses = ['present', 'absent', 'excused'];

    this.attendanceRecords.forEach(record => {
      if (!validStatuses.includes(record.status)) {
        issues.push({
          id: `invalid-status-${record.id}`,
          type: 'status_inconsistency',
          severity: 'high',
          description: `Invalid attendance status: "${record.status}" for member ${record.fullName}`,
          affectedRecords: [record.id],
          suggestedAction: 'Change status to present, absent, or excused',
          autoFixable: true,
        });
      }
    });

    return issues;
  }

  private checkSessionMismatch(): DataIntegrityIssue[] {
    const issues: DataIntegrityIssue[] = [];
    const sessionDates = new Set(this.attendanceSessions.map(s => s.date));

    // Group attendance records by date
    const recordsByDate = new Map<string, AttendanceRecord[]>();
    this.attendanceRecords.forEach(record => {
      if (!recordsByDate.has(record.date)) {
        recordsByDate.set(record.date, []);
      }
      recordsByDate.get(record.date)!.push(record);
    });

    // Check for attendance records without corresponding sessions
    recordsByDate.forEach((records, date) => {
      if (!sessionDates.has(date)) {
        issues.push({
          id: `no-session-${date}`,
          type: 'session_mismatch',
          severity: 'medium',
          description: `Attendance records exist for ${date} but no session was created`,
          affectedRecords: records.map(r => r.id),
          suggestedAction: 'Create a session for this date or verify record dates',
          autoFixable: true,
        });
      }
    });

    // Check for sessions with inconsistent counts
    this.attendanceSessions.forEach(session => {
      const sessionRecords = this.attendanceRecords.filter(r => r.date === session.date);
      const actualCounts = {
        present: sessionRecords.filter(r => r.status === 'present').length,
        absent: sessionRecords.filter(r => r.status === 'absent').length,
        excused: sessionRecords.filter(r => r.status === 'excused').length,
      };

      const totalActual = actualCounts.present + actualCounts.absent + actualCounts.excused;

      if (totalActual !== session.totalCount || 
          actualCounts.present !== session.presentCount ||
          actualCounts.absent !== session.absentCount ||
          actualCounts.excused !== session.excusedCount) {
        
        issues.push({
          id: `count-mismatch-${session.id}`,
          type: 'session_mismatch',
          severity: 'high',
          description: `Session counts don't match actual attendance records for ${session.date}`,
          affectedRecords: [session.id],
          suggestedAction: 'Recalculate and update session counts',
          autoFixable: true,
        });
      }
    });

    return issues;
  }

  private generateSummary(issues: DataIntegrityIssue[]) {
    return {
      critical: issues.filter(i => i.severity === 'critical').length,
      high: issues.filter(i => i.severity === 'high').length,
      medium: issues.filter(i => i.severity === 'medium').length,
      low: issues.filter(i => i.severity === 'low').length,
    };
  }

  private generateRecommendations(issues: DataIntegrityIssue[]): string[] {
    const recommendations: string[] = [];

    if (issues.some(i => i.type === 'duplicate_record')) {
      recommendations.push('Run duplicate cleanup to remove redundant attendance records');
    }

    if (issues.some(i => i.type === 'orphaned_record')) {
      recommendations.push('Review and clean up orphaned attendance records');
    }

    if (issues.some(i => i.severity === 'critical')) {
      recommendations.push('Address critical issues immediately to maintain data integrity');
    }

    if (issues.some(i => i.type === 'session_mismatch')) {
      recommendations.push('Recalculate session statistics to ensure accuracy');
    }

    if (issues.some(i => i.type === 'missing_member')) {
      recommendations.push('Review active members without attendance records');
    }

    if (issues.length === 0) {
      recommendations.push('Data integrity is good - no issues found');
    } else {
      recommendations.push(`Found ${issues.length} data integrity issues - review and fix as needed`);
    }

    return recommendations;
  }

  // Auto-fix methods
  async fixDuplicateRecords(issueId: string): Promise<boolean> {
    const issue = (await this.runFullCheck()).issues.find(i => i.id === issueId);
    if (!issue || issue.type !== 'duplicate_record' || !issue.autoFixable) {
      return false;
    }

    // Implementation would depend on your data store
    // This is a placeholder for the auto-fix logic
    console.log(`Auto-fixing duplicate records for issue: ${issueId}`);
    return true;
  }

  async fixStatusInconsistency(issueId: string, newStatus: 'present' | 'absent' | 'excused'): Promise<boolean> {
    const issue = (await this.runFullCheck()).issues.find(i => i.id === issueId);
    if (!issue || issue.type !== 'status_inconsistency' || !issue.autoFixable) {
      return false;
    }

    // Implementation would depend on your data store
    console.log(`Auto-fixing status inconsistency for issue: ${issueId} with status: ${newStatus}`);
    return true;
  }

  async recalculateSessionCounts(sessionId: string): Promise<boolean> {
    // Implementation would recalculate and update session counts
    console.log(`Recalculating session counts for session: ${sessionId}`);
    return true;
  }
}

// Utility functions
export const validateAttendanceRecord = (record: AttendanceRecord): string[] => {
  const errors: string[] = [];
  
  if (!record.id) errors.push('Missing record ID');
  if (!record.memberId) errors.push('Missing member ID');
  if (!record.date) errors.push('Missing date');
  if (!['present', 'absent', 'excused'].includes(record.status)) {
    errors.push('Invalid status');
  }
  
  const date = new Date(record.date);
  if (isNaN(date.getTime())) {
    errors.push('Invalid date format');
  }
  
  return errors;
};

export const validateMember = (member: Member): string[] => {
  const errors: string[] = [];
  
  if (!member.id) errors.push('Missing member ID');
  if (!member.fullName?.trim()) errors.push('Missing full name');
  if (!member.firstName?.trim()) errors.push('Missing first name');
  if (!member.lastName?.trim()) errors.push('Missing last name');
  if (!['active', 'inactive'].includes(member.status)) {
    errors.push('Invalid status');
  }
  
  return errors;
};

export const validateAttendanceSession = (session: AttendanceSession): string[] => {
  const errors: string[] = [];
  
  if (!session.id) errors.push('Missing session ID');
  if (!session.date) errors.push('Missing date');
  if (!session.sessionName?.trim()) errors.push('Missing session name');
  if (session.totalCount < 0) errors.push('Invalid total count');
  if (session.presentCount < 0) errors.push('Invalid present count');
  if (session.absentCount < 0) errors.push('Invalid absent count');
  if (session.excusedCount < 0) errors.push('Invalid excused count');
  
  const totalCalculated = session.presentCount + session.absentCount + session.excusedCount;
  if (totalCalculated !== session.totalCount) {
    errors.push('Session counts do not add up correctly');
  }
  
  return errors;
};