import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { AttendanceTrend, AnalyticsDateRange, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schema
const querySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date format (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date format (YYYY-MM-DD)'),
  groups: z.string().optional(),
  granularity: z.enum(['daily', 'weekly', 'monthly']).optional().default('daily'),
});

// GET /api/analytics/trends - Get attendance trends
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

    // Check for reasonable date range (max 2 years)
    const maxRangeMs = 2 * 365 * 24 * 60 * 60 * 1000; // 2 years in milliseconds
    if (endDate.getTime() - startDate.getTime() > maxRangeMs) {
      return NextResponse.json(
        { success: false, error: 'Date range cannot exceed 2 years' },
        { status: 400 }
      );
    }

    const attendanceRepository = dbService.getAttendanceRepository();
    
    // Get attendance sessions in the date range
    const sessions = await attendanceRepository.getAttendanceSessionsByDateRange(
      query.startDate,
      query.endDate
    );

    // Filter by groups if specified
    let filteredSessions = sessions;
    if (query.groups) {
      const groupArray = query.groups.split(',').map(g => g.trim()).filter(Boolean);
      if (groupArray.length > 0) {
        filteredSessions = sessions.filter(session => 
          !session.group || groupArray.includes(session.group)
        );
      }
    }

    // Generate trends based on granularity
    const trends = await generateAttendanceTrends(
      filteredSessions,
      query.granularity,
      { startDate: query.startDate, endDate: query.endDate }
    );

    // Calculate insights
    const insights = generateTrendInsights(trends);

    return NextResponse.json({
      success: true,
      data: {
        trends,
        insights,
        summary: {
          totalSessions: filteredSessions.length,
          dateRange: { startDate: query.startDate, endDate: query.endDate },
          averageAttendanceRate: trends.length > 0 
            ? Math.round(trends.reduce((sum, t) => sum + t.attendanceRate, 0) / trends.length)
            : 0,
        }
      }
    });

  } catch (error) {
    console.error('Get attendance trends error:', error);
    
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

// Helper function to generate attendance trends
async function generateAttendanceTrends(
  sessions: any[],
  granularity: 'daily' | 'weekly' | 'monthly',
  dateRange: AnalyticsDateRange
): Promise<AttendanceTrend[]> {
  const trends: AttendanceTrend[] = [];

  if (granularity === 'daily') {
    // Group sessions by date
    const sessionsByDate = new Map<string, any[]>();
    sessions.forEach(session => {
      const date = session.date;
      if (!sessionsByDate.has(date)) {
        sessionsByDate.set(date, []);
      }
      sessionsByDate.get(date)!.push(session);
    });

    // Generate daily trends
    sessionsByDate.forEach((dateSessions, date) => {
      const totalAttendees = dateSessions.reduce((sum, s) => sum + s.totalCount, 0);
      const presentCount = dateSessions.reduce((sum, s) => sum + s.presentCount, 0);
      const absentCount = dateSessions.reduce((sum, s) => sum + s.absentCount, 0);
      const excusedCount = dateSessions.reduce((sum, s) => sum + s.excusedCount, 0);
      
      trends.push({
        date,
        totalAttendees,
        presentCount,
        absentCount,
        excusedCount,
        attendanceRate: totalAttendees > 0 ? Math.round((presentCount / totalAttendees) * 100) : 0,
        sessionName: dateSessions.length === 1 ? dateSessions[0].sessionName : `${dateSessions.length} sessions`,
        sessionId: dateSessions.length === 1 ? dateSessions[0].id : '',
      });
    });
  } else if (granularity === 'weekly') {
    // Group sessions by week
    const sessionsByWeek = new Map<string, any[]>();
    sessions.forEach(session => {
      const date = new Date(session.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (!sessionsByWeek.has(weekKey)) {
        sessionsByWeek.set(weekKey, []);
      }
      sessionsByWeek.get(weekKey)!.push(session);
    });

    // Generate weekly trends
    sessionsByWeek.forEach((weekSessions, weekStart) => {
      const totalAttendees = weekSessions.reduce((sum, s) => sum + s.totalCount, 0);
      const presentCount = weekSessions.reduce((sum, s) => sum + s.presentCount, 0);
      const absentCount = weekSessions.reduce((sum, s) => sum + s.absentCount, 0);
      const excusedCount = weekSessions.reduce((sum, s) => sum + s.excusedCount, 0);
      
      trends.push({
        date: weekStart,
        totalAttendees,
        presentCount,
        absentCount,
        excusedCount,
        attendanceRate: totalAttendees > 0 ? Math.round((presentCount / totalAttendees) * 100) : 0,
        sessionName: `Week of ${new Date(weekStart).toLocaleDateString()}`,
        sessionId: '',
      });
    });
  } else if (granularity === 'monthly') {
    // Group sessions by month
    const sessionsByMonth = new Map<string, any[]>();
    sessions.forEach(session => {
      const date = new Date(session.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
      
      if (!sessionsByMonth.has(monthKey)) {
        sessionsByMonth.set(monthKey, []);
      }
      sessionsByMonth.get(monthKey)!.push(session);
    });

    // Generate monthly trends
    sessionsByMonth.forEach((monthSessions, monthStart) => {
      const totalAttendees = monthSessions.reduce((sum, s) => sum + s.totalCount, 0);
      const presentCount = monthSessions.reduce((sum, s) => sum + s.presentCount, 0);
      const absentCount = monthSessions.reduce((sum, s) => sum + s.absentCount, 0);
      const excusedCount = monthSessions.reduce((sum, s) => sum + s.excusedCount, 0);
      
      const date = new Date(monthStart);
      const monthName = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      
      trends.push({
        date: monthStart,
        totalAttendees,
        presentCount,
        absentCount,
        excusedCount,
        attendanceRate: totalAttendees > 0 ? Math.round((presentCount / totalAttendees) * 100) : 0,
        sessionName: monthName,
        sessionId: '',
      });
    });
  }

  // Sort trends by date
  return trends.sort((a, b) => a.date.localeCompare(b.date));
}

// Helper function to generate insights from trends
function generateTrendInsights(trends: AttendanceTrend[]) {
  const insights: Array<{
    type: 'positive' | 'negative' | 'neutral';
    title: string;
    description: string;
    recommendation?: string;
  }> = [];

  if (trends.length < 2) {
    return insights;
  }

  // Calculate trend direction
  const recentTrends = trends.slice(-3);
  const earlierTrends = trends.slice(0, Math.min(3, trends.length - 3));
  
  if (recentTrends.length > 0 && earlierTrends.length > 0) {
    const recentAverage = recentTrends.reduce((sum, t) => sum + t.attendanceRate, 0) / recentTrends.length;
    const earlierAverage = earlierTrends.reduce((sum, t) => sum + t.attendanceRate, 0) / earlierTrends.length;
    const change = recentAverage - earlierAverage;

    if (change > 5) {
      insights.push({
        type: 'positive',
        title: 'Attendance Trending Up',
        description: `Attendance rate has increased by ${Math.round(change)}% compared to earlier periods.`,
        recommendation: 'Continue with current engagement strategies and consider expanding successful programs.'
      });
    } else if (change < -5) {
      insights.push({
        type: 'negative',
        title: 'Attendance Declining',
        description: `Attendance rate has decreased by ${Math.abs(Math.round(change))}% compared to earlier periods.`,
        recommendation: 'Consider reviewing recent changes and reaching out to members who have stopped attending regularly.'
      });
    }
  }

  // Check for consistency
  const attendanceRates = trends.map(t => t.attendanceRate);
  const variance = calculateVariance(attendanceRates);
  
  if (variance < 100) { // Low variance
    insights.push({
      type: 'positive',
      title: 'Consistent Attendance',
      description: 'Attendance rates have been stable with minimal fluctuation.',
    });
  } else if (variance > 400) { // High variance
    insights.push({
      type: 'negative',
      title: 'Inconsistent Attendance',
      description: 'Attendance rates show significant variation between periods.',
      recommendation: 'Investigate factors causing attendance fluctuations and work to stabilize engagement.'
    });
  }

  // Check for low attendance periods
  const lowAttendancePeriods = trends.filter(t => t.attendanceRate < 50);
  if (lowAttendancePeriods.length > 0) {
    insights.push({
      type: 'negative',
      title: 'Low Attendance Periods',
      description: `${lowAttendancePeriods.length} period(s) had attendance rates below 50%.`,
      recommendation: 'Review what happened during these periods and consider strategies to prevent future low attendance.'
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