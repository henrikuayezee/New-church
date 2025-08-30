import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { currentPassword, newPassword } = await req.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    try {
      const userRepository = dbService.getUserRepository();
      
      // Verify current password
      const user = await userRepository.verifyPassword(
        session.user.username!,
        currentPassword
      );
      
      if (!user) {
        return NextResponse.json(
          { success: false, error: 'Current password is incorrect' },
          { status: 400 }
        );
      }
      
      // Update password
      const updateSuccess = await userRepository.updateUserPassword(
        session.user.username!,
        newPassword
      );
      
      if (!updateSuccess) {
        return NextResponse.json(
          { success: false, error: 'Failed to update password' },
          { status: 500 }
        );
      }
      
      console.log(`Password changed successfully for user ${session.user.username}`);
      
      return NextResponse.json({
        success: true,
        message: 'Password changed successfully'
      });
      
    } catch (dbError) {
      console.error('Database error during password change:', dbError);
      return NextResponse.json(
        { success: false, error: 'Failed to update password' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}