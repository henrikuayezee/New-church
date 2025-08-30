import bcrypt from 'bcryptjs';
import { User } from '@/types';
import { GoogleSheetsService, SHEET_NAMES, SHEET_COLUMNS } from './google-sheets';

export class UserRepository {
  constructor(private sheetsService: GoogleSheetsService) {}

  /**
   * Get all users from the Users sheet
   */
  async getAllUsers(): Promise<User[]> {
    try {
      const data = await this.sheetsService.readSheet(SHEET_NAMES.USERS);
      const rows = data.values || [];
      
      // Skip header row
      const userRows = rows.slice(1);
      
      return userRows.map((row, index) => this.mapRowToUser(row, index + 2));
    } catch (error) {
      console.error('Error getting all users:', error);
      throw error;
    }
  }

  /**
   * Get user by username
   */
  async getUserByUsername(username: string): Promise<User | null> {
    try {
      const users = await this.getAllUsers();
      return users.find(user => user.username === username) || null;
    } catch (error) {
      console.error('Error getting user by username:', error);
      throw error;
    }
  }

  /**
   * Get user by ID (row number)
   */
  async getUserById(id: string): Promise<User | null> {
    try {
      const users = await this.getAllUsers();
      return users.find(user => user.id === id) || null;
    } catch (error) {
      console.error('Error getting user by ID:', error);
      throw error;
    }
  }

