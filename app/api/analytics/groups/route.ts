import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { GroupAnalytics, AttendanceTrend, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schema
const querySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date format (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date format (YYYY-MM-DD)'),
  groups: z.string().optional(),
  includeDetails: z.string().transform(val => val === 'true').optional().default(true),
});

// GET /api/analytics/groups - Get group analytics
export async function GET(req: NextRequest) {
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
        !session.user.permissions?.includes('view_analytics') &&
        !session.user.permissions?.includes('view_dashboard')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const query = querySchema.parse(Object.fromEntries(searchParams));

    // Validate date range
    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);
    
    if (startDate > endDate) {
      return NextResponse.json(
        { success: false, error: 'Start date must be before end date' },
        { status: 400 }
      );
    }

    const memberRepository = dbService.getMemberRepository();
    const attendanceRepository = dbService.getAttendanceRepository();
    
    // Get all members and groups
    const allMembers = await memberRepository.getAllMembers();
    const activeMembers = allMembers.filter(member => member.status === 'active');

    // Get unique groups
    let uniqueGroups = [...new Set(activeMembers.map(member => member.group).filter(Boolean))] as string[];
    
    // Filter groups if specified
    if (query.groups) {
      const requestedGroups = query.groups.split(',').map(g => g.trim()).filter(Boolean);
      uniqueGroups = uniqueGroups.filter(group => requestedGroups.includes(group));
    }

    // Get attendance data for the date range
    const sessions = await attendanceRepository.getAttendanceSessionsByDateRange(
      query.startDate,
      query.endDate
    );

    const attendanceRecords = await attendanceRepository.getAttendanceRecordsByDateRange(
      query.startDate,
      query.endDate
    );

    // Calculate analytics for each group
    const groupAnalytics: GroupAnalytics[] = [];

    for (const groupName of uniqueGroups) {
      const groupMembers = activeMembers.filter(member => member.group === groupName);
      const groupAttendance = attendanceRecords.filter(record => record.group === groupName);
      const groupSessions = sessions.filter(session => !session.group || session.group === groupName);

      // Calculate basic metrics
      const totalMembers = groupMembers.length;
      const activeMemberIds = new Set(groupAttendance.map(record => record.memberId));
      const activeMembers = activeMemberIds.size;

      // Calculate attendance rate
      const totalPossibleAttendances = groupSessions.length * totalMembers;
      const actualAttendances = groupAttendance.filter(record => 
        record.status === 'present' || record.status === 'excused'
      ).length;
      const averageAttendanceRate = totalPossibleAttendances > 0 
        ? Math.round((actualAttendances / totalPossibleAttendances) * 100)
        : 0;

      // Find best and worst sessions
      let bestSession = null;
      let worstSession = null;

      if (groupSessions.length > 0) {
        const sessionRates = groupSessions.map(session => {
          const sessionAttendance = groupAttendance.filter(record => record.date === session.date);
          const attendedCount = sessionAttendance.filter(record => 
            record.status === 'present' || record.status === 'excused'
          ).length;
          const rate = totalMembers > 0 ? Math.round((attendedCount / totalMembers) * 100) : 0;

          return {
            sessionId: session.id,
            sessionName: session.sessionName,
            date: session.date,
            attendanceRate: rate
          };
        });

        if (sessionRates.length > 0) {
          bestSession = sessionRates.reduce((best, current) => 
            current.attendanceRate > best.attendanceRate ? current : best
          );
          worstSession = sessionRates.reduce((worst, current) => 
            current.attendanceRate < worst.attendanceRate ? current : worst
          );
        }
      }

      // Generate trends if requested
      let trends: AttendanceTrend[] = [];
      if (query.includeDetails) {
        trends = await generateGroupTrends(groupName, sessions, attendanceRecords, totalMembers);
      }

      groupAnalytics.push({
        groupName,
        totalMembers,
        activeMembers,
        averageAttendanceRate,
        totalSessions: groupSessions.length,
        bestAttendanceSession: bestSession,
        worstAttendanceSession: worstSession,
        trends
      });
    }

    // Sort by attendance rate (highest first)
    groupAnalytics.sort((a, b) => b.averageAttendanceRate - a.averageAttendanceRate);

    // Generate insights
    const insights = generateGroupInsights(groupAnalytics);

    // Calculate summary statistics
    const summary = {
      totalGroups: groupAnalytics.length,
      averageGroupSize: Math.round(
        groupAnalytics.reduce((sum, group) => sum + group.totalMembers, 0) / groupAnalytics.length
      ),
      overallAttendanceRate: Math.round(
        groupAnalytics.reduce((sum, group) => sum + group.averageAttendanceRate, 0) / groupAnalytics.length
      ),
      mostEngagedGroup: groupAnalytics[0]?.groupName || null,
      leastEngagedGroup: groupAnalytics[groupAnalytics.length - 1]?.groupName || null
    };

    return NextResponse.json({
      success: true,
      data: {
        groups: groupAnalytics,
        summary,
        insights,
        dateRange: {
          startDate: query.startDate,
          endDate: query.endDate
        }
      }
    });

  } catch (error) {
    console.error('Get group analytics error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid query parameters',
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

// Helper function to generate group trends
async function generateGroupTrends(
  groupName: string,
  sessions: any[],
  attendanceRecords: any[],
  totalMembers: number
): Promise<AttendanceTrend[]> {
  const trends: AttendanceTrend[] = [];

  // Group sessions by date for this specific group
  const groupRecords = attendanceRecords.filter(record => record.group === groupName);
  const sessionsByDate = new Map<string, any>();

  sessions.forEach(session => {
    if (!session.group || session.group === groupName) {
      sessionsByDate.set(session.date, session);
    }
  });

  // Generate trends for each date
  sessionsByDate.forEach((session, date) => {
    const dateRecords = groupRecords.filter(record => record.date === date);
    
    const presentCount = dateRecords.filter(r => r.status === 'present').length;
    const absentCount = dateRecords.filter(r => r.status === 'absent').length;
    const excusedCount = dateRecords.filter(r => r.status === 'excused').length;
    const totalAttendees = presentCount + absentCount + excusedCount;
    
    // If no records, assume all members were absent
    const actualTotalAttendees = Math.max(totalAttendees, totalMembers);
    const actualAbsentCount = actualTotalAttendees - presentCount - excusedCount;
    
    const attendanceRate = actualTotalAttendees > 0 
      ? Math.round(((presentCount + excusedCount) / actualTotalAttendees) * 100)
      : 0;

    trends.push({
      date,
      totalAttendees: actualTotalAttendees,
      presentCount,
      absentCount: actualAbsentCount,
      excusedCount,
      attendanceRate,
      sessionName: session.sessionName,
      sessionId: session.id
    });
  });

  return trends.sort((a, b) => a.date.localeCompare(b.date));
}

// Helper function to generate group insights
function generateGroupInsights(groupAnalytics: GroupAnalytics[]) {
  const insights: Array<{
    type: 'positive' | 'negative' | 'neutral';
    title: string;
    description: string;
    recommendation?: string;
  }> = [];

  if (groupAnalytics.length === 0) {
    return insights;
  }

  // Find high and low performing groups
  const highPerformingGroups = groupAnalytics.filter(group => group.averageAttendanceRate >= 75);
  const lowPerformingGroups = groupAnalytics.filter(group => group.averageAttendanceRate < 50);

  if (highPerformingGroups.length > 0) {
    insights.push({
      type: 'positive',
      title: 'High-Performing Groups',
      description: `${highPerformingGroups.length} group(s) have attendance rates above 75%: ${highPerformingGroups.map(g => g.groupName).join(', ')}.`,
      recommendation: 'Study successful practices from these groups and share with other groups.'
    });
  }

  if (lowPerformingGroups.length > 0) {
    insights.push({
      type: 'negative',
      title: 'Groups Needing Attention',
      description: `${lowPerformingGroups.length} group(s) have attendance rates below 50%: ${lowPerformingGroups.map(g => g.groupName).join(', ')}.`,
      recommendation: 'Consider focused engagement strategies, leadership development, or program adjustments for these groups.'
    });
  }

  // Check for group size imbalances
  const groupSizes = groupAnalytics.map(group => group.totalMembers);
  const averageSize = groupSizes.reduce((sum, size) => sum + size, 0) / groupSizes.length;
  const largeGroups = groupAnalytics.filter(group => group.totalMembers > averageSize * 1.5);
  const smallGroups = groupAnalytics.filter(group => group.totalMembers < averageSize * 0.5 && group.totalMembers > 0);

  if (largeGroups.length > 0 && smallGroups.length > 0) {
    insights.push({
      type: 'neutral',
      title: 'Group Size Imbalance',
      description: `Some groups are significantly larger or smaller than average (${Math.round(averageSize)} members).`,
      recommendation: 'Consider balancing group sizes or creating subgroups to improve engagement and management.'
    });
  }

  // Check for inactive groups
  const inactiveGroups = groupAnalytics.filter(group => group.totalSessions === 0);
  if (inactiveGroups.length > 0) {
    insights.push({
      type: 'negative',
      title: 'Inactive Groups',
      description: `${inactiveGroups.length} group(s) had no sessions during this period: ${inactiveGroups.map(g => g.groupName).join(', ')}.`,
      recommendation: 'Review the purpose and leadership of inactive groups and consider consolidation or reactivation strategies.'
    });
  }

  // Check for engagement consistency
  const engagementVariance = calculateVariance(groupAnalytics.map(group => group.averageAttendanceRate));
  if (engagementVariance > 500) {
    insights.push({
      type: 'negative',
      title: 'Inconsistent Group Engagement',
      description: 'There is significant variation in attendance rates between groups.',
      recommendation: 'Investigate factors causing differences and work to standardize successful engagement practices across all groups.'
    });
  } else if (engagementVariance < 100) {
    insights.push({
      type: 'positive',
      title: 'Consistent Group Performance',
      description: 'All groups show similar levels of engagement and attendance.',
    });
  }

  return insights;
}

// Helper function to calculate variance
function calculateVariance(values: number[]): number {
  if (values.length === 0) return 0;
  
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
  return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
}