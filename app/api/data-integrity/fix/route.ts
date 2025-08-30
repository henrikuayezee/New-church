import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { DataIntegrityChecker } from '@/lib/data-integrity/integrity-checker';
import { ApiResponse } from '@/types';
import { z } from 'zod';

const fixRequestSchema = z.object({
  issueId: z.string().min(1, 'Issue ID is required'),
  action: z.enum(['auto_fix', 'manual_fix', 'ignore']),
  parameters: z.record(z.any()).optional(),
});

// POST /api/data-integrity/fix - Fix a specific data integrity issue
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check permissions - only admins can fix data issues
    if (!session.user.permissions?.includes('all') && 
        !session.user.permissions?.includes('admin')) {
      return NextResponse.json(
        { success: false, error: 'Admin permissions required' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { issueId, action, parameters } = fixRequestSchema.parse(body);

    // Get current data
    const memberRepository = dbService.getMemberRepository();
    const attendanceRepository = dbService.getAttendanceRepository();
    
    const [members, attendanceRecords, attendanceSessions] = await Promise.all([
      memberRepository.getAllMembers(),
      attendanceRepository.getAllAttendanceRecords(),
      attendanceRepository.getAllAttendanceSessions(),
    ]);

    // Create checker to verify issue exists
    const checker = new DataIntegrityChecker(members, attendanceRecords, attendanceSessions);
    const report = await checker.runFullCheck();
    const issue = report.issues.find(i => i.id === issueId);

    if (!issue) {
      return NextResponse.json(
        { success: false, error: 'Issue not found' },
        { status: 404 }
      );
    }

    let fixResult = false;
    let message = '';

    switch (action) {
      case 'auto_fix':
        if (!issue.autoFixable) {
          return NextResponse.json(
            { success: false, error: 'This issue cannot be auto-fixed' },
            { status: 400 }
          );
        }

        fixResult = await performAutoFix(issue, memberRepository, attendanceRepository);
        message = fixResult ? 'Issue auto-fixed successfully' : 'Auto-fix failed';
        break;

      case 'manual_fix':
        fixResult = await performManualFix(issue, parameters, memberRepository, attendanceRepository);
        message = fixResult ? 'Issue fixed manually' : 'Manual fix failed';
        break;

      case 'ignore':
        // Log the ignored issue for audit purposes
        console.log(`Issue ${issueId} ignored by ${session.user.fullName || session.user.username}`);
        fixResult = true;
        message = 'Issue marked as ignored';
        break;

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }

    if (fixResult) {
      return NextResponse.json({
        success: true,
        message,
        data: { issueId, action, fixed: true },
      });
    } else {
      return NextResponse.json(
        { success: false, error: message },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Fix data integrity issue error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid request data',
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

async function performAutoFix(
  issue: any,
  memberRepository: any,
  attendanceRepository: any
): Promise<boolean> {
  try {
    switch (issue.type) {
      case 'duplicate_record':
        // Keep the most recent record, remove duplicates
        const recordsToRemove = issue.affectedRecords.slice(0, -1); // Keep last one
        for (const recordId of recordsToRemove) {
          await attendanceRepository.deleteAttendanceRecord(recordId);
        }
        return true;

      case 'status_inconsistency':
        // Fix invalid status to 'absent' as default
        for (const recordId of issue.affectedRecords) {
          await attendanceRepository.updateAttendanceRecord(recordId, { status: 'absent' });
        }
        return true;

      case 'session_mismatch':
        if (issue.id.startsWith('count-mismatch-')) {
          // Recalculate session counts
          const sessionId = issue.affectedRecords[0];
          const session = await attendanceRepository.getAttendanceSession(sessionId);
          if (session) {
            const records = await attendanceRepository.getAttendanceRecordsByDate(session.date);
            const counts = {
              presentCount: records.filter(r => r.status === 'present').length,
              absentCount: records.filter(r => r.status === 'absent').length,
              excusedCount: records.filter(r => r.status === 'excused').length,
            };
            const totalCount = counts.presentCount + counts.absentCount + counts.excusedCount;
            
            await attendanceRepository.updateAttendanceSession(sessionId, {
              ...counts,
              totalCount,
            });
          }
          return true;
        }
        break;

      default:
        return false;
    }

    return false;
  } catch (error) {
    console.error('Auto-fix error:', error);
    return false;
  }
}

async function performManualFix(
  issue: any,
  parameters: any,
  memberRepository: any,
  attendanceRepository: any
): Promise<boolean> {
  try {
    switch (issue.type) {
      case 'status_inconsistency':
        if (parameters?.newStatus && ['present', 'absent', 'excused'].includes(parameters.newStatus)) {
          for (const recordId of issue.affectedRecords) {
            await attendanceRepository.updateAttendanceRecord(recordId, { 
              status: parameters.newStatus 
            });
          }
          return true;
        }
        break;

      case 'orphaned_record':
        if (parameters?.action === 'remove') {
          for (const recordId of issue.affectedRecords) {
            await attendanceRepository.deleteAttendanceRecord(recordId);
          }
          return true;
        }
        break;

      case 'missing_member':
        if (parameters?.action === 'deactivate') {
          for (const memberId of issue.affectedRecords) {
            await memberRepository.updateMember(memberId, { status: 'inactive' });
          }
          return true;
        }
        break;

      default:
        return false;
    }

    return false;
  } catch (error) {
    console.error('Manual fix error:', error);
    return false;
  }
}