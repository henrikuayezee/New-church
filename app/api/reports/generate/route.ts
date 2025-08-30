import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { GeneratedReport, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schema
const generateReportSchema = z.object({
  type: z.enum(['attendance_summary', 'member_engagement', 'group_comparison', 'growth_analysis']),
  name: z.string().min(1, 'Report name is required'),
  parameters: z.object({
    dateRange: z.object({
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date format'),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date format'),
    }),
    groups: z.array(z.string()).optional(),
    includeCharts: z.boolean().default(true),
    includeDetails: z.boolean().default(true),
  }),
  format: z.enum(['pdf', 'excel', 'csv']).default('pdf'),
});

// POST /api/reports/generate - Generate a new report
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check permissions
    if (!session.user.permissions?.includes('all') && 
        !session.user.permissions?.includes('generate_reports') &&
        !session.user.permissions?.includes('view_analytics')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const validatedData = generateReportSchema.parse(body);

    const { type, name, parameters, format } = validatedData;
    
    // Validate date range
    const startDate = new Date(parameters.dateRange.startDate);
    const endDate = new Date(parameters.dateRange.endDate);
    
    if (startDate > endDate) {
      return NextResponse.json(
        { success: false, error: 'Start date must be before end date' },
        { status: 400 }
      );
    }

    // Get repositories
    const memberRepository = dbService.getMemberRepository();
    const attendanceRepository = dbService.getAttendanceRepository();
    
    // Generate report data based on type
    const reportData = await generateReportData(
      type, 
      parameters, 
      memberRepository, 
      attendanceRepository
    );

    // Create report object
    const report: GeneratedReport = {
      id: `report_${Date.now()}`,
      templateId: type,
      name,
      generatedDate: new Date().toISOString(),
      generatedBy: session.user.fullName || session.user.username,
      parameters,
      data: reportData,
      exportFormats: [format],
    };

    return NextResponse.json({
      success: true,
      data: report,
      message: 'Report generated successfully',
    });

  } catch (error) {
    console.error('Generate report error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid input data',
          details: error.errors 
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function generateReportData(
  type: string,
  parameters: any,
  memberRepository: any,
  attendanceRepository: any
) {
  const { dateRange, groups } = parameters;

  switch (type) {
    case 'attendance_summary':
      return await generateAttendanceSummaryData(
        dateRange,
        groups,
        memberRepository,
        attendanceRepository
      );
    
    case 'member_engagement':
      return await generateMemberEngagementData(
        dateRange,
        groups,
        memberRepository,
        attendanceRepository
      );
    
    case 'group_comparison':
      return await generateGroupComparisonData(
        dateRange,
        groups,
        memberRepository,
        attendanceRepository
      );
    
    case 'growth_analysis':
      return await generateGrowthAnalysisData(
        dateRange,
        groups,
        memberRepository,
        attendanceRepository
      );
    
    default:
      throw new Error('Invalid report type');
  }
}

async function generateAttendanceSummaryData(
  dateRange: any,
  groups: string[] | undefined,
  memberRepository: any,
  attendanceRepository: any
) {
  // Get attendance statistics
  const stats = await attendanceRepository.getAttendanceStats(
    dateRange.startDate,
    dateRange.endDate,
    groups?.join(',')
  );

  // Get trends
  const sessions = await attendanceRepository.getAttendanceSessionsByDateRange(
    dateRange.startDate,
    dateRange.endDate
  );

  let filteredSessions = sessions;
  if (groups && groups.length > 0) {
    filteredSessions = sessions.filter((session: any) => 
      !session.group || groups.includes(session.group)
    );
  }

  const trends = filteredSessions.map((session: any) => ({
    date: session.date,
    totalAttendees: session.totalCount,
    presentCount: session.presentCount,
    absentCount: session.absentCount,
    excusedCount: session.excusedCount,
    attendanceRate: session.totalCount > 0 
      ? Math.round((session.presentCount / session.totalCount) * 100)
      : 0,
    sessionName: session.sessionName,
    sessionId: session.id,
  }));

  return {
    summary: stats,
    trends,
    memberEngagement: [],
    groupAnalytics: [],
  };
}

async function generateMemberEngagementData(
  dateRange: any,
  groups: string[] | undefined,
  memberRepository: any,
  attendanceRepository: any
) {
  // Get all members
  let members = await memberRepository.getAllMembers();
  members = members.filter((member: any) => member.status === 'active');

  // Filter by groups if specified
  if (groups && groups.length > 0) {
    members = members.filter((member: any) => 
      member.group && groups.includes(member.group)
    );
  }

  // Get attendance records
  const attendanceRecords = await attendanceRepository.getAttendanceRecordsByDateRange(
    dateRange.startDate,
    dateRange.endDate
  );

  // Get sessions
  const sessions = await attendanceRepository.getAttendanceSessionsByDateRange(
    dateRange.startDate,
    dateRange.endDate
  );

  // Calculate engagement metrics
  const memberEngagement = members.map((member: any) => {
    const memberAttendance = attendanceRecords.filter((record: any) => 
      record.memberId === member.id
    );
    const memberSessions = sessions.filter((session: any) => 
      !session.group || !member.group || session.group === member.group
    );

    const totalSessions = memberSessions.length;
    const attendedSessions = memberAttendance.filter((record: any) => 
      record.status === 'present' || record.status === 'excused'
    ).length;

    const attendanceRate = totalSessions > 0 
      ? Math.round((attendedSessions / totalSessions) * 100) 
      : 0;

    // Simple engagement score calculation
    const engagementScore = Math.min(
      Math.round(attendanceRate * 0.7 + (attendedSessions > 0 ? 30 : 0)),
      100
    );

    // Determine status
    let status = 'inactive';
    if (engagementScore >= 80) status = 'highly_engaged';
    else if (engagementScore >= 60) status = 'moderately_engaged';
    else if (engagementScore >= 30) status = 'at_risk';

    return {
      memberId: member.id,
      memberName: member.fullName,
      membershipNumber: member.membershipNumber,
      group: member.group || 'No Group',
      totalSessions,
      attendedSessions,
      attendanceRate,
      lastAttendance: memberAttendance.length > 0 
        ? memberAttendance[memberAttendance.length - 1].date 
        : null,
      streakCount: 0, // Simplified for now
      engagementScore,
      status,
    };
  });

  return {
    summary: {
      totalMembers: memberEngagement.length,
      totalPresent: 0,
      totalAbsent: 0,
      totalExcused: 0,
      attendanceRate: 0,
      byGroup: [],
    },
    trends: [],
    memberEngagement: memberEngagement.sort((a, b) => b.engagementScore - a.engagementScore),
    groupAnalytics: [],
  };
}

async function generateGroupComparisonData(
  dateRange: any,
  groups: string[] | undefined,
  memberRepository: any,
  attendanceRepository: any
) {
  // Get all members and groups
  const members = await memberRepository.getAllMembers();
  const activeMembers = members.filter((member: any) => member.status === 'active');

  // Get unique groups
  let uniqueGroups = [...new Set(activeMembers.map((member: any) => member.group).filter(Boolean))] as string[];
  
  if (groups && groups.length > 0) {
    uniqueGroups = uniqueGroups.filter(group => groups.includes(group));
  }

  // Get attendance data
  const sessions = await attendanceRepository.getAttendanceSessionsByDateRange(
    dateRange.startDate,
    dateRange.endDate
  );
  const attendanceRecords = await attendanceRepository.getAttendanceRecordsByDateRange(
    dateRange.startDate,
    dateRange.endDate
  );

  // Calculate group analytics
  const groupAnalytics = uniqueGroups.map(groupName => {
    const groupMembers = activeMembers.filter((member: any) => member.group === groupName);
    const groupAttendance = attendanceRecords.filter((record: any) => record.group === groupName);
    const groupSessions = sessions.filter((session: any) => !session.group || session.group === groupName);

    const totalMembers = groupMembers.length;
    const totalPossibleAttendances = groupSessions.length * totalMembers;
    const actualAttendances = groupAttendance.filter((record: any) => 
      record.status === 'present' || record.status === 'excused'
    ).length;

    const averageAttendanceRate = totalPossibleAttendances > 0 
      ? Math.round((actualAttendances / totalPossibleAttendances) * 100)
      : 0;

    return {
      groupName,
      totalMembers,
      activeMembers: new Set(groupAttendance.map((record: any) => record.memberId)).size,
      averageAttendanceRate,
      totalSessions: groupSessions.length,
      bestAttendanceSession: null,
      worstAttendanceSession: null,
      trends: [],
    };
  });

  return {
    summary: {
      totalMembers: activeMembers.length,
      totalPresent: 0,
      totalAbsent: 0,
      totalExcused: 0,
      attendanceRate: 0,
      byGroup: [],
    },
    trends: [],
    memberEngagement: [],
    groupAnalytics: groupAnalytics.sort((a, b) => b.averageAttendanceRate - a.averageAttendanceRate),
  };
}

async function generateGrowthAnalysisData(
  dateRange: any,
  groups: string[] | undefined,
  memberRepository: any,
  attendanceRepository: any
) {
  // For now, return basic structure - growth analysis would need more complex calculations
  return {
    summary: {
      totalMembers: 0,
      totalPresent: 0,
      totalAbsent: 0,
      totalExcused: 0,
      attendanceRate: 0,
      byGroup: [],
    },
    trends: [],
    memberEngagement: [],
    groupAnalytics: [],
  };
}