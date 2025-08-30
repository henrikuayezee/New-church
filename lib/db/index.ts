/**
 * Database layer factory
 * Automatically switches between Google Sheets and mock data based on configuration
 */

import { createGoogleSheetsService } from './google-sheets';
import { UserRepository } from './user-repository';
import { MemberRepository } from './member-repository';
import { AttendanceRepository } from './attendance-repository';
import { User, Member, MemberGroup, AttendanceRecord, AttendanceSession, AttendanceStats } from '@/types';
import bcrypt from 'bcryptjs';

// Mock user data (fallback when Google Sheets is not configured)
const MOCK_USERS: User[] = [
  {
    id: '1',
    username: 'admin',
    email: 'admin@church.com',
    fullName: 'System Administrator',
    role: 'super_admin',
    isActive: true,
    mustChangePassword: false,
    createdDate: new Date().toISOString(),
  },
  {
    id: '2',
    username: 'pastor',
    email: 'pastor@church.com', 
    fullName: 'Pastor Smith',
    role: 'admin',
    isActive: true,
    mustChangePassword: false,
    createdDate: new Date().toISOString(),
  },
  {
    id: '3',
    username: 'staff',
    email: 'staff@church.com',
    fullName: 'Church Staff', 
    role: 'staff',
    isActive: true,
    mustChangePassword: true,
    createdDate: new Date().toISOString(),
  },
];

// Mock member data (fallback when Google Sheets is not configured)
const MOCK_MEMBERS: Member[] = [
  {
    id: '1',
    membershipNumber: '0001',
    firstName: 'John',
    lastName: 'Smith',
    fullName: 'John Smith',
    group: 'Adult Ministry',
    email: 'john.smith@email.com',
    phone: '555-0101',
    dateOfBirth: '1985-03-15',
    gender: 'male',
    status: 'active',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
  },
  {
    id: '2',
    membershipNumber: '0002',
    firstName: 'Mary',
    lastName: 'Johnson',
    fullName: 'Mary Johnson',
    group: 'Women Ministry',
    email: 'mary.johnson@email.com',
    phone: '555-0102',
    dateOfBirth: '1978-08-22',
    gender: 'female',
    status: 'active',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
  },
  {
    id: '3',
    membershipNumber: '0003',
    firstName: 'David',
    lastName: 'Williams',
    fullName: 'David Williams',
    group: 'Youth Ministry',
    email: 'david.williams@email.com',
    phone: '555-0103',
    dateOfBirth: '2005-12-10',
    gender: 'male',
    status: 'active',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
  },
];

// Mock groups data
const MOCK_GROUPS: MemberGroup[] = [
  {
    id: '1',
    name: 'Adult Ministry',
    description: 'Ministry for adults 18 and above',
    color: '#3B82F6',
    isActive: true,
    memberCount: 1,
    createdDate: new Date().toISOString(),
  },
  {
    id: '2',
    name: 'Women Ministry',
    description: 'Ministry for women of all ages',
    color: '#EC4899',
    isActive: true,
    memberCount: 1,
    createdDate: new Date().toISOString(),
  },
  {
    id: '3',
    name: 'Youth Ministry',
    description: 'Ministry for youth and teenagers',
    color: '#10B981',
    isActive: true,
    memberCount: 1,
    createdDate: new Date().toISOString(),
  },
];

// Mock attendance data
const MOCK_ATTENDANCE_SESSIONS: AttendanceSession[] = [
  {
    id: '1',
    date: new Date().toISOString().split('T')[0],
    sessionName: 'Sunday Service',
    attendees: [],
    totalCount: 3,
    presentCount: 2,
    absentCount: 1,
    excusedCount: 0,
    createdBy: '1',
    createdDate: new Date().toISOString(),
  },
];

const MOCK_ATTENDANCE_RECORDS: AttendanceRecord[] = [
  {
    id: '1',
    date: new Date().toISOString().split('T')[0],
    memberId: '1',
    membershipNumber: '0001',
    fullName: 'John Smith',
    group: 'Adult Ministry',
    status: 'present',
    timestamp: new Date().toISOString(),
    markedBy: '1',
    createdDate: new Date().toISOString(),
  },
  {
    id: '2',
    date: new Date().toISOString().split('T')[0],
    memberId: '2',
    membershipNumber: '0002',
    fullName: 'Mary Johnson',
    group: 'Women Ministry',
    status: 'present',
    timestamp: new Date().toISOString(),
    markedBy: '1',
    createdDate: new Date().toISOString(),
  },
  {
    id: '3',
    date: new Date().toISOString().split('T')[0],
    memberId: '3',
    membershipNumber: '0003',
    fullName: 'David Williams',
    group: 'Youth Ministry',
    status: 'absent',
    timestamp: new Date().toISOString(),
    markedBy: '1',
    createdDate: new Date().toISOString(),
  },
];

