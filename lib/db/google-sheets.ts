import { google, Auth, sheets_v4 } from 'googleapis';
import { User, Member, AttendanceRecord } from '@/types';

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  serviceAccountAuth: Auth.GoogleAuth;
}

export interface SheetData {
  values?: string[][];
}

// Sheet names as defined in our architecture
export const SHEET_NAMES = {
  USERS: 'Users',
  MEMBERS: 'Members',
  GROUPS: 'Groups',
  ATTENDANCE: 'Attendance',
  ATTENDANCE_SESSIONS: 'AttendanceSessions',
  SETTINGS: 'Settings',
} as const;

// Column mappings for each sheet
export const SHEET_COLUMNS = {
  USERS: {
    USERNAME: 0,
    PASSWORD_HASH: 1,
    SALT: 2,
    ROLE: 3,
    FULL_NAME: 4,
    EMAIL: 5,
    CREATED_DATE: 6,
    LAST_LOGIN: 7,
    IS_ACTIVE: 8,
    MUST_CHANGE_PASSWORD: 9,
  },
  MEMBERS: {
    MEMBERSHIP_NUMBER: 0,
    FIRST_NAME: 1,
    LAST_NAME: 2,
    FULL_NAME: 3,
    GROUP: 4,
    EMAIL: 5,
    PHONE: 6,
    DATE_OF_BIRTH: 7,
    GENDER: 8,
    ADDRESS: 9,
    EMERGENCY_CONTACT: 10,
    EMERGENCY_PHONE: 11,
    JOIN_DATE: 12,
    STATUS: 13,
    NOTES: 14,
    CREATED_DATE: 15,
    UPDATED_DATE: 16,
    CREATED_BY: 17,
    UPDATED_BY: 18,
  },
  GROUPS: {
    NAME: 0,
    DESCRIPTION: 1,
    COLOR: 2,
    IS_ACTIVE: 3,
    CREATED_DATE: 4,
    UPDATED_DATE: 5,
  },
  ATTENDANCE: {
    DATE: 0,
    MEMBER_ID: 1,
    MEMBERSHIP_NUMBER: 2,
    FULL_NAME: 3,
    GROUP: 4,
    STATUS: 5,
    TIMESTAMP: 6,
    MARKED_BY: 7,
    NOTES: 8,
    CREATED_DATE: 9,
    UPDATED_DATE: 10,
  },
  ATTENDANCE_SESSIONS: {
    DATE: 0,
    SESSION_NAME: 1,
    GROUP: 2,
    TOTAL_COUNT: 3,
    PRESENT_COUNT: 4,
    ABSENT_COUNT: 5,
    EXCUSED_COUNT: 6,
    CREATED_BY: 7,
    CREATED_DATE: 8,
    UPDATED_DATE: 9,
  },
} as const;

export class GoogleSheetsService {
  private sheets: sheets_v4.Sheets;
  private auth: Auth.GoogleAuth;
  private spreadsheetId: string;

  constructor(config: GoogleSheetsConfig) {
    this.auth = config.serviceAccountAuth;
    this.spreadsheetId = config.spreadsheetId;
    this.sheets = google.sheets({ version: 'v4', auth: this.auth });
  }

  /**
   * Initialize the Google Sheets service and verify connection
   */
  async initialize(): Promise<boolean> {
    try {
      // Test connection by getting spreadsheet metadata
      const response = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      });