  /**
   * Create a new user
   */
  async createUser(userData: {
    username: string;
    password: string;
    role: string;
    fullName: string;
    email: string;
    mustChangePassword?: boolean;
  }): Promise<User> {
    try {
      // Check if username already exists
      const existingUser = await this.getUserByUsername(userData.username);
      if (existingUser) {
        throw new Error('Username already exists');
      }

      // Hash password
      const saltRounds = 10;
      const salt = await bcrypt.genSalt(saltRounds);
      const passwordHash = await bcrypt.hash(userData.password, salt);

      const now = new Date().toISOString();
      const rowData = [
        userData.username,
        passwordHash,
        salt,
        userData.role,
        userData.fullName,
        userData.email,
        now, // created_date
        '', // last_login (empty initially)
        'TRUE', // is_active
        userData.mustChangePassword ? 'TRUE' : 'FALSE', // must_change_password
      ];

      // Append to sheet
      await this.sheetsService.appendToSheet(SHEET_NAMES.USERS, [rowData]);

      // Get the row number for the new user
      const nextRowNumber = await this.sheetsService.getNextRowNumber(SHEET_NAMES.USERS);
      
      return this.mapRowToUser(rowData, nextRowNumber);
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  /**
   * Update user information
   */
  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    try {
      const users = await this.getAllUsers();
      const userIndex = users.findIndex(user => user.id === id);
      
      if (userIndex === -1) {
        return null;
      }

      const user = users[userIndex];
      const rowNumber = parseInt(id);
      
      // Prepare updated row data
      const updatedUser = { ...user, ...updates, updatedDate: new Date().toISOString() };
      
      const rowData = [
        updatedUser.username,
        user.id, // Keep original password hash
        '', // Keep original salt
        updatedUser.role,
        updatedUser.fullName,
        updatedUser.email,
        user.createdDate,
        updates.lastLogin || user.lastLogin || '',
        updatedUser.isActive ? 'TRUE' : 'FALSE',
        updatedUser.mustChangePassword ? 'TRUE' : 'FALSE',
      ];

      // Update the specific row
      await this.sheetsService.writeSheet(
        SHEET_NAMES.USERS,
        `A${rowNumber}:J${rowNumber}`,
        [rowData]
      );

      return updatedUser;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  /**
   * Update user password
   */
  async updateUserPassword(username: string, newPassword: string): Promise<boolean> {
    try {
      const user = await this.getUserByUsername(username);
      if (!user) {
        return false;
      }

      // Hash new password
      const saltRounds = 10;
      const salt = await bcrypt.genSalt(saltRounds);
      const passwordHash = await bcrypt.hash(newPassword, salt);

      const rowNumber = parseInt(user.id);

      // Update password fields and remove must_change_password flag
      const rowData = [
        user.username,
        passwordHash,
        salt,
        user.role,
        user.fullName,
        user.email,
        user.createdDate,
        user.lastLogin || '',
        user.isActive ? 'TRUE' : 'FALSE',
        'FALSE', // must_change_password = false after update
      ];

      await this.sheetsService.writeSheet(
        SHEET_NAMES.USERS,
        `A${rowNumber}:J${rowNumber}`,
        [rowData]
      );

      return true;
    } catch (error) {
      console.error('Error updating user password:', error);
      throw error;
    }
  }

  /**
   * Verify user password
   */
  async verifyPassword(username: string, password: string): Promise<User | null> {
    try {
      // Get raw data to access password hash
      const data = await this.sheetsService.readSheet(SHEET_NAMES.USERS);
      const rows = data.values || [];
      
      // Skip header row
      const userRows = rows.slice(1);
      
      const userRow = userRows.find(row => row[SHEET_COLUMNS.USERS.USERNAME] === username);
      
      if (!userRow) {
        return null;
      }

      const passwordHash = userRow[SHEET_COLUMNS.USERS.PASSWORD_HASH];
      const isActive = userRow[SHEET_COLUMNS.USERS.IS_ACTIVE] === 'TRUE';
      
      if (!isActive) {
        return null;
      }

      const isValidPassword = await bcrypt.compare(password, passwordHash);
      
      if (isValidPassword) {
        // Map to User object
        const rowIndex = userRows.indexOf(userRow) + 2; // +2 for header and 1-based indexing
        return this.mapRowToUser(userRow, rowIndex);
      }

      return null;
    } catch (error) {
      console.error('Error verifying password:', error);
      throw error;
    }
  }

  /**
   * Update user's last login time
   */
  async updateLastLogin(username: string): Promise<void> {
    try {
      const user = await this.getUserByUsername(username);
      if (user) {
        await this.updateUser(user.id, { 
          lastLogin: new Date().toISOString() 
        });
      }
    } catch (error) {
      console.error('Error updating last login:', error);
      // Don't throw - this is not critical
    }
  }

  /**
   * Delete user (deactivate)
   */
  async deleteUser(id: string): Promise<boolean> {
    try {
      const updatedUser = await this.updateUser(id, { isActive: false });
      return updatedUser !== null;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }

  /**
   * Map sheet row to User object
   */
  private mapRowToUser(row: string[], rowNumber: number): User {
    const cols = SHEET_COLUMNS.USERS;
    
    return {
      id: rowNumber.toString(),
      username: row[cols.USERNAME] || '',
      email: row[cols.EMAIL] || '',
      fullName: row[cols.FULL_NAME] || '',
      role: row[cols.ROLE] as any || 'viewer',
      isActive: row[cols.IS_ACTIVE] === 'TRUE',
      mustChangePassword: row[cols.MUST_CHANGE_PASSWORD] === 'TRUE',
      createdDate: row[cols.CREATED_DATE] || new Date().toISOString(),
      lastLogin: row[cols.LAST_LOGIN] || undefined,
    };
  }

  /**
   * Initialize default admin user if no users exist
   */
  async initializeDefaultUsers(): Promise<void> {
    try {
      const users = await this.getAllUsers();
      
      if (users.length === 0) {
        console.log('No users found, creating default admin user');
        
        await this.createUser({
          username: 'admin',
          password: 'admin123',
          role: 'super_admin',
          fullName: 'System Administrator',
          email: 'admin@church.com',
          mustChangePassword: false,
        });

        await this.createUser({
          username: 'pastor',
          password: 'pastor123', 
          role: 'admin',
          fullName: 'Pastor Smith',
          email: 'pastor@church.com',
          mustChangePassword: false,
        });

        await this.createUser({
          username: 'staff',
          password: 'staff123',
          role: 'staff', 
          fullName: 'Church Staff',
          email: 'staff@church.com',
          mustChangePassword: true,
        });

        console.log('Default users created successfully');
      }
    } catch (error) {
      console.error('Error initializing default users:', error);
      throw error;
    }
  }
}