// Mock password hashes for the mock users
const MOCK_PASSWORD_HASHES: Record<string, string> = {};

// Initialize mock password hashes
async function initializeMockPasswords() {
  if (Object.keys(MOCK_PASSWORD_HASHES).length === 0) {
    MOCK_PASSWORD_HASHES.admin = await bcrypt.hash('admin123', 10);
    MOCK_PASSWORD_HASHES.pastor = await bcrypt.hash('pastor123', 10);
    MOCK_PASSWORD_HASHES.staff = await bcrypt.hash('staff123', 10);
  }
}

class MockUserRepository {
  private users: User[] = [...MOCK_USERS];
  
  async getAllUsers(): Promise<User[]> {
    return this.users;
  }

  async getUserByUsername(username: string): Promise<User | null> {
    return this.users.find(user => user.username === username) || null;
  }

  async getUserById(id: string): Promise<User | null> {
    return this.users.find(user => user.id === id) || null;
  }

  async createUser(userData: {
    username: string;
    password: string;
    role: string;
    fullName: string;
    email: string;
    mustChangePassword?: boolean;
  }): Promise<User> {
    const newUser: User = {
      id: (this.users.length + 1).toString(),
      username: userData.username,
      email: userData.email,
      fullName: userData.fullName,
      role: userData.role as any,
      isActive: true,
      mustChangePassword: userData.mustChangePassword || false,
      createdDate: new Date().toISOString(),
    };

    this.users.push(newUser);
    MOCK_PASSWORD_HASHES[userData.username] = await bcrypt.hash(userData.password, 10);
    
    return newUser;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    const userIndex = this.users.findIndex(user => user.id === id);
    if (userIndex === -1) return null;

    this.users[userIndex] = { ...this.users[userIndex], ...updates };
    return this.users[userIndex];
  }

  async updateUserPassword(username: string, newPassword: string): Promise<boolean> {
    const user = await this.getUserByUsername(username);
    if (!user) return false;

    MOCK_PASSWORD_HASHES[username] = await bcrypt.hash(newPassword, 10);
    
    // Update must_change_password to false
    const userIndex = this.users.findIndex(u => u.username === username);
    if (userIndex !== -1) {
      this.users[userIndex].mustChangePassword = false;
    }
    
    return true;
  }

  async verifyPassword(username: string, password: string): Promise<User | null> {
    await initializeMockPasswords();
    
    const user = await this.getUserByUsername(username);
    if (!user || !user.isActive) return null;

    const hashedPassword = MOCK_PASSWORD_HASHES[username];
    if (!hashedPassword) return null;

    const isValid = await bcrypt.compare(password, hashedPassword);
    return isValid ? user : null;
  }

  async updateLastLogin(username: string): Promise<void> {
    const userIndex = this.users.findIndex(user => user.username === username);
    if (userIndex !== -1) {
      this.users[userIndex].lastLogin = new Date().toISOString();
    }
  }

  async deleteUser(id: string): Promise<boolean> {
    const userIndex = this.users.findIndex(user => user.id === id);
    if (userIndex === -1) return false;

    this.users[userIndex].isActive = false;
    return true;
  }

  async initializeDefaultUsers(): Promise<void> {
    // Mock data is already initialized
  }
}

class MockMemberRepository {
  private members: Member[] = [...MOCK_MEMBERS];
  private groups: MemberGroup[] = [...MOCK_GROUPS];

  async getAllMembers(): Promise<Member[]> {
    return this.members;
  }

  async getMemberById(id: string): Promise<Member | null> {
    return this.members.find(member => member.id === id) || null;
  }

  async getMemberByMembershipNumber(membershipNumber: string): Promise<Member | null> {
    return this.members.find(member => member.membershipNumber === membershipNumber) || null;
  }

