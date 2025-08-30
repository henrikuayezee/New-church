import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { CreateMemberRequest, MemberListResponse, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schemas
const createMemberSchema = z.object({
  membershipNumber: z.string().optional(),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  group: z.string().min(1, 'Group is required'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  emergencyPhone: z.string().optional(),
  joinDate: z.string().optional(),
  notes: z.string().optional(),
});

const querySchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1)).optional().default('1'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(100)).optional().default('10'),
  search: z.string().optional(),
  group: z.string().optional(),
  status: z.enum(['active', 'inactive', 'transferred']).optional(),
});

// GET /api/members - List members with pagination and filtering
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

    const { searchParams } = new URL(req.url);
    const query = querySchema.parse(Object.fromEntries(searchParams));

    const memberRepository = dbService.getMemberRepository();
    
    // Use search functionality from repository
    const searchCriteria = {
      search: query.search,
      group: query.group,
      status: query.status || 'active', // default to active members
      limit: Number(query.limit),
      offset: (Number(query.page) - 1) * Number(query.limit),
    };

    const members = await memberRepository.searchMembers(searchCriteria);
    
    // Get total count for pagination (search without pagination)
    const allMatching = await memberRepository.searchMembers({
      search: query.search,
      group: query.group,
      status: query.status || 'active',
    });

    const response: ApiResponse<MemberListResponse> = {
      success: true,
      data: {
        members,
        total: allMatching.length,
        page: Number(query.page),
        limit: Number(query.limit),
      },
      pagination: {
        page: Number(query.page),
        limit: Number(query.limit),
        total: allMatching.length,
        pages: Math.ceil(allMatching.length / Number(query.limit)),
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Get members error:', error);
    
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

// POST /api/members - Create new member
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
        !session.user.permissions?.includes('manage_members')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const validatedData = createMemberSchema.parse(body);

    const memberRepository = dbService.getMemberRepository();
    
    // Check if membership number already exists (if provided)
    if (validatedData.membershipNumber) {
      const existingMember = await memberRepository.getMemberByMembershipNumber(validatedData.membershipNumber);
      if (existingMember) {
        return NextResponse.json(
          { success: false, error: 'Membership number already exists' },
          { status: 409 }
        );
      }
    }

    // Create member
    const newMember = await memberRepository.createMember(
      validatedData,
      session.user.id!
    );

    return NextResponse.json({
      success: true,
      data: newMember,
      message: 'Member created successfully',
    }, { status: 201 });

  } catch (error) {
    console.error('Create member error:', error);
    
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