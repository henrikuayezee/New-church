import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { UpdateMemberRequest, ApiResponse, Member } from '@/types';
import { z } from 'zod';

// Validation schema for updates
const updateMemberSchema = z.object({
  membershipNumber: z.string().optional(),
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  group: z.string().min(1, 'Group is required').optional(),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  emergencyPhone: z.string().optional(),
  joinDate: z.string().optional(),
  status: z.enum(['active', 'inactive', 'transferred']).optional(),
  notes: z.string().optional(),
});

// GET /api/members/[id] - Get specific member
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
    const member = await memberRepository.getMemberById(params.id);

    if (!member) {
      return NextResponse.json(
        { success: false, error: 'Member not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: member,
    });

  } catch (error) {
    console.error('Get member error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PATCH /api/members/[id] - Update member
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
        !session.user.permissions?.includes('manage_members')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const memberRepository = dbService.getMemberRepository();
    const existingMember = await memberRepository.getMemberById(params.id);

    if (!existingMember) {
      return NextResponse.json(
        { success: false, error: 'Member not found' },
        { status: 404 }
      );
    }

    const body = await req.json();
    const updates = updateMemberSchema.parse(body);

    // Check for membership number uniqueness if being updated
    if (updates.membershipNumber && updates.membershipNumber !== existingMember.membershipNumber) {
      const memberWithSameNumber = await memberRepository.getMemberByMembershipNumber(updates.membershipNumber);
      if (memberWithSameNumber) {
        return NextResponse.json(
          { success: false, error: 'Membership number already exists' },
          { status: 409 }
        );
      }
    }

    // Perform update
    const updatedMember = await memberRepository.updateMember(
      params.id,
      updates,
      session.user.id!
    );

    if (!updatedMember) {
      return NextResponse.json(
        { success: false, error: 'Failed to update member' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedMember,
      message: 'Member updated successfully',
    });

  } catch (error) {
    console.error('Update member error:', error);
    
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

// DELETE /api/members/[id] - Deactivate member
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
        !session.user.permissions?.includes('manage_members')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const memberRepository = dbService.getMemberRepository();
    const member = await memberRepository.getMemberById(params.id);

    if (!member) {
      return NextResponse.json(
        { success: false, error: 'Member not found' },
        { status: 404 }
      );
    }

    // Soft delete by setting status to inactive
    const success = await memberRepository.deleteMember(params.id, session.user.id!);

    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete member' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Member deactivated successfully',
    });

  } catch (error) {
    console.error('Delete member error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}