  async createMember(memberData: any, createdBy: string): Promise<Member> {
    const newMember: Member = {
      id: (this.members.length + 1).toString(),
      membershipNumber: memberData.membershipNumber || this.generateMembershipNumber(),
      firstName: memberData.firstName,
      lastName: memberData.lastName,
      fullName: `${memberData.firstName} ${memberData.lastName}`,
      group: memberData.group,
      email: memberData.email,
      phone: memberData.phone,
      dateOfBirth: memberData.dateOfBirth,
      gender: memberData.gender,
      address: memberData.address,
      emergencyContact: memberData.emergencyContact,
      emergencyPhone: memberData.emergencyPhone,
      joinDate: memberData.joinDate || new Date().toISOString(),
      status: 'active',
      notes: memberData.notes,
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
      createdBy,
      updatedBy: createdBy,
    };

    this.members.push(newMember);
    return newMember;
  }

  async updateMember(id: string, updates: any, updatedBy: string): Promise<Member | null> {
    const memberIndex = this.members.findIndex(member => member.id === id);
    if (memberIndex === -1) return null;

    const updatedMember = {
      ...this.members[memberIndex],
      ...updates,
      updatedDate: new Date().toISOString(),
      updatedBy,
    };

    // Recalculate full name if first or last name changed
    if (updates.firstName || updates.lastName) {
      updatedMember.fullName = `${updatedMember.firstName} ${updatedMember.lastName}`;
    }

    this.members[memberIndex] = updatedMember;
    return updatedMember;
  }

  async deleteMember(id: string, deletedBy: string): Promise<boolean> {
    const updatedMember = await this.updateMember(id, { status: 'inactive' }, deletedBy);
    return updatedMember !== null;
  }

  async getAllGroups(): Promise<MemberGroup[]> {
    // Update member counts
    this.groups.forEach(group => {
      group.memberCount = this.members.filter(m => m.group === group.name && m.status === 'active').length;
    });
    return this.groups;
  }

  async getGroupById(id: string): Promise<MemberGroup | null> {
    return this.groups.find(group => group.id === id) || null;
  }

  async createGroup(groupData: any): Promise<MemberGroup> {
    const newGroup: MemberGroup = {
      id: (this.groups.length + 1).toString(),
      name: groupData.name,
      description: groupData.description,
      color: groupData.color || '#3B82F6',
      isActive: true,
      memberCount: 0,
      createdDate: new Date().toISOString(),
    };

    this.groups.push(newGroup);
    return newGroup;
  }

  async updateGroup(id: string, updates: any): Promise<MemberGroup | null> {
    const groupIndex = this.groups.findIndex(group => group.id === id);
    if (groupIndex === -1) return null;

    this.groups[groupIndex] = {
      ...this.groups[groupIndex],
      ...updates,
      updatedDate: new Date().toISOString(),
    };

    return this.groups[groupIndex];
  }

  async getMembersByGroup(groupName: string): Promise<Member[]> {
    return this.members.filter(member => member.group === groupName);
  }

  async searchMembers(criteria: any): Promise<Member[]> {
    let members = [...this.members];

    if (criteria.search) {
      const searchTerm = criteria.search.toLowerCase();
      members = members.filter(member =>
        member.fullName.toLowerCase().includes(searchTerm) ||
        member.email?.toLowerCase().includes(searchTerm) ||
        member.membershipNumber?.toLowerCase().includes(searchTerm) ||
        member.phone?.toLowerCase().includes(searchTerm)
      );
    }

    if (criteria.group) {
      members = members.filter(member => member.group === criteria.group);
    }

    if (criteria.status) {
      members = members.filter(member => member.status === criteria.status);
    }

    if (criteria.offset) {
      members = members.slice(criteria.offset);
    }

    if (criteria.limit) {
      members = members.slice(0, criteria.limit);
    }

    return members;
  }

  private generateMembershipNumber(): string {
    const existingNumbers = this.members
      .map(m => m.membershipNumber)
      .filter(Boolean)
      .map(num => parseInt(num!))
      .filter(num => !isNaN(num));

    const maxNumber = Math.max(0, ...existingNumbers);
    return (maxNumber + 1).toString().padStart(4, '0');
  }
}

