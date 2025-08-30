import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { CreateAttendanceSessionRequest, AttendanceSessionListResponse, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schemas
const createSessionSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  sessionName: z.string().min(1, 'Session name is required'),
  group: z.string().optional(),
});

const querySchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1)).optional().default('1'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(100)).optional().default('10'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

// GET /api/attendance/sessions - List attendance sessions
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
        !session.user.permissions?.includes('view_dashboard')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const query = querySchema.parse(Object.fromEntries(searchParams));

    const attendanceRepository = dbService.getAttendanceRepository();
    
    let sessions;
    if (query.startDate && query.endDate) {
      sessions = await attendanceRepository.getAttendanceSessionsByDateRange(
        query.startDate,
        query.endDate
      );
    } else {
      sessions = await attendanceRepository.getAllAttendanceSessions();
    }

    // Sort by date descending (most recent first)
    sessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Apply pagination
    const page = Number(query.page);
    const limit = Number(query.limit);
    const total = sessions.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    
    const paginatedSessions = sessions.slice(startIndex, endIndex);

    const response: ApiResponse<AttendanceSessionListResponse> = {
      success: true,
      data: {
        sessions: paginatedSessions,
        total,
        page,
        limit,
      },
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Get attendance sessions error:', error);
    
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

// POST /api/attendance/sessions - Create new attendance session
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
        !session.user.permissions?.includes('mark_attendance')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const validatedData = createSessionSchema.parse(body);

    const attendanceRepository = dbService.getAttendanceRepository();
    
    // Check if session already exists for this date
    const existingSessions = await attendanceRepository.getAllAttendanceSessions();
    const existingSession = existingSessions.find(s => 
      s.date === validatedData.date && 
      s.sessionName === validatedData.sessionName &&
      s.group === validatedData.group
    );

    if (existingSession) {
      return NextResponse.json(
        { success: false, error: 'Attendance session already exists for this date and group' },
        { status: 409 }
      );
    }

    // Create session
    const newSession = await attendanceRepository.createAttendanceSession(
      validatedData,
      session.user.id!
    );

    return NextResponse.json({
      success: true,
      data: newSession,
      message: 'Attendance session created successfully',
    }, { status: 201 });

  } catch (error) {
    console.error('Create attendance session error:', error);
    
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