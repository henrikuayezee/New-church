import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createGoogleSheetsService } from '@/lib/db/google-sheets';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Only allow super admins to test connection
    if (!session || session.user.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const sheetsService = createGoogleSheetsService();
    
    if (!sheetsService) {
      return NextResponse.json({
        success: false,
        error: 'Google Sheets service not configured',
        details: {
          hasPrivateKey: !!process.env.GOOGLE_SHEETS_PRIVATE_KEY,
          hasClientEmail: !!process.env.GOOGLE_SHEETS_CLIENT_EMAIL,
          hasSpreadsheetId: !!process.env.SPREADSHEET_ID,
        }
      });
    }

    // Test the connection
    const connectionTest = await sheetsService.testConnection();
    
    if (!connectionTest.success) {
      return NextResponse.json({
        success: false,
        error: connectionTest.error,
        details: 'Failed to connect to Google Sheets API'
      });
    }

    // Try to initialize/verify sheets structure
    try {
      await sheetsService.initializeSheets();
    } catch (initError: any) {
      console.warn('Sheet initialization warning:', initError.message);
    }

    return NextResponse.json({
      success: true,
      message: 'Successfully connected to Google Sheets',
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('Connection test error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: error.message 
      },
      { status: 500 }
    );
  }
}