class MockAttendanceRepository {
  private attendanceSessions: AttendanceSession[] = [...MOCK_ATTENDANCE_SESSIONS];
  private attendanceRecords: AttendanceRecord[] = [...MOCK_ATTENDANCE_RECORDS];

  constructor() {
    // Link attendance records to sessions
    this.attendanceSessions[0].attendees = this.attendanceRecords;
  }

  async createAttendanceSession(sessionData: any, createdBy: string): Promise<AttendanceSession> {
    const newSession: AttendanceSession = {
      id: (this.attendanceSessions.length + 1).toString(),
      date: sessionData.date,
      sessionName: sessionData.sessionName,
      group: sessionData.group,
      attendees: [],
      totalCount: 0,
      presentCount: 0,
      absentCount: 0,
      excusedCount: 0,
      createdBy,
      createdDate: new Date().toISOString(),
    };

    this.attendanceSessions.push(newSession);
    return newSession;
  }

  async getAllAttendanceSessions(): Promise<AttendanceSession[]> {
    // Update attendee counts
    return this.attendanceSessions.map(session => {
      const attendees = this.attendanceRecords.filter(record => record.date === session.date);
      return {
        ...session,
        attendees,
        totalCount: attendees.length,
        presentCount: attendees.filter(a => a.status === 'present').length,
        absentCount: attendees.filter(a => a.status === 'absent').length,
        excusedCount: attendees.filter(a => a.status === 'excused').length,
      };
    });
  }

  async getAttendanceSessionById(id: string): Promise<AttendanceSession | null> {
    const sessions = await this.getAllAttendanceSessions();
    return sessions.find(session => session.id === id) || null;
  }

  async getAttendanceSessionsByDateRange(startDate: string, endDate: string): Promise<AttendanceSession[]> {
    const sessions = await this.getAllAttendanceSessions();
    return sessions.filter(session => 
      session.date >= startDate && session.date <= endDate
    );
  }

  async markAttendance(attendanceData: any, markedBy: string, member: any): Promise<AttendanceRecord> {
    // Get the session first
    const session = await this.getAttendanceSessionById(attendanceData.sessionId);
    
    // Check if attendance already exists
    const existingIndex = this.attendanceRecords.findIndex(
      record => record.memberId === attendanceData.memberId && 
                record.date === session?.date
    );

    const now = new Date().toISOString();

    if (existingIndex >= 0) {
      // Update existing record
      this.attendanceRecords[existingIndex] = {
        ...this.attendanceRecords[existingIndex],
        status: attendanceData.status,
        notes: attendanceData.notes,
        timestamp: now,
        updatedDate: now,
      };
      return this.attendanceRecords[existingIndex];
    } else {
      // Create new record (session already fetched above)
      if (!session) {
        throw new Error('Session not found');
      }

      const newRecord: AttendanceRecord = {
        id: (this.attendanceRecords.length + 1).toString(),
        date: session.date,
        memberId: attendanceData.memberId,
        membershipNumber: member.membershipNumber,
        fullName: member.fullName,
        group: member.group,
        status: attendanceData.status,
        timestamp: now,
        markedBy,
        notes: attendanceData.notes,
        createdDate: now,
      };

      this.attendanceRecords.push(newRecord);
      return newRecord;
    }
  }

  async getAttendanceBySession(sessionId: string): Promise<AttendanceRecord[]> {
    const session = await this.getAttendanceSessionById(sessionId);
    return session?.attendees || [];
  }

  async getAttendanceByDate(date: string): Promise<AttendanceRecord[]> {
    return this.attendanceRecords.filter(record => record.date === date);
  }

