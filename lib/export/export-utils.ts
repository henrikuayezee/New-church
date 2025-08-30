import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import Papa from 'papaparse';
import { 
  AttendanceStats, 
  MemberEngagementMetrics, 
  GroupAnalytics, 
  AttendanceTrend, 
  GeneratedReport,
  Member,
  AttendanceRecord,
  AttendanceSession
} from '@/types';

// CSV Export Functions
export const exportToCSV = (data: any[], filename: string) => {
  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

export const exportMembersToCSV = (members: Member[]) => {
  const csvData = members.map(member => ({
    'Membership Number': member.membershipNumber || '',
    'Full Name': member.fullName,
    'First Name': member.firstName,
    'Last Name': member.lastName,
    'Email': member.email || '',
    'Phone': member.phone || '',
    'Date of Birth': member.dateOfBirth || '',
    'Gender': member.gender || '',
    'Group': member.group || '',
    'Status': member.status,
    'Address': member.address || '',
    'Emergency Contact': member.emergencyContact || '',
    'Emergency Phone': member.emergencyPhone || '',
    'Join Date': member.joinDate || '',
    'Notes': member.notes || '',
    'Created Date': member.createdDate,
    'Updated Date': member.updatedDate || '',
  }));
  
  exportToCSV(csvData, 'members-export');
};

export const exportAttendanceToCSV = (records: AttendanceRecord[]) => {
  const csvData = records.map(record => ({
    'Date': record.date,
    'Member ID': record.memberId,
    'Membership Number': record.membershipNumber || '',
    'Full Name': record.fullName,
    'Group': record.group,
    'Status': record.status,
    'Timestamp': record.timestamp,
    'Marked By': record.markedBy,
    'Notes': record.notes || '',
    'Created Date': record.createdDate,
    'Updated Date': record.updatedDate || '',
  }));
  
  exportToCSV(csvData, 'attendance-export');
};

export const exportSessionsToCSV = (sessions: AttendanceSession[]) => {
  const csvData = sessions.map(session => ({
    'Date': session.date,
    'Session Name': session.sessionName,
    'Group': session.group || 'All Groups',
    'Total Count': session.totalCount,
    'Present Count': session.presentCount,
    'Absent Count': session.absentCount,
    'Excused Count': session.excusedCount,
    'Attendance Rate': `${Math.round((session.presentCount / session.totalCount) * 100)}%`,
    'Created By': session.createdBy,
    'Created Date': session.createdDate,
  }));
  
  exportToCSV(csvData, 'sessions-export');
};

export const exportEngagementToCSV = (metrics: MemberEngagementMetrics[]) => {
  const csvData = metrics.map(metric => ({
    'Member Name': metric.memberName,
    'Membership Number': metric.membershipNumber || '',
    'Group': metric.group,
    'Total Sessions': metric.totalSessions,
    'Attended Sessions': metric.attendedSessions,
    'Attendance Rate': `${metric.attendanceRate}%`,
    'Last Attendance': metric.lastAttendance || 'Never',
    'Streak Count': metric.streakCount,
    'Engagement Score': metric.engagementScore,
    'Status': metric.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
  }));
  
  exportToCSV(csvData, 'engagement-export');
};

// Excel Export Functions
export const exportToExcel = (data: any[], filename: string, sheetName: string = 'Sheet1') => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  
  // Set column widths
  const maxWidth = Object.keys(data[0] || {}).reduce((w, name) => {
    return Math.max(w, name.length, 15);
  }, 10);
  
  worksheet['!cols'] = Array(Object.keys(data[0] || {}).length).fill({ wch: maxWidth });
  
  XLSX.writeFile(workbook, `${filename}.xlsx`);
};

export const exportMembersToExcel = (members: Member[]) => {
  const excelData = members.map(member => ({
    'Membership Number': member.membershipNumber || '',
    'Full Name': member.fullName,
    'First Name': member.firstName,
    'Last Name': member.lastName,
    'Email': member.email || '',
    'Phone': member.phone || '',
    'Date of Birth': member.dateOfBirth || '',
    'Gender': member.gender || '',
    'Group': member.group || '',
    'Status': member.status,
    'Address': member.address || '',
    'Emergency Contact': member.emergencyContact || '',
    'Emergency Phone': member.emergencyPhone || '',
    'Join Date': member.joinDate || '',
    'Notes': member.notes || '',
    'Created Date': member.createdDate,
    'Updated Date': member.updatedDate || '',
  }));
  
  exportToExcel(excelData, 'members-export', 'Members');
};

