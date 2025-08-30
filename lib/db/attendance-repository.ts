import { AttendanceRecord, AttendanceSession, Member, CreateAttendanceSessionRequest, MarkAttendanceRequest, AttendanceStats } from '@/types';
import { GoogleSheetsService, SHEET_NAMES, SHEET_COLUMNS } from './google-sheets';

export class AttendanceRepository {
  constructor(private sheetsService: GoogleSheetsService) {}

  /**
   * Create a new attendance session
   */
  async createAttendanceSession(sessionData: CreateAttendanceSessionRequest, createdBy: string): Promise<AttendanceSession> {
    try {
      const now = new Date().toISOString();
      const sessionId = `session_${Date.now()}`;
      
      const rowData = [
        sessionData.date,
        sessionData.sessionName,
        sessionData.group || '',
        '0', // total_count
        '0', // present_count
        '0', // absent_count
        '0', // excused_count
        createdBy,
        now, // created_date
        now, // updated_date
      ];

      // Append to attendance sessions sheet
      await this.sheetsService.appendToSheet(SHEET_NAMES.ATTENDANCE_SESSIONS, [rowData]);

      // Get the row number for the new session
      const nextRowNumber = await this.sheetsService.getNextRowNumber(SHEET_NAMES.ATTENDANCE_SESSIONS);

      return {
        id: (nextRowNumber - 1).toString(),
        date: sessionData.date,
        sessionName: sessionData.sessionName,
        group: sessionData.group,
        attendees: [],
        totalCount: 0,
        presentCount: 0,
        absentCount: 0,
        excusedCount: 0,
        createdBy,
        createdDate: now,
      };
    } catch (error) {
      console.error('Error creating attendance session:', error);
      throw error;
    }
  }

  /**
   * Get all attendance sessions
   */
  async getAllAttendanceSessions(): Promise<AttendanceSession[]> {
    try {
      const [sessionsData, attendanceData] = await Promise.all([
        this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE_SESSIONS),
        this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE)
      ]);

      const sessionRows = sessionsData.values?.slice(1) || [];
      const attendanceRows = attendanceData.values?.slice(1) || [];

