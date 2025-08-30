import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { CreateUserRequest, UserListResponse, ApiResponse } from '@/types';
import { z } from 'zod';

// Validation schemas
const createUserSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  email: z.string().email('Invalid email format'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  role: z.enum(['super_admin', 'admin', 'staff', 'viewer']),
  mustChangePassword: z.boolean().optional().default(false),
});

const querySchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1)).optional().default('1'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(100)).optional().default('10'),
  search: z.string().optional(),
  role: z.enum(['super_admin', 'admin', 'staff', 'viewer']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

// GET /api/users - List users with pagination and filtering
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
        !session.user.permissions?.includes('admin_panel')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const query = querySchema.parse(Object.fromEntries(searchParams));

    const userRepository = dbService.getUserRepository();
    let users = await userRepository.getAllUsers();

    // Apply filters
    if (query.search) {
      const searchTerm = query.search.toLowerCase();
      users = users.filter(user => 
        user.fullName.toLowerCase().includes(searchTerm) ||
        user.username.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm)
      );
    }

    if (query.role) {
      users = users.filter(user => user.role === query.role);
    }

    if (query.status) {
      const isActive = query.status === 'active';
      users = users.filter(user => user.isActive === isActive);
    }

    // Pagination
    const page = Number(query.page);
    const limit = Number(query.limit);
    const total = users.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    
    const paginatedUsers = users.slice(startIndex, endIndex);

    const response: ApiResponse<UserListResponse> = {
      success: true,
      data: {
        users: paginatedUsers,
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
    console.error('Get users error:', error);
    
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

// POST /api/users - Create new user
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
    const validatedData = createUserSchema.parse(body);

    const userRepository = dbService.getUserRepository();
    
    // Check if username or email already exists
    const existingUserByUsername = await userRepository.getUserByUsername(validatedData.username);
    if (existingUserByUsername) {
      return NextResponse.json(
        { success: false, error: 'Username already exists' },
        { status: 409 }
      );
    }

    const existingUsers = await userRepository.getAllUsers();
    const existingUserByEmail = existingUsers.find(user => user.email === validatedData.email);
    if (existingUserByEmail) {
      return NextResponse.json(
        { success: false, error: 'Email already exists' },
        { status: 409 }
      );
    }

    // Create user
    const newUser = await userRepository.createUser({
      username: validatedData.username,
      password: validatedData.password,
      email: validatedData.email,
      fullName: validatedData.fullName,
      role: validatedData.role,
      mustChangePassword: validatedData.mustChangePassword,
    });

    // Remove sensitive data from response
    const { ...userResponse } = newUser;

    return NextResponse.json({
      success: true,
      data: userResponse,
      message: 'User created successfully',
    }, { status: 201 });

  } catch (error) {
    console.error('Create user error:', error);
    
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