  async getAttendanceStats(startDate: string, endDate: string, groupName?: string): Promise<AttendanceStats> {
    const sessions = await this.getAttendanceSessionsByDateRange(startDate, endDate);
    let filteredRecords = this.attendanceRecords.filter(
      record => record.date >= startDate && record.date <= endDate
    );

    if (groupName) {
      filteredRecords = filteredRecords.filter(record => record.group === groupName);
    }

    const totalPresent = filteredRecords.filter(r => r.status === 'present').length;
    const totalAbsent = filteredRecords.filter(r => r.status === 'absent').length;
    const totalExcused = filteredRecords.filter(r => r.status === 'excused').length;
    const totalMembers = totalPresent + totalAbsent + totalExcused;

    // Group statistics
    const groupStats = new Map<string, any>();
    
    filteredRecords.forEach(record => {
      const group = record.group;
      if (!groupStats.has(group)) {
        groupStats.set(group, {
          groupName: group,
          totalMembers: 0,
          present: 0,
          absent: 0,
          excused: 0,
        });
      }

      const stats = groupStats.get(group);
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
  }

  // Additional methods to match AttendanceRepository interface
  async getAttendanceRecordsBySession(sessionId: string): Promise<AttendanceRecord[]> {
    return this.getAttendanceBySession(sessionId);
  }

  async getAttendanceRecordsByMember(memberId: string): Promise<AttendanceRecord[]> {
    return this.attendanceRecords.filter(record => record.memberId === memberId);
  }

  async getAttendanceRecordsByDateRange(startDate: string, endDate: string, groupName?: string): Promise<AttendanceRecord[]> {
    let filteredRecords = this.attendanceRecords.filter(
      record => record.date >= startDate && record.date <= endDate
    );

    if (groupName) {
      filteredRecords = filteredRecords.filter(record => record.group === groupName);
    }

    return filteredRecords;
  }

  async getAllAttendanceRecords(groupName?: string): Promise<AttendanceRecord[]> {
    if (!groupName) {
      return this.attendanceRecords;
    }
    return this.attendanceRecords.filter(record => record.group === groupName);
  }

  async deleteAttendanceSession(sessionId: string): Promise<void> {
    const sessionIndex = this.attendanceSessions.findIndex(session => session.id === sessionId);
    if (sessionIndex === -1) {
      throw new Error('Session not found');
    }

    const session = this.attendanceSessions[sessionIndex];
    
    // Remove attendance records for this session
    this.attendanceRecords = this.attendanceRecords.filter(
      record => record.date !== session.date
    );
    
    // Remove the session
    this.attendanceSessions.splice(sessionIndex, 1);
  }
}

// Database service factory
class DatabaseService {
  private userRepository: UserRepository | MockUserRepository | null = null;
  private memberRepository: MemberRepository | MockMemberRepository | null = null;
  private attendanceRepository: AttendanceRepository | MockAttendanceRepository | null = null;
  private isGoogleSheetsConfigured = false;

  async initialize(): Promise<void> {
    const sheetsService = createGoogleSheetsService();
    
    if (sheetsService) {
      try {
        const isConnected = await sheetsService.initialize();
        if (isConnected) {
          console.log('Using Google Sheets for data storage');
          this.userRepository = new UserRepository(sheetsService);
          this.memberRepository = new MemberRepository(sheetsService);
          this.attendanceRepository = new AttendanceRepository(sheetsService);
          this.isGoogleSheetsConfigured = true;
          
          // Initialize sheets structure and default users
          await sheetsService.initializeSheets();
          await this.userRepository.initializeDefaultUsers();
          
          return;
        }
      } catch (error) {
        console.warn('Failed to initialize Google Sheets, falling back to mock data:', error);
      }
    }

    console.log('Using mock data for development');
    this.userRepository = new MockUserRepository();
    this.memberRepository = new MockMemberRepository();
    this.attendanceRepository = new MockAttendanceRepository();
    this.isGoogleSheetsConfigured = false;
  }

  getUserRepository(): UserRepository | MockUserRepository {
    if (!this.userRepository) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.userRepository;
  }

  getMemberRepository(): MemberRepository | MockMemberRepository {
    if (!this.memberRepository) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.memberRepository;
  }

  getAttendanceRepository(): AttendanceRepository | MockAttendanceRepository {
    if (!this.attendanceRepository) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.attendanceRepository;
  }

  isUsingGoogleSheets(): boolean {
    return this.isGoogleSheetsConfigured;
  }

  getConnectionStatus(): {
    connected: boolean;
    source: 'google-sheets' | 'mock-data';
    message: string;
  } {
    return {
      connected: true,
      source: this.isGoogleSheetsConfigured ? 'google-sheets' : 'mock-data',
      message: this.isGoogleSheetsConfigured 
        ? 'Connected to Google Sheets'
        : 'Using mock data (Google Sheets not configured)',
    };
  }
}

// Global database service instance
const dbService = new DatabaseService();

// Auto-initialize on server start
if (typeof window === 'undefined') {
  dbService.initialize().catch(error => {
    console.error('Failed to initialize database service:', error);
  });
}

export { dbService };