      return sessionRows.map((row, index) => {
        const session = this.mapRowToAttendanceSession(row, index + 2);
        
        // Get attendance records for this session
        const sessionAttendance = attendanceRows
          .filter(attendanceRow => attendanceRow[SHEET_COLUMNS.ATTENDANCE.DATE] === session.date)
          .map((attendanceRow, attendanceIndex) => 
            this.mapRowToAttendanceRecord(attendanceRow, attendanceIndex + 2)
          );

        return {
          ...session,
          attendees: sessionAttendance,
        };
      });
    } catch (error) {
      console.error('Error getting attendance sessions:', error);
      throw error;
    }
  }

  /**
   * Get attendance session by ID
   */
  async getAttendanceSessionById(id: string): Promise<AttendanceSession | null> {
    try {
      const sessions = await this.getAllAttendanceSessions();
      return sessions.find(session => session.id === id) || null;
    } catch (error) {
      console.error('Error getting attendance session by ID:', error);
      throw error;
    }
  }

  /**
   * Get attendance sessions by date range
   */
  async getAttendanceSessionsByDateRange(startDate: string, endDate: string): Promise<AttendanceSession[]> {
    try {
      const sessions = await this.getAllAttendanceSessions();
      return sessions.filter(session => 
        session.date >= startDate && session.date <= endDate
      );
    } catch (error) {
      console.error('Error getting attendance sessions by date range:', error);
      throw error;
    }
  }

  /**
   * Mark attendance for a member
   */
  async markAttendance(attendanceData: MarkAttendanceRequest, markedBy: string, member: Member): Promise<AttendanceRecord> {
    try {
      const session = await this.getAttendanceSessionById(attendanceData.sessionId);
      if (!session) {
        throw new Error('Attendance session not found');
      }

      const now = new Date().toISOString();
      
      // Check if attendance already exists for this member in this session
      const existingAttendance = session.attendees.find(a => a.memberId === attendanceData.memberId);
      
      if (existingAttendance) {
        // Update existing attendance
        return await this.updateAttendanceRecord(
          existingAttendance.id,
          {
            status: attendanceData.status,
            notes: attendanceData.notes,
            timestamp: now,
          },
          markedBy
        );
      }

      // Create new attendance record
      const attendanceRowData = [
        session.date,
        attendanceData.memberId,
        member.membershipNumber || '',
        member.fullName,
        member.group,
        attendanceData.status,
        now, // timestamp
        markedBy,
        attendanceData.notes || '',
        now, // created_date
        now, // updated_date
      ];

      // Append to attendance sheet
      await this.sheetsService.appendToSheet(SHEET_NAMES.ATTENDANCE, [attendanceRowData]);

      // Update session counts
      await this.updateSessionCounts(attendanceData.sessionId);

      // Get the row number for the new attendance record
      const nextRowNumber = await this.sheetsService.getNextRowNumber(SHEET_NAMES.ATTENDANCE);

      return this.mapRowToAttendanceRecord(attendanceRowData, nextRowNumber);
    } catch (error) {
      console.error('Error marking attendance:', error);
      throw error;
    }
  }

  /**
   * Update attendance record
   */
  async updateAttendanceRecord(recordId: string, updates: {
    status?: string;
    notes?: string;
    timestamp?: string;
  }, updatedBy: string): Promise<AttendanceRecord> {
    try {
      // Get existing record
      const attendanceData = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE);
      const rows = attendanceData.values || [];
      const recordIndex = parseInt(recordId) - 2; // Convert to 0-based index and account for header
      
      if (recordIndex < 0 || recordIndex >= rows.length - 1) {
        throw new Error('Attendance record not found');
      }

      const existingRow = rows[recordIndex + 1]; // +1 for header
      const rowNumber = parseInt(recordId);

      // Update the row data
      const updatedRow = [...existingRow];
      if (updates.status !== undefined) {
        updatedRow[SHEET_COLUMNS.ATTENDANCE.STATUS] = updates.status;
      }
      if (updates.notes !== undefined) {
        updatedRow[SHEET_COLUMNS.ATTENDANCE.NOTES] = updates.notes;
      }
      if (updates.timestamp !== undefined) {
        updatedRow[SHEET_COLUMNS.ATTENDANCE.TIMESTAMP] = updates.timestamp;
      }
      updatedRow[SHEET_COLUMNS.ATTENDANCE.UPDATED_DATE] = new Date().toISOString();

      // Update the specific row
      await this.sheetsService.writeSheet(
        SHEET_NAMES.ATTENDANCE,
        `A${rowNumber}:K${rowNumber}`,
        [updatedRow]
      );

      // Update session counts
      const sessionId = await this.getSessionIdByDate(updatedRow[SHEET_COLUMNS.ATTENDANCE.DATE]);
      if (sessionId) {
        await this.updateSessionCounts(sessionId);
      }

      return this.mapRowToAttendanceRecord(updatedRow, rowNumber);
    } catch (error) {
      console.error('Error updating attendance record:', error);
      throw error;
    }
  }

  /**
   * Get attendance records by session
   */
  async getAttendanceBySession(sessionId: string): Promise<AttendanceRecord[]> {
    try {
      const session = await this.getAttendanceSessionById(sessionId);
      return session?.attendees || [];
    } catch (error) {
      console.error('Error getting attendance by session:', error);
      throw error;
    }
  }

  /**
   * Get attendance records by session ID
   */
  async getAttendanceRecordsBySession(sessionId: string): Promise<AttendanceRecord[]> {
    return this.getAttendanceBySession(sessionId);
  }

  /**
   * Get attendance records by member ID
   */
  async getAttendanceRecordsByMember(memberId: string): Promise<AttendanceRecord[]> {
    try {
      const data = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE);
      const rows = data.values || [];
      
      return rows
        .slice(1) // Skip header
        .filter(row => row[SHEET_COLUMNS.ATTENDANCE.MEMBER_ID] === memberId)
        .map((row, index) => this.mapRowToAttendanceRecord(row, index + 2));
    } catch (error) {
      console.error('Error getting attendance by member:', error);
      throw error;
    }
  }

  /**
   * Get attendance records by date range
   */
  async getAttendanceRecordsByDateRange(startDate: string, endDate: string, groupName?: string): Promise<AttendanceRecord[]> {
    try {
      const data = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE);
      const rows = data.values || [];
      
      return rows
        .slice(1) // Skip header
        .filter(row => {
          const recordDate = row[SHEET_COLUMNS.ATTENDANCE.DATE];
          const recordGroup = row[SHEET_COLUMNS.ATTENDANCE.GROUP];
          
          const dateInRange = recordDate >= startDate && recordDate <= endDate;
          const groupMatches = !groupName || recordGroup === groupName;
          
          return dateInRange && groupMatches;
        })
        .map((row, index) => this.mapRowToAttendanceRecord(row, index + 2));
    } catch (error) {
      console.error('Error getting attendance by date range:', error);
      throw error;
    }
  }

  /**
   * Get all attendance records
   */
  async getAllAttendanceRecords(groupName?: string): Promise<AttendanceRecord[]> {
    try {
      const data = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE);
      const rows = data.values || [];
      
      return rows
        .slice(1) // Skip header
        .filter(row => {
          if (!groupName) return true;
          return row[SHEET_COLUMNS.ATTENDANCE.GROUP] === groupName;
        })
        .map((row, index) => this.mapRowToAttendanceRecord(row, index + 2));
    } catch (error) {
      console.error('Error getting all attendance records:', error);
      throw error;
    }
  }

  /**
   * Delete attendance session and all related records
   */
  async deleteAttendanceSession(sessionId: string): Promise<void> {
    try {
      const session = await this.getAttendanceSessionById(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      // Delete attendance records for this session
      const attendanceData = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE);
      const rows = attendanceData.values || [];
      
      // Filter out rows that match this session's date
      const filteredRows = rows.filter((row, index) => {
        if (index === 0) return true; // Keep header
        return row[SHEET_COLUMNS.ATTENDANCE.DATE] !== session.date;
      });

      // Rewrite the attendance sheet without the deleted records
      await this.sheetsService.writeSheet(SHEET_NAMES.ATTENDANCE, 'A:K', filteredRows);

      // Delete the session from sessions sheet
      const sessionData = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE_SESSIONS);
      const sessionRows = sessionData.values || [];
      const sessionRowIndex = parseInt(sessionId);
      
      if (sessionRowIndex >= 1 && sessionRowIndex < sessionRows.length) {
        const filteredSessionRows = sessionRows.filter((_, index) => index !== sessionRowIndex);
        await this.sheetsService.writeSheet(SHEET_NAMES.ATTENDANCE_SESSIONS, 'A:J', filteredSessionRows);
      }
    } catch (error) {
      console.error('Error deleting attendance session:', error);
      throw error;
    }
  }

  /**
   * Get attendance records by date
   */
  async getAttendanceByDate(date: string): Promise<AttendanceRecord[]> {
    try {
      const data = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE);
      const rows = data.values || [];
      
      return rows
        .slice(1) // Skip header
        .filter(row => row[SHEET_COLUMNS.ATTENDANCE.DATE] === date)
        .map((row, index) => this.mapRowToAttendanceRecord(row, index + 2));
    } catch (error) {
      console.error('Error getting attendance by date:', error);
      throw error;
    }
  }

  /**
   * Get attendance statistics for a date range
   */
  async getAttendanceStats(startDate: string, endDate: string, groupName?: string): Promise<AttendanceStats> {
    try {
      const sessions = await this.getAttendanceSessionsByDateRange(startDate, endDate);
      let filteredSessions = sessions;
      
      if (groupName) {
        filteredSessions = sessions.filter(s => s.group === groupName);
      }

      // Aggregate statistics
      const totalPresent = filteredSessions.reduce((sum, s) => sum + s.presentCount, 0);
      const totalAbsent = filteredSessions.reduce((sum, s) => sum + s.absentCount, 0);
      const totalExcused = filteredSessions.reduce((sum, s) => sum + s.excusedCount, 0);
      const totalMembers = totalPresent + totalAbsent + totalExcused;

      // Group statistics
      const groupStats = new Map<string, any>();
      
      filteredSessions.forEach(session => {
        session.attendees.forEach(record => {
          const groupName = record.group;
          if (!groupStats.has(groupName)) {
            groupStats.set(groupName, {
              groupName,
              totalMembers: 0,
              present: 0,
              absent: 0,
              excused: 0,
            });
          }

          const stats = groupStats.get(groupName);
          stats.totalMembers++;
          
          switch (record.status) {
            case 'present':
              stats.present++;
              break;
            case 'absent':
              stats.absent++;
              break;
            case 'excused':
              stats.excused++;
              break;
          }
        });
      });

      // Calculate attendance rates
      const byGroup = Array.from(groupStats.values()).map(stats => ({
        ...stats,
        attendanceRate: stats.totalMembers > 0 ? (stats.present / stats.totalMembers) * 100 : 0,
      }));

      return {
        totalMembers,
        totalPresent,
        totalAbsent,
        totalExcused,
        attendanceRate: totalMembers > 0 ? (totalPresent / totalMembers) * 100 : 0,
        byGroup,
      };
    } catch (error) {
      console.error('Error getting attendance stats:', error);
      throw error;
    }
  }

  /**
   * Update session counts based on attendance records
   */
  private async updateSessionCounts(sessionId: string): Promise<void> {
    try {
      const session = await this.getAttendanceSessionById(sessionId);
      if (!session) return;

      const presentCount = session.attendees.filter(a => a.status === 'present').length;
      const absentCount = session.attendees.filter(a => a.status === 'absent').length;
      const excusedCount = session.attendees.filter(a => a.status === 'excused').length;
      const totalCount = presentCount + absentCount + excusedCount;

      const rowNumber = parseInt(sessionId) + 1; // Convert to 1-based row number
      
      // Get existing session data
      const sessionData = await this.sheetsService.readSheet(SHEET_NAMES.ATTENDANCE_SESSIONS);
      const sessionRow = sessionData.values?.[parseInt(sessionId)]; // sessionId is 0-based index
      
      if (sessionRow) {
        const updatedRow = [...sessionRow];
        updatedRow[SHEET_COLUMNS.ATTENDANCE_SESSIONS.TOTAL_COUNT] = totalCount.toString();
        updatedRow[SHEET_COLUMNS.ATTENDANCE_SESSIONS.PRESENT_COUNT] = presentCount.toString();
        updatedRow[SHEET_COLUMNS.ATTENDANCE_SESSIONS.ABSENT_COUNT] = absentCount.toString();
        updatedRow[SHEET_COLUMNS.ATTENDANCE_SESSIONS.EXCUSED_COUNT] = excusedCount.toString();
        updatedRow[SHEET_COLUMNS.ATTENDANCE_SESSIONS.UPDATED_DATE] = new Date().toISOString();

        await this.sheetsService.writeSheet(
          SHEET_NAMES.ATTENDANCE_SESSIONS,
          `A${rowNumber + 1}:J${rowNumber + 1}`,
          [updatedRow]
        );
      }
    } catch (error) {
      console.error('Error updating session counts:', error);
    }
  }

  /**
   * Get session ID by date
   */
  private async getSessionIdByDate(date: string): Promise<string | null> {
    try {
      const sessions = await this.getAllAttendanceSessions();
      const session = sessions.find(s => s.date === date);
      return session?.id || null;
    } catch (error) {
      console.error('Error getting session ID by date:', error);
      return null;
    }
  }

  /**
   * Map sheet row to AttendanceRecord object
   */
  private mapRowToAttendanceRecord(row: string[], rowNumber: number): AttendanceRecord {
    const cols = SHEET_COLUMNS.ATTENDANCE;
    
    return {
      id: rowNumber.toString(),
      date: row[cols.DATE] || '',
      memberId: row[cols.MEMBER_ID] || '',
      membershipNumber: row[cols.MEMBERSHIP_NUMBER] || undefined,
      fullName: row[cols.FULL_NAME] || '',
      group: row[cols.GROUP] || '',
      status: (row[cols.STATUS] as any) || 'absent',
      timestamp: row[cols.TIMESTAMP] || '',
      markedBy: row[cols.MARKED_BY] || '',
      notes: row[cols.NOTES] || undefined,
      createdDate: row[cols.CREATED_DATE] || new Date().toISOString(),
      updatedDate: row[cols.UPDATED_DATE] || undefined,
    };
  }

  /**
   * Map sheet row to AttendanceSession object
   */
  private mapRowToAttendanceSession(row: string[], rowNumber: number): AttendanceSession {
    const cols = SHEET_COLUMNS.ATTENDANCE_SESSIONS;
    
    return {
      id: rowNumber.toString(),
      date: row[cols.DATE] || '',
      sessionName: row[cols.SESSION_NAME] || '',
      group: row[cols.GROUP] || undefined,
      attendees: [], // Will be populated by calling method
      totalCount: parseInt(row[cols.TOTAL_COUNT]) || 0,
      presentCount: parseInt(row[cols.PRESENT_COUNT]) || 0,
      absentCount: parseInt(row[cols.ABSENT_COUNT]) || 0,
      excusedCount: parseInt(row[cols.EXCUSED_COUNT]) || 0,
      createdBy: row[cols.CREATED_BY] || '',
      createdDate: row[cols.CREATED_DATE] || new Date().toISOString(),
      updatedDate: row[cols.UPDATED_DATE] || undefined,
    };
  }
}