export const exportAttendanceReportToExcel = (report: GeneratedReport) => {
  const workbook = XLSX.utils.book_new();
  
  // Summary sheet
  const summaryData = [
    { Metric: 'Total Members', Value: report.data.summary.totalMembers },
    { Metric: 'Total Present', Value: report.data.summary.totalPresent },
    { Metric: 'Total Absent', Value: report.data.summary.totalAbsent },
    { Metric: 'Total Excused', Value: report.data.summary.totalExcused },
    { Metric: 'Attendance Rate', Value: `${Math.round(report.data.summary.attendanceRate)}%` },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
  
  // Trends sheet
  if (report.data.trends && report.data.trends.length > 0) {
    const trendsData = report.data.trends.map(trend => ({
      'Date': trend.date,
      'Session Name': trend.sessionName,
      'Total Attendees': trend.totalAttendees,
      'Present Count': trend.presentCount,
      'Absent Count': trend.absentCount,
      'Excused Count': trend.excusedCount,
      'Attendance Rate': `${trend.attendanceRate}%`,
    }));
    const trendsSheet = XLSX.utils.json_to_sheet(trendsData);
    XLSX.utils.book_append_sheet(workbook, trendsSheet, 'Trends');
  }
  
  // Group performance sheet
  if (report.data.summary.byGroup && report.data.summary.byGroup.length > 0) {
    const groupData = report.data.summary.byGroup.map(group => ({
      'Group Name': group.groupName,
      'Total Members': group.totalMembers,
      'Present': group.present,
      'Absent': group.absent,
      'Excused': group.excused,
      'Attendance Rate': `${Math.round(group.attendanceRate)}%`,
    }));
    const groupSheet = XLSX.utils.json_to_sheet(groupData);
    XLSX.utils.book_append_sheet(workbook, groupSheet, 'Groups');
  }
  
  // Member engagement sheet
  if (report.data.memberEngagement && report.data.memberEngagement.length > 0) {
    const engagementData = report.data.memberEngagement.map(member => ({
      'Member Name': member.memberName,
      'Membership Number': member.membershipNumber || '',
      'Group': member.group,
      'Total Sessions': member.totalSessions,
      'Attended Sessions': member.attendedSessions,
      'Attendance Rate': `${member.attendanceRate}%`,
      'Last Attendance': member.lastAttendance || 'Never',
      'Streak Count': member.streakCount,
      'Engagement Score': member.engagementScore,
      'Status': member.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
    }));
    const engagementSheet = XLSX.utils.json_to_sheet(engagementData);
    XLSX.utils.book_append_sheet(workbook, engagementSheet, 'Engagement');
  }
  
  XLSX.writeFile(workbook, `${report.name.replace(/[^a-z0-9]/gi, '_')}.xlsx`);
};

export const exportGroupAnalyticsToExcel = (groups: GroupAnalytics[]) => {
  const workbook = XLSX.utils.book_new();
  
  // Group summary sheet
  const summaryData = groups.map(group => ({
    'Group Name': group.groupName,
    'Total Members': group.totalMembers,
    'Active Members': group.activeMembers,
    'Average Attendance Rate': `${Math.round(group.averageAttendanceRate)}%`,
    'Total Sessions': group.totalSessions,
    'Best Session Rate': group.bestAttendanceSession ? `${group.bestAttendanceSession.attendanceRate}%` : 'N/A',
    'Best Session Date': group.bestAttendanceSession ? group.bestAttendanceSession.date : 'N/A',
    'Worst Session Rate': group.worstAttendanceSession ? `${group.worstAttendanceSession.attendanceRate}%` : 'N/A',
    'Worst Session Date': group.worstAttendanceSession ? group.worstAttendanceSession.date : 'N/A',
  }));
  const summarySheet = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Group Summary');
  
  // Individual group trends
  groups.forEach((group, index) => {
    if (group.trends && group.trends.length > 0) {
      const trendsData = group.trends.map(trend => ({
        'Date': trend.date,
        'Session Name': trend.sessionName,
        'Total Attendees': trend.totalAttendees,
        'Present': trend.presentCount,
        'Absent': trend.absentCount,
        'Excused': trend.excusedCount,
        'Attendance Rate': `${trend.attendanceRate}%`,
      }));
      const sheetName = `${group.groupName.substring(0, 20)} Trends`;
      const trendsSheet = XLSX.utils.json_to_sheet(trendsData);
      XLSX.utils.book_append_sheet(workbook, trendsSheet, sheetName);
    }
  });
  
  XLSX.writeFile(workbook, 'group-analytics-export.xlsx');
};

// Utility functions for formatting
export const formatDateForExport = (date: Date | string) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

export const formatPercentage = (value: number) => {
  return `${Math.round(value)}%`;
};

export const getEngagementStatusLabel = (status: string) => {
  return status.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
};

// Validation function for export data
export const validateExportData = (data: any[]): boolean => {
  if (!Array.isArray(data)) return false;
  if (data.length === 0) return false;
  
  // Check if all items have at least one property
  return data.every(item => 
    typeof item === 'object' && 
    item !== null && 
    Object.keys(item).length > 0
  );
};

// Generate filename with timestamp
export const generateFilename = (baseName: string, extension: string = '') => {
  const timestamp = new Date().toISOString()
    .replace(/[:.]/g, '-')
    .substring(0, 19);
  return `${baseName}_${timestamp}${extension}`;
};