      console.log(`Connected to spreadsheet: ${response.data.properties?.title}`);
      return true;
    } catch (error) {
      console.error('Failed to initialize Google Sheets service:', error);
      return false;
    }
  }

  /**
   * Test the connection to Google Sheets
   */
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      });

      return {
        success: true,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to connect to Google Sheets',
      };
    }
  }

  /**
   * Read data from a specific sheet range
   */
  async readSheet(
    sheetName: string,
    range?: string
  ): Promise<SheetData> {
    try {
      const fullRange = range ? `${sheetName}!${range}` : sheetName;
      
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: fullRange,
      });

      return {
        values: response.data.values || [],
      };
    } catch (error) {
      console.error(`Failed to read from sheet ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Write data to a specific sheet range
   */
  async writeSheet(
    sheetName: string,
    range: string,
    values: string[][]
  ): Promise<void> {
    try {
      const fullRange = `${sheetName}!${range}`;

      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: fullRange,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values,
        },
      });
    } catch (error) {
      console.error(`Failed to write to sheet ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Append data to the end of a sheet
   */
  async appendToSheet(
    sheetName: string,
    values: string[][]
  ): Promise<void> {
    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: sheetName,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values,
        },
      });
    } catch (error) {
      console.error(`Failed to append to sheet ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Clear data from a sheet range
   */
  async clearSheet(sheetName: string, range?: string): Promise<void> {
    try {
      const fullRange = range ? `${sheetName}!${range}` : sheetName;
      
      await this.sheets.spreadsheets.values.clear({
        spreadsheetId: this.spreadsheetId,
        range: fullRange,
      });
    } catch (error) {
      console.error(`Failed to clear sheet ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Batch update multiple ranges at once
   */
  async batchUpdate(updates: {
    range: string;
    values: string[][];
  }[]): Promise<void> {
    try {
      const data = updates.map(update => ({
        range: update.range,
        values: update.values,
      }));

      await this.sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: {
          valueInputOption: 'USER_ENTERED',
          data,
        },
      });
    } catch (error) {
      console.error('Failed to batch update sheets:', error);
      throw error;
    }
  }

  /**
   * Find rows that match a specific condition
   */
  async findRows(
    sheetName: string,
    columnIndex: number,
    value: string
  ): Promise<string[][]> {
    try {
      const data = await this.readSheet(sheetName);
      const rows = data.values || [];
      
      return rows.filter(row => row[columnIndex] === value);
    } catch (error) {
      console.error(`Failed to find rows in sheet ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Get the next available row number in a sheet
   */
  async getNextRowNumber(sheetName: string): Promise<number> {
    try {
      const data = await this.readSheet(sheetName);
      const rows = data.values || [];
      return rows.length + 1; // +1 because sheets are 1-indexed
    } catch (error) {
      console.error(`Failed to get next row number for sheet ${sheetName}:`, error);
      throw error;
    }
  }

  /**
   * Ensure required sheets exist and have proper headers
   */
  async initializeSheets(): Promise<void> {
    try {
      // Get existing sheets
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      });

      const existingSheets = spreadsheet.data.sheets?.map(
        sheet => sheet.properties?.title
      ) || [];

      // Define required sheets and their headers
      const requiredSheets = [
        {
          name: SHEET_NAMES.USERS,
          headers: [
            'username', 'password_hash', 'salt', 'role', 'full_name',
            'email', 'created_date', 'last_login', 'is_active', 'must_change_password'
          ],
        },
        {
          name: SHEET_NAMES.MEMBERS,
          headers: [
            'membership_number', 'first_name', 'last_name', 'full_name', 'group',
            'email', 'phone', 'date_of_birth', 'gender', 'address',
            'emergency_contact', 'emergency_phone', 'join_date', 'status', 'notes',
            'created_date', 'updated_date', 'created_by', 'updated_by'
          ],
        },
        {
          name: SHEET_NAMES.GROUPS,
          headers: [
            'name', 'description', 'color', 'is_active',
            'created_date', 'updated_date'
          ],
        },
        {
          name: SHEET_NAMES.ATTENDANCE,
          headers: [
            'date', 'member_id', 'membership_number', 'full_name', 'group',
            'status', 'timestamp', 'marked_by', 'notes', 'created_date', 'updated_date'
          ],
        },
        {
          name: SHEET_NAMES.ATTENDANCE_SESSIONS,
          headers: [
            'date', 'session_name', 'group', 'total_count', 'present_count',
            'absent_count', 'excused_count', 'created_by', 'created_date', 'updated_date'
          ],
        },
      ];

      // Create missing sheets
      for (const sheet of requiredSheets) {
        if (!existingSheets.includes(sheet.name)) {
          console.log(`Creating sheet: ${sheet.name}`);
          
          // Add the sheet
          await this.sheets.spreadsheets.batchUpdate({
            spreadsheetId: this.spreadsheetId,
            requestBody: {
              requests: [{
                addSheet: {
                  properties: {
                    title: sheet.name,
                  },
                },
              }],
            },
          });

          // Add headers
          await this.writeSheet(sheet.name, 'A1:Z1', [sheet.headers]);
        }
      }
    } catch (error) {
      console.error('Failed to initialize sheets:', error);
      throw error;
    }
  }
}

/**
 * Create and configure Google Sheets service
 */
export function createGoogleSheetsService(): GoogleSheetsService | null {
  try {
    const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY?.replace(/\\n/g, '\n');
    const clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
    const spreadsheetId = process.env.SPREADSHEET_ID;

    if (!privateKey || !clientEmail || !spreadsheetId) {
      console.warn('Google Sheets credentials not configured. Using mock data.');
      return null;
    }

    const auth = new google.auth.GoogleAuth({
      credentials: {
        private_key: privateKey,
        client_email: clientEmail,
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    return new GoogleSheetsService({
      spreadsheetId,
      serviceAccountAuth: auth,
    });
  } catch (error) {
    console.error('Failed to create Google Sheets service:', error);
    return null;
  }
}