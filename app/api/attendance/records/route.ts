import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { AttendanceRecord, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schema
const querySchema = z.object({
  sessionId: z.string().optional(),
  memberId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  group: z.string().optional(),
});

// GET /api/attendance/records - Get attendance records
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
        !session.user.permissions?.includes('mark_attendance') &&
        !session.user.permissions?.includes('view_dashboard') &&
        !session.user.permissions?.includes('view_history')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const query = querySchema.parse(Object.fromEntries(searchParams));

    const attendanceRepository = dbService.getAttendanceRepository();
    
    let records: AttendanceRecord[] = [];

    if (query.sessionId) {
      // Get records for specific session
      records = await attendanceRepository.getAttendanceRecordsBySession(query.sessionId);
    } else if (query.memberId) {
      // Get records for specific member
      records = await attendanceRepository.getAttendanceRecordsByMember(query.memberId);
    } else if (query.startDate && query.endDate) {
      // Get records for date range
      records = await attendanceRepository.getAttendanceRecordsByDateRange(
        query.startDate,
        query.endDate,
        query.group
      );
    } else {
      // Get all records (with optional group filter)
      records = await attendanceRepository.getAllAttendanceRecords(query.group);
    }

    return NextResponse.json({
      success: true,
      data: records,
    });

  } catch (error) {
    console.error('Get attendance records error:', error);
    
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