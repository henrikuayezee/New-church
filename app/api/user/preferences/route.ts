import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { userPreferencesSchema, defaultPreferences } from '@/lib/preferences/user-preferences';
import { z } from 'zod';

// In a real application, this would be stored in a database
// For now, we'll simulate storage with a Map
const userPreferencesStore = new Map<string, any>();

// GET /api/user/preferences - Get user preferences
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = session.user.id || session.user.email;
    const userPrefs = userPreferencesStore.get(userId) || defaultPreferences;

    return NextResponse.json({
      success: true,
      data: userPrefs,
      message: 'Preferences retrieved successfully',
    });

  } catch (error) {
    console.error('Get preferences error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/user/preferences - Update user preferences
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const validatedPreferences = userPreferencesSchema.parse(body);

    const userId = session.user.id || session.user.email;
    userPreferencesStore.set(userId, validatedPreferences);

    return NextResponse.json({
      success: true,
      data: validatedPreferences,
      message: 'Preferences updated successfully',
    });

  } catch (error) {
    console.error('Update preferences error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid preferences data',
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

// DELETE /api/user/preferences - Reset user preferences to defaults
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = session.user.id || session.user.email;
    userPreferencesStore.set(userId, defaultPreferences);

    return NextResponse.json({
      success: true,
      data: defaultPreferences,
      message: 'Preferences reset to defaults',
    });

  } catch (error) {
    console.error('Reset preferences error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}