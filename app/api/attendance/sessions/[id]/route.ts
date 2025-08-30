import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { AttendanceSession, ApiResponse } from '@/types';

// GET /api/attendance/sessions/[id] - Get attendance session by ID
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Session ID is required' },
        { status: 400 }
      );
    }

    const attendanceRepository = dbService.getAttendanceRepository();
    const attendanceSession = await attendanceRepository.getAttendanceSessionById(id);

    if (!attendanceSession) {
      return NextResponse.json(
        { success: false, error: 'Attendance session not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: attendanceSession,
    });

  } catch (error) {
    console.error('Get attendance session error:', error);

    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/attendance/sessions/[id] - Delete attendance session
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check permissions - only admins can delete sessions
    if (!session.user.permissions?.includes('all') && 
        !session.user.permissions?.includes('admin_panel')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Session ID is required' },
        { status: 400 }
      );
    }

    const attendanceRepository = dbService.getAttendanceRepository();
    
    // Check if session exists
    const existingSession = await attendanceRepository.getAttendanceSessionById(id);
    if (!existingSession) {
      return NextResponse.json(
        { success: false, error: 'Attendance session not found' },
        { status: 404 }
      );
    }

    // Delete the session (this should also handle deleting related attendance records)
    await attendanceRepository.deleteAttendanceSession(id);

    return NextResponse.json({
      success: true,
      message: 'Attendance session deleted successfully',
    });

  } catch (error) {
    console.error('Delete attendance session error:', error);

    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}