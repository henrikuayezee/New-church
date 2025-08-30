import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dbService } from '@/lib/db';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const connectionStatus = dbService.getConnectionStatus();
    
    return NextResponse.json({
      success: true,
      data: {
        connected: connectionStatus.connected,
        source: connectionStatus.source,
        message: connectionStatus.message,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to check connection status',
        data: {
          connected: false,
          source: 'unknown',
          message: 'Error checking connection status',
          timestamp: new Date().toISOString()
        }
      },
      { status: 500 }
    );
  }
}