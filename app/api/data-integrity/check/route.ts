import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { DataIntegrityChecker } from '@/lib/data-integrity/integrity-checker';
import { ApiResponse } from '@/types';
import { z } from 'zod';

const checkOptionsSchema = z.object({
  includeAutoFix: z.boolean().default(false),
  severityFilter: z.enum(['all', 'critical', 'high', 'medium', 'low']).default('all'),
  typeFilter: z.enum([
    'all', 
    'duplicate_record', 
    'orphaned_record', 
    'invalid_date', 
    'missing_member', 
    'status_inconsistency', 
    'session_mismatch'
  ]).default('all'),
});

// GET /api/data-integrity/check - Run data integrity check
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
        !session.user.permissions?.includes('admin') &&
        !session.user.permissions?.includes('view_analytics')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(req.url);
    const options = checkOptionsSchema.parse({
      includeAutoFix: searchParams.get('includeAutoFix') === 'true',
      severityFilter: searchParams.get('severityFilter') || 'all',
      typeFilter: searchParams.get('typeFilter') || 'all',
    });

    // Get data from repositories
    const memberRepository = dbService.getMemberRepository();
    const attendanceRepository = dbService.getAttendanceRepository();
    
    const [members, attendanceRecords, attendanceSessions] = await Promise.all([
      memberRepository.getAllMembers(),
      attendanceRepository.getAllAttendanceRecords(),
      attendanceRepository.getAllAttendanceSessions(),
    ]);

    // Run integrity check
    const checker = new DataIntegrityChecker(members, attendanceRecords, attendanceSessions);
    const report = await checker.runFullCheck();

    // Apply filters
    let filteredIssues = report.issues;

    if (options.severityFilter !== 'all') {
      filteredIssues = filteredIssues.filter(issue => issue.severity === options.severityFilter);
    }

    if (options.typeFilter !== 'all') {
      filteredIssues = filteredIssues.filter(issue => issue.type === options.typeFilter);
    }

    const filteredReport = {
      ...report,
      issues: filteredIssues,
      summary: {
        critical: filteredIssues.filter(i => i.severity === 'critical').length,
        high: filteredIssues.filter(i => i.severity === 'high').length,
        medium: filteredIssues.filter(i => i.severity === 'medium').length,
        low: filteredIssues.filter(i => i.severity === 'low').length,
      },
    };

    return NextResponse.json({
      success: true,
      data: filteredReport,
      message: `Data integrity check completed. Found ${filteredIssues.length} issues.`,
    });

  } catch (error) {
    console.error('Data integrity check error:', error);
    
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

// POST /api/data-integrity/check - Run integrity check with custom options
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
        !session.user.permissions?.includes('admin') &&
        !session.user.permissions?.includes('view_analytics')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const options = checkOptionsSchema.parse(body);

    // Get data from repositories
    const memberRepository = dbService.getMemberRepository();
    const attendanceRepository = dbService.getAttendanceRepository();
    
    const [members, attendanceRecords, attendanceSessions] = await Promise.all([
      memberRepository.getAllMembers(),
      attendanceRepository.getAllAttendanceRecords(),
      attendanceRepository.getAllAttendanceSessions(),
    ]);

    // Run integrity check
    const checker = new DataIntegrityChecker(members, attendanceRecords, attendanceSessions);
    const report = await checker.runFullCheck();

    // Apply filters
    let filteredIssues = report.issues;

    if (options.severityFilter !== 'all') {
      filteredIssues = filteredIssues.filter(issue => issue.severity === options.severityFilter);
    }

    if (options.typeFilter !== 'all') {
      filteredIssues = filteredIssues.filter(issue => issue.type === options.typeFilter);
    }

    const filteredReport = {
      ...report,
      issues: filteredIssues,
      summary: {
        critical: filteredIssues.filter(i => i.severity === 'critical').length,
        high: filteredIssues.filter(i => i.severity === 'high').length,
        medium: filteredIssues.filter(i => i.severity === 'medium').length,
        low: filteredIssues.filter(i => i.severity === 'low').length,
      },
    };

    return NextResponse.json({
      success: true,
      data: filteredReport,
      message: `Data integrity check completed. Found ${filteredIssues.length} issues.`,
    });

  } catch (error) {
    console.error('Data integrity check error:', error);
    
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