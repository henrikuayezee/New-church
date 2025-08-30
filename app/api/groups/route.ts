import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { CreateGroupRequest, MemberGroup, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schemas
const createGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required'),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').optional(),
});

// GET /api/groups - List all groups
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
        !session.user.permissions?.includes('manage_members') &&
        !session.user.permissions?.includes('view_dashboard')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const memberRepository = dbService.getMemberRepository();
    const groups = await memberRepository.getAllGroups();

    return NextResponse.json({
      success: true,
      data: groups,
    });

  } catch (error) {
    console.error('Get groups error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/groups - Create new group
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
        !session.user.permissions?.includes('admin_panel')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const validatedData = createGroupSchema.parse(body);

    const memberRepository = dbService.getMemberRepository();
    
    // Create group
    const newGroup = await memberRepository.createGroup(validatedData);

    return NextResponse.json({
      success: true,
      data: newGroup,
      message: 'Group created successfully',
    }, { status: 201 });

  } catch (error) {
    console.error('Create group error:', error);
    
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

    if (error instanceof Error && error.message === 'Group name already exists') {
      return NextResponse.json(
        { success: false, error: 'Group name already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}