import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { MemberEngagementMetrics, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schema
const querySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date format (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date format (YYYY-MM-DD)'),
  groups: z.string().optional(),
  status: z.enum(['all', 'highly_engaged', 'moderately_engaged', 'at_risk', 'inactive']).optional().default('all'),
  sortBy: z.enum(['name', 'engagement_score', 'attendance_rate', 'last_attendance']).optional().default('engagement_score'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(500)).optional().default('50'),
});

// GET /api/analytics/engagement - Get member engagement metrics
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
    
    // Get active members
    let members = await memberRepository.getAllMembers();
    members = members.filter(member => member.status === 'active');

    // Filter by groups if specified
    if (query.groups) {
      const groupArray = query.groups.split(',').map(g => g.trim()).filter(Boolean);
      if (groupArray.length > 0) {
        members = members.filter(member => 
          member.group && groupArray.includes(member.group)
        );
      }
    }

    // Get attendance records for the date range
    const attendanceRecords = await attendanceRepository.getAttendanceRecordsByDateRange(
      query.startDate,
      query.endDate
    );

    // Get all sessions in the date range
    const sessions = await attendanceRepository.getAttendanceSessionsByDateRange(
      query.startDate,
      query.endDate
    );

    // Calculate engagement metrics for each member
    const engagementMetrics: MemberEngagementMetrics[] = [];

    for (const member of members) {
      const memberAttendance = attendanceRecords.filter(record => record.memberId === member.id);
      const memberSessions = sessions.filter(session => 
        !session.group || !member.group || session.group === member.group
      );

      const totalSessions = memberSessions.length;
      const attendedSessions = memberAttendance.filter(record => 
        record.status === 'present' || record.status === 'excused'
      ).length;

      const attendanceRate = totalSessions > 0 ? Math.round((attendedSessions / totalSessions) * 100) : 0;

      // Find last attendance
      const sortedAttendance = memberAttendance
        .filter(record => record.status === 'present')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      const lastAttendance = sortedAttendance.length > 0 ? sortedAttendance[0].date : null;

      // Calculate attendance streak
      const streakCount = calculateAttendanceStreak(memberAttendance, sessions);

      // Calculate engagement score
      const engagementScore = calculateEngagementScore({
        attendanceRate,
        streakCount,
        lastAttendance,
        totalSessions,
        attendedSessions
      });

      // Determine engagement status
      const status = determineEngagementStatus({
        attendanceRate,
        engagementScore,
        lastAttendance,
        streakCount
      });

      engagementMetrics.push({
        memberId: member.id,
        memberName: member.fullName,
        membershipNumber: member.membershipNumber,
        group: member.group || 'No Group',
        totalSessions,
        attendedSessions,
        attendanceRate,
        lastAttendance,
        streakCount,
        engagementScore,
        status
      });
    }

    // Filter by status if specified
    let filteredMetrics = engagementMetrics;
    if (query.status !== 'all') {
      filteredMetrics = engagementMetrics.filter(metric => metric.status === query.status);
    }

    // Sort results
    filteredMetrics.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (query.sortBy) {
        case 'name':
          aValue = a.memberName.toLowerCase();
          bValue = b.memberName.toLowerCase();
          break;
        case 'engagement_score':
          aValue = a.engagementScore;
          bValue = b.engagementScore;
          break;
        case 'attendance_rate':
          aValue = a.attendanceRate;
          bValue = b.attendanceRate;
          break;
        case 'last_attendance':
          aValue = a.lastAttendance ? new Date(a.lastAttendance).getTime() : 0;
          bValue = b.lastAttendance ? new Date(b.lastAttendance).getTime() : 0;
          break;
        default:
          aValue = a.engagementScore;
          bValue = b.engagementScore;
      }

      if (query.sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    // Apply limit
    const limitedMetrics = filteredMetrics.slice(0, query.limit);

    // Calculate summary statistics
    const summary = {
      totalMembers: engagementMetrics.length,
      highlyEngaged: engagementMetrics.filter(m => m.status === 'highly_engaged').length,
      moderatelyEngaged: engagementMetrics.filter(m => m.status === 'moderately_engaged').length,
      atRisk: engagementMetrics.filter(m => m.status === 'at_risk').length,
      inactive: engagementMetrics.filter(m => m.status === 'inactive').length,
      averageAttendanceRate: Math.round(
        engagementMetrics.reduce((sum, m) => sum + m.attendanceRate, 0) / engagementMetrics.length
      ),
      averageEngagementScore: Math.round(
        engagementMetrics.reduce((sum, m) => sum + m.engagementScore, 0) / engagementMetrics.length
      )
    };

    // Generate insights
    const insights = generateEngagementInsights(engagementMetrics);

    return NextResponse.json({
      success: true,
      data: {
        members: limitedMetrics,
        summary,
        insights,
        pagination: {
          total: filteredMetrics.length,
          limit: query.limit,
          hasMore: filteredMetrics.length > query.limit
        }
      }
    });

  } catch (error) {
    console.error('Get engagement analytics error:', error);
    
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

// Helper function to calculate attendance streak
function calculateAttendanceStreak(memberAttendance: any[], sessions: any[]): number {
  // Sort sessions by date (most recent first)
  const sortedSessions = sessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  let streak = 0;
  
  for (const session of sortedSessions) {
    const attendance = memberAttendance.find(record => 
      record.date === session.date && (record.status === 'present' || record.status === 'excused')
    );
    
    if (attendance) {
      streak++;
    } else {
      break; // Streak is broken
    }
  }
  
  return streak;
}

// Helper function to calculate engagement score
function calculateEngagementScore(params: {
  attendanceRate: number;
  streakCount: number;
  lastAttendance: string | null;
  totalSessions: number;
  attendedSessions: number;
}): number {
  let score = 0;
  
  // Base score from attendance rate (0-40 points)
  score += Math.min(params.attendanceRate * 0.4, 40);
  
  // Streak bonus (0-20 points)
  score += Math.min(params.streakCount * 2, 20);
  
  // Recent attendance bonus (0-20 points)
  if (params.lastAttendance) {
    const daysSinceLastAttendance = Math.floor(
      (Date.now() - new Date(params.lastAttendance).getTime()) / (1000 * 60 * 60 * 24)
    );
    
    if (daysSinceLastAttendance <= 7) {
      score += 20;
    } else if (daysSinceLastAttendance <= 14) {
      score += 15;
    } else if (daysSinceLastAttendance <= 30) {
      score += 10;
    } else if (daysSinceLastAttendance <= 60) {
      score += 5;
    }
  }
  
  // Consistency bonus (0-20 points)
  if (params.totalSessions > 0) {
    const consistencyRatio = params.attendedSessions / params.totalSessions;
    if (consistencyRatio >= 0.8 && params.attendedSessions >= 4) {
      score += 20;
    } else if (consistencyRatio >= 0.6) {
      score += 10;
    } else if (consistencyRatio >= 0.4) {
      score += 5;
    }
  }
  
  return Math.min(Math.round(score), 100);
}

// Helper function to determine engagement status
function determineEngagementStatus(params: {
  attendanceRate: number;
  engagementScore: number;
  lastAttendance: string | null;
  streakCount: number;
}): 'highly_engaged' | 'moderately_engaged' | 'at_risk' | 'inactive' {
  const daysSinceLastAttendance = params.lastAttendance 
    ? Math.floor((Date.now() - new Date(params.lastAttendance).getTime()) / (1000 * 60 * 60 * 24))
    : Infinity;

  // Inactive: No attendance in 60+ days or very low engagement
  if (daysSinceLastAttendance > 60 || params.engagementScore < 20) {
    return 'inactive';
  }
  
  // At risk: Low attendance rate or no recent attendance
  if (params.attendanceRate < 40 || daysSinceLastAttendance > 30 || params.engagementScore < 40) {
    return 'at_risk';
  }
  
  // Highly engaged: High attendance rate and engagement score
  if (params.attendanceRate >= 70 && params.engagementScore >= 70 && params.streakCount >= 3) {
    return 'highly_engaged';
  }
  
  // Moderately engaged: Everything else
  return 'moderately_engaged';
}

// Helper function to generate engagement insights
function generateEngagementInsights(metrics: MemberEngagementMetrics[]) {
  const insights: Array<{
    type: 'positive' | 'negative' | 'neutral';
    title: string;
    description: string;
    recommendation?: string;
  }> = [];

  const totalMembers = metrics.length;
  const atRiskCount = metrics.filter(m => m.status === 'at_risk').length;
  const inactiveCount = metrics.filter(m => m.status === 'inactive').length;
  const highlyEngagedCount = metrics.filter(m => m.status === 'highly_engaged').length;

  // Check for high engagement
  const highEngagementRate = (highlyEngagedCount / totalMembers) * 100;
  if (highEngagementRate > 40) {
    insights.push({
      type: 'positive',
      title: 'High Member Engagement',
      description: `${Math.round(highEngagementRate)}% of members are highly engaged.`,
    });
  }

  // Check for at-risk members
  const atRiskRate = (atRiskCount / totalMembers) * 100;
  if (atRiskRate > 20) {
    insights.push({
      type: 'negative',
      title: 'Many Members At Risk',
      description: `${atRiskCount} members (${Math.round(atRiskRate)}%) are at risk of disengagement.`,
      recommendation: 'Consider reaching out to at-risk members with personal contact or special invitations.'
    });
  }

  // Check for inactive members
  const inactiveRate = (inactiveCount / totalMembers) * 100;
  if (inactiveRate > 15) {
    insights.push({
      type: 'negative',
      title: 'High Inactivity Rate',
      description: `${inactiveCount} members (${Math.round(inactiveRate)}%) are currently inactive.`,
      recommendation: 'Review inactive members and consider re-engagement campaigns or membership status updates.'
    });
  }

  // Check for long streaks
  const longStreakMembers = metrics.filter(m => m.streakCount >= 5).length;
  if (longStreakMembers > 0) {
    insights.push({
      type: 'positive',
      title: 'Consistent Attendees',
      description: `${longStreakMembers} members have attendance streaks of 5 or more sessions.`,
      recommendation: 'Consider recognizing these consistent members for their dedication.'
    });
  }

  return insights;
}