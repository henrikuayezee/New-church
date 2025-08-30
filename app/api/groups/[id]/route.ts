import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { UpdateGroupRequest, ApiResponse, MemberGroup } from '@/types';
import { z } from 'zod';

// Validation schema for updates
const updateGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required').optional(),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').optional(),
  isActive: z.boolean().optional(),
});

// GET /api/groups/[id] - Get specific group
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
        !session.user.permissions?.includes('manage_members') &&
        !session.user.permissions?.includes('view_dashboard')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const memberRepository = dbService.getMemberRepository();
    const group = await memberRepository.getGroupById(params.id);

    if (!group) {
      return NextResponse.json(
        { success: false, error: 'Group not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: group,
    });

  } catch (error) {
    console.error('Get group error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PATCH /api/groups/[id] - Update group
export async function PATCH(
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
        !session.user.permissions?.includes('admin_panel')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const memberRepository = dbService.getMemberRepository();
    const existingGroup = await memberRepository.getGroupById(params.id);

    if (!existingGroup) {
      return NextResponse.json(
        { success: false, error: 'Group not found' },
        { status: 404 }
      );
    }

    const body = await req.json();
    const updates = updateGroupSchema.parse(body);

    // Perform update
    const updatedGroup = await memberRepository.updateGroup(params.id, updates);

    if (!updatedGroup) {
      return NextResponse.json(
        { success: false, error: 'Failed to update group' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedGroup,
      message: 'Group updated successfully',
    });

  } catch (error) {
    console.error('Update group error:', error);
    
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

// DELETE /api/groups/[id] - Deactivate group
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

    // Check permissions
    if (!session.user.permissions?.includes('all') && 
        !session.user.permissions?.includes('admin_panel')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const memberRepository = dbService.getMemberRepository();
    const group = await memberRepository.getGroupById(params.id);

    if (!group) {
      return NextResponse.json(
        { success: false, error: 'Group not found' },
        { status: 404 }
      );
    }

    // Check if group has active members
    const membersInGroup = await memberRepository.getMembersByGroup(group.name);
    const activeMembers = membersInGroup.filter(m => m.status === 'active');
    
    if (activeMembers.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Cannot delete group with ${activeMembers.length} active members. Please move or deactivate members first.` 
        },
        { status: 400 }
      );
    }

    // Deactivate group
    const success = await memberRepository.updateGroup(params.id, { isActive: false });

    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete group' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Group deactivated successfully',
    });

  } catch (error) {
    console.error('Delete group error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}