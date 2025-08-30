import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';
import { UpdateUserRequest, ApiResponse, User } from '@/types';
import { z } from 'zod';

// Validation schema for updates
const updateUserSchema = z.object({
  email: z.string().email('Invalid email format').optional(),
  fullName: z.string().min(2, 'Full name must be at least 2 characters').optional(),
  role: z.enum(['super_admin', 'admin', 'staff', 'viewer']).optional(),
  isActive: z.boolean().optional(),
  mustChangePassword: z.boolean().optional(),
});

// GET /api/users/[id] - Get specific user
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

    // Users can view their own profile, admins can view any user
    const canViewUser = session.user.permissions?.includes('all') ||
                       session.user.permissions?.includes('admin_panel') ||
                       session.user.id === params.id;

    if (!canViewUser) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const userRepository = dbService.getUserRepository();
    const user = await userRepository.getUserById(params.id);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user,
    });

  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PATCH /api/users/[id] - Update user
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

    const userRepository = dbService.getUserRepository();
    const targetUser = await userRepository.getUserById(params.id);

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const body = await req.json();
    const updates = updateUserSchema.parse(body);

    // Permission checks
    const isOwnProfile = session.user.id === params.id;
    const hasAdminPermissions = session.user.permissions?.includes('all') ||
                               session.user.permissions?.includes('admin_panel');

    // Users can only update their own profile (limited fields)
    if (isOwnProfile && !hasAdminPermissions) {
      // Only allow email and fullName updates for own profile
      const allowedUpdates: UpdateUserRequest = {};
      if (updates.email) allowedUpdates.email = updates.email;
      if (updates.fullName) allowedUpdates.fullName = updates.fullName;
      
      if (Object.keys(allowedUpdates).length !== Object.keys(updates).length) {
        return NextResponse.json(
          { success: false, error: 'Insufficient permissions to modify these fields' },
          { status: 403 }
        );
      }
    } else if (!hasAdminPermissions) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Prevent users from modifying super_admin role unless they are super_admin
    if (updates.role && updates.role === 'super_admin' && session.user.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, error: 'Only super admins can assign super admin role' },
        { status: 403 }
      );
    }

    // Prevent demoting the last super admin
    if (updates.role && targetUser.role === 'super_admin' && updates.role !== 'super_admin') {
      const allUsers = await userRepository.getAllUsers();
      const superAdminCount = allUsers.filter(u => u.role === 'super_admin' && u.isActive).length;
      
      if (superAdminCount <= 1) {
        return NextResponse.json(
          { success: false, error: 'Cannot demote the last active super admin' },
          { status: 400 }
        );
      }
    }

    // Check for email uniqueness if email is being updated
    if (updates.email && updates.email !== targetUser.email) {
      const allUsers = await userRepository.getAllUsers();
      const existingUserWithEmail = allUsers.find(u => u.email === updates.email && u.id !== params.id);
      
      if (existingUserWithEmail) {
        return NextResponse.json(
          { success: false, error: 'Email already exists' },
          { status: 409 }
        );
      }
    }

    // Perform update
    const updatedUser = await userRepository.updateUser(params.id, {
      ...updates,
      updatedDate: new Date().toISOString(),
      updatedBy: session.user.id,
    });

    if (!updatedUser) {
      return NextResponse.json(
        { success: false, error: 'Failed to update user' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedUser,
      message: 'User updated successfully',
    });

  } catch (error) {
    console.error('Update user error:', error);
    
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

// DELETE /api/users/[id] - Deactivate user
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

    // Only admins can delete users
    if (!session.user.permissions?.includes('all') && 
        !session.user.permissions?.includes('admin_panel')) {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const userRepository = dbService.getUserRepository();
    const targetUser = await userRepository.getUserById(params.id);

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Prevent self-deletion
    if (session.user.id === params.id) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete your own account' },
        { status: 400 }
      );
    }

    // Prevent deleting the last super admin
    if (targetUser.role === 'super_admin') {
      const allUsers = await userRepository.getAllUsers();
      const superAdminCount = allUsers.filter(u => u.role === 'super_admin' && u.isActive).length;
      
      if (superAdminCount <= 1) {
        return NextResponse.json(
          { success: false, error: 'Cannot delete the last active super admin' },
          { status: 400 }
        );
      }
    }

    // Deactivate user instead of hard delete
    const success = await userRepository.deleteUser(params.id);

    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete user' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'User deactivated successfully',
    });

  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}