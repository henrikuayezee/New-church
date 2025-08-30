import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { MarkAttendanceRequest, BulkAttendanceRequest, ApiResponse, AttendanceRecord } from '@/types';
import { z } from 'zod';

// Validation schemas
const markAttendanceSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  memberId: z.string().min(1, 'Member ID is required'),
  status: z.enum(['present', 'absent', 'excused'], {
    errorMap: () => ({ message: 'Status must be present, absent, or excused' })
  }),
  notes: z.string().optional(),
});

const bulkAttendanceSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  attendanceRecords: z.array(z.object({
    memberId: z.string().min(1, 'Member ID is required'),
    status: z.enum(['present', 'absent', 'excused']),
    notes: z.string().optional(),
  })).min(1, 'At least one attendance record is required'),
});

// POST /api/attendance/mark - Mark attendance for a single member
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
    const validatedData = markAttendanceSchema.parse(body);

    const attendanceRepository = dbService.getAttendanceRepository();
    const memberRepository = dbService.getMemberRepository();
    
    // Verify session exists
    const attendanceSession = await attendanceRepository.getAttendanceSessionById(validatedData.sessionId);
    if (!attendanceSession) {
      return NextResponse.json(
        { success: false, error: 'Attendance session not found' },
        { status: 404 }
      );
    }

    // Verify member exists
    const member = await memberRepository.getMemberById(validatedData.memberId);
    if (!member) {
      return NextResponse.json(
        { success: false, error: 'Member not found' },
        { status: 404 }
      );
    }

    if (member.status !== 'active') {
      return NextResponse.json(
        { success: false, error: 'Cannot mark attendance for inactive member' },
        { status: 400 }
      );
    }

    // Mark attendance
    const attendanceRecord = await attendanceRepository.markAttendance(
      validatedData,
      session.user.id!,
      member
    );

    return NextResponse.json({
      success: true,
      data: attendanceRecord,
      message: 'Attendance marked successfully',
    });

  } catch (error) {
    console.error('Mark attendance error:', error);
    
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

// PUT /api/attendance/mark - Bulk mark attendance for multiple members
export async function PUT(req: NextRequest) {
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
    const validatedData = bulkAttendanceSchema.parse(body);

    const attendanceRepository = dbService.getAttendanceRepository();
    const memberRepository = dbService.getMemberRepository();
    
    // Verify session exists
    const attendanceSession = await attendanceRepository.getAttendanceSessionById(validatedData.sessionId);
    if (!attendanceSession) {
      return NextResponse.json(
        { success: false, error: 'Attendance session not found' },
        { status: 404 }
      );
    }

    // Process each attendance record
    const results: AttendanceRecord[] = [];
    const errors: Array<{ memberId: string; error: string }> = [];

    for (const record of validatedData.attendanceRecords) {
      try {
        // Verify member exists and is active
        const member = await memberRepository.getMemberById(record.memberId);
        if (!member) {
          errors.push({ memberId: record.memberId, error: 'Member not found' });
          continue;
        }

        if (member.status !== 'active') {
          errors.push({ memberId: record.memberId, error: 'Member is not active' });
          continue;
        }

        // Mark attendance
        const attendanceRecord = await attendanceRepository.markAttendance(
          {
            sessionId: validatedData.sessionId,
            memberId: record.memberId,
            status: record.status,
            notes: record.notes,
          },
          session.user.id!,
          member
        );

        results.push(attendanceRecord);
      } catch (recordError) {
        console.error(`Error marking attendance for member ${record.memberId}:`, recordError);
        errors.push({ 
          memberId: record.memberId, 
          error: recordError instanceof Error ? recordError.message : 'Unknown error'
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        successful: results,
        errors,
        totalProcessed: validatedData.attendanceRecords.length,
        successCount: results.length,
        errorCount: errors.length,
      },
      message: `Attendance marked for ${results.length} of ${validatedData.attendanceRecords.length} members`,
    });

  } catch (error) {
    console.error('Bulk mark attendance error:', error);
    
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