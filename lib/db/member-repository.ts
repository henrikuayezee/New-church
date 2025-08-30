import { Member, MemberGroup, CreateMemberRequest, UpdateMemberRequest, CreateGroupRequest, UpdateGroupRequest } from '@/types';
import { GoogleSheetsService, SHEET_NAMES, SHEET_COLUMNS } from './google-sheets';

export class MemberRepository {
  constructor(private sheetsService: GoogleSheetsService) {}

  /**
   * Get all members from the Members sheet
   */
  async getAllMembers(): Promise<Member[]> {
    try {
      const data = await this.sheetsService.readSheet(SHEET_NAMES.MEMBERS);
      const rows = data.values || [];
      
      // Skip header row
      const memberRows = rows.slice(1);
      
      return memberRows.map((row, index) => this.mapRowToMember(row, index + 2));
    } catch (error) {
      console.error('Error getting all members:', error);
      throw error;
    }
  }

  /**
   * Get member by ID (row number)
   */
  async getMemberById(id: string): Promise<Member | null> {
    try {
      const members = await this.getAllMembers();
      return members.find(member => member.id === id) || null;
    } catch (error) {
      console.error('Error getting member by ID:', error);
      throw error;
    }
  }

  /**
   * Get member by membership number
   */
  async getMemberByMembershipNumber(membershipNumber: string): Promise<Member | null> {
    try {
      const members = await this.getAllMembers();
      return members.find(member => member.membershipNumber === membershipNumber) || null;
    } catch (error) {
      console.error('Error getting member by membership number:', error);
      throw error;
    }
  }

  /**
   * Create a new member
   */
  async createMember(memberData: CreateMemberRequest, createdBy: string): Promise<Member> {
    try {
      // Check if membership number already exists (if provided)
      if (memberData.membershipNumber) {
        const existingMember = await this.getMemberByMembershipNumber(memberData.membershipNumber);
        if (existingMember) {
          throw new Error('Membership number already exists');
        }
      }

      const now = new Date().toISOString();
      const fullName = `${memberData.firstName} ${memberData.lastName}`;
      
      // Generate membership number if not provided
      const membershipNumber = memberData.membershipNumber || await this.generateMembershipNumber();

      const rowData = [
        membershipNumber,
        memberData.firstName,
        memberData.lastName,
        fullName,
        memberData.group,
        memberData.email || '',
        memberData.phone || '',
        memberData.dateOfBirth || '',
        memberData.gender || '',
        memberData.address || '',
        memberData.emergencyContact || '',
        memberData.emergencyPhone || '',
        memberData.joinDate || now,
        'active', // default status
        memberData.notes || '',
        now, // created_date
        now, // updated_date
        createdBy, // created_by
        createdBy, // updated_by
      ];

      // Append to sheet
      await this.sheetsService.appendToSheet(SHEET_NAMES.MEMBERS, [rowData]);

      // Get the row number for the new member
      const nextRowNumber = await this.sheetsService.getNextRowNumber(SHEET_NAMES.MEMBERS);
      
      return this.mapRowToMember(rowData, nextRowNumber);
    } catch (error) {
      console.error('Error creating member:', error);
      throw error;
    }
  }

  /**
   * Update member information
   */
  async updateMember(id: string, updates: UpdateMemberRequest, updatedBy: string): Promise<Member | null> {
    try {
      const members = await this.getAllMembers();
      const memberIndex = members.findIndex(member => member.id === id);
      
      if (memberIndex === -1) {
        return null;
      }

      const member = members[memberIndex];
      const rowNumber = parseInt(id);

      // Check if membership number conflicts (if being updated)
      if (updates.membershipNumber && updates.membershipNumber !== member.membershipNumber) {
        const existingMember = await this.getMemberByMembershipNumber(updates.membershipNumber);
        if (existingMember) {
          throw new Error('Membership number already exists');
        }
      }

      // Prepare updated member data
      const updatedMember = { ...member, ...updates, updatedDate: new Date().toISOString() };
      
      // Recalculate full name if first or last name changed
      if (updates.firstName || updates.lastName) {
        updatedMember.fullName = `${updatedMember.firstName} ${updatedMember.lastName}`;
      }

      const rowData = [
        updatedMember.membershipNumber || '',
        updatedMember.firstName,
        updatedMember.lastName,
        updatedMember.fullName,
        updatedMember.group,
        updatedMember.email || '',
        updatedMember.phone || '',
        updatedMember.dateOfBirth || '',
        updatedMember.gender || '',
        updatedMember.address || '',
        updatedMember.emergencyContact || '',
        updatedMember.emergencyPhone || '',
        updatedMember.joinDate || '',
        updatedMember.status,
        updatedMember.notes || '',
        member.createdDate,
        updatedMember.updatedDate,
        member.createdBy || '',
        updatedBy,
      ];

      // Update the specific row
      await this.sheetsService.writeSheet(
        SHEET_NAMES.MEMBERS,
        `A${rowNumber}:S${rowNumber}`,
        [rowData]
      );

      return updatedMember;
    } catch (error) {
      console.error('Error updating member:', error);
      throw error;
    }
  }

  /**
   * Delete member (set status to inactive)
   */
  async deleteMember(id: string, deletedBy: string): Promise<boolean> {
    try {
      const updatedMember = await this.updateMember(id, { status: 'inactive' }, deletedBy);
      return updatedMember !== null;
    } catch (error) {
      console.error('Error deleting member:', error);
      throw error;
    }
  }

  /**
   * Get all groups from the Groups sheet
   */
  async getAllGroups(): Promise<MemberGroup[]> {
    try {
      const data = await this.sheetsService.readSheet(SHEET_NAMES.GROUPS);
      const rows = data.values || [];
      
      // Skip header row
      const groupRows = rows.slice(1);
      
      return groupRows.map((row, index) => this.mapRowToGroup(row, index + 2));
    } catch (error) {
      console.error('Error getting all groups:', error);
      throw error;
    }
  }

  /**
   * Get group by ID
   */
  async getGroupById(id: string): Promise<MemberGroup | null> {
    try {
      const groups = await this.getAllGroups();
      return groups.find(group => group.id === id) || null;
    } catch (error) {
      console.error('Error getting group by ID:', error);
      throw error;
    }
  }

  /**
   * Create a new group
   */
  async createGroup(groupData: CreateGroupRequest): Promise<MemberGroup> {
    try {
      // Check if group name already exists
      const groups = await this.getAllGroups();
      const existingGroup = groups.find(g => g.name.toLowerCase() === groupData.name.toLowerCase());
      if (existingGroup) {
        throw new Error('Group name already exists');
      }

      const now = new Date().toISOString();
      
      const rowData = [
        groupData.name,
        groupData.description || '',
        groupData.color || '#3B82F6', // default blue color
        'TRUE', // is_active
        now, // created_date
        now, // updated_date
      ];

      // Append to sheet
      await this.sheetsService.appendToSheet(SHEET_NAMES.GROUPS, [rowData]);

      // Get the row number for the new group
      const nextRowNumber = await this.sheetsService.getNextRowNumber(SHEET_NAMES.GROUPS);
      
      return this.mapRowToGroup(rowData, nextRowNumber);
    } catch (error) {
      console.error('Error creating group:', error);
      throw error;
    }
  }

  /**
   * Update group information
   */
  async updateGroup(id: string, updates: UpdateGroupRequest): Promise<MemberGroup | null> {
    try {
      const groups = await this.getAllGroups();
      const groupIndex = groups.findIndex(group => group.id === id);
      
      if (groupIndex === -1) {
        return null;
      }

      const group = groups[groupIndex];
      const rowNumber = parseInt(id);

      // Check if group name conflicts (if being updated)
      if (updates.name && updates.name !== group.name) {
        const existingGroup = groups.find(g => 
          g.name.toLowerCase() === updates.name!.toLowerCase() && g.id !== id
        );
        if (existingGroup) {
          throw new Error('Group name already exists');
        }
      }

      // Prepare updated group data
      const updatedGroup = { ...group, ...updates, updatedDate: new Date().toISOString() };

      const rowData = [
        updatedGroup.name,
        updatedGroup.description || '',
        updatedGroup.color || '#3B82F6',
        updatedGroup.isActive ? 'TRUE' : 'FALSE',
        group.createdDate,
        updatedGroup.updatedDate,
      ];

      // Update the specific row
      await this.sheetsService.writeSheet(
        SHEET_NAMES.GROUPS,
        `A${rowNumber}:F${rowNumber}`,
        [rowData]
      );

      return updatedGroup;
    } catch (error) {
      console.error('Error updating group:', error);
      throw error;
    }
  }

  /**
   * Get members by group
   */
  async getMembersByGroup(groupName: string): Promise<Member[]> {
    try {
      const members = await this.getAllMembers();
      return members.filter(member => member.group === groupName);
    } catch (error) {
      console.error('Error getting members by group:', error);
      throw error;
    }
  }

  /**
   * Search members by various criteria
   */
  async searchMembers(criteria: {
    search?: string;
    group?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<Member[]> {
    try {
      let members = await this.getAllMembers();

      // Apply filters
      if (criteria.search) {
        const searchTerm = criteria.search.toLowerCase();
        members = members.filter(member =>
          member.fullName.toLowerCase().includes(searchTerm) ||
          member.email?.toLowerCase().includes(searchTerm) ||
          member.membershipNumber?.toLowerCase().includes(searchTerm) ||
          member.phone?.toLowerCase().includes(searchTerm)
        );
      }

      if (criteria.group) {
        members = members.filter(member => member.group === criteria.group);
      }

      if (criteria.status) {
        members = members.filter(member => member.status === criteria.status);
      }

      // Apply pagination
      if (criteria.offset) {
        members = members.slice(criteria.offset);
      }

      if (criteria.limit) {
        members = members.slice(0, criteria.limit);
      }

      return members;
    } catch (error) {
      console.error('Error searching members:', error);
      throw error;
    }
  }

  /**
   * Generate next available membership number
   */
  private async generateMembershipNumber(): Promise<string> {
    try {
      const members = await this.getAllMembers();
      const existingNumbers = members
        .map(m => m.membershipNumber)
        .filter(Boolean)
        .map(num => parseInt(num!))
        .filter(num => !isNaN(num));

      const maxNumber = Math.max(0, ...existingNumbers);
      return (maxNumber + 1).toString().padStart(4, '0');
    } catch (error) {
      console.error('Error generating membership number:', error);
      return '0001';
    }
  }

  /**
   * Map sheet row to Member object
   */
  private mapRowToMember(row: string[], rowNumber: number): Member {
    const cols = SHEET_COLUMNS.MEMBERS;
    
    return {
      id: rowNumber.toString(),
      membershipNumber: row[cols.MEMBERSHIP_NUMBER] || undefined,
      firstName: row[cols.FIRST_NAME] || '',
      lastName: row[cols.LAST_NAME] || '',
      fullName: row[cols.FULL_NAME] || '',
      group: row[cols.GROUP] || '',
      email: row[cols.EMAIL] || undefined,
      phone: row[cols.PHONE] || undefined,
      dateOfBirth: row[cols.DATE_OF_BIRTH] || undefined,
      gender: (row[cols.GENDER] as any) || undefined,
      address: row[cols.ADDRESS] || undefined,
      emergencyContact: row[cols.EMERGENCY_CONTACT] || undefined,
      emergencyPhone: row[cols.EMERGENCY_PHONE] || undefined,
      joinDate: row[cols.JOIN_DATE] || undefined,
      status: (row[cols.STATUS] as any) || 'active',
      notes: row[cols.NOTES] || undefined,
      createdDate: row[cols.CREATED_DATE] || new Date().toISOString(),
      updatedDate: row[cols.UPDATED_DATE] || new Date().toISOString(),
      createdBy: row[cols.CREATED_BY] || undefined,
      updatedBy: row[cols.UPDATED_BY] || undefined,
    };
  }

  /**
   * Map sheet row to MemberGroup object
   */
  private mapRowToGroup(row: string[], rowNumber: number): MemberGroup {
    const cols = SHEET_COLUMNS.GROUPS;
    
    return {
      id: rowNumber.toString(),
      name: row[cols.NAME] || '',
      description: row[cols.DESCRIPTION] || undefined,
      color: row[cols.COLOR] || '#3B82F6',
      isActive: row[cols.IS_ACTIVE] === 'TRUE',
      memberCount: 0, // Will be calculated separately
      createdDate: row[cols.CREATED_DATE] || new Date().toISOString(),
      updatedDate: row[cols.UPDATED_DATE] || undefined,
    };
  }

  /**
   * Update group member counts
   */
  async updateGroupMemberCounts(): Promise<void> {
    try {
      const [members, groups] = await Promise.all([
        this.getAllMembers(),
        this.getAllGroups()
      ]);

      // Count active members by group
      const memberCounts: Record<string, number> = {};
      members
        .filter(m => m.status === 'active')
        .forEach(member => {
          memberCounts[member.group] = (memberCounts[member.group] || 0) + 1;
        });

      // Update each group's member count property (in memory only)
      groups.forEach(group => {
        group.memberCount = memberCounts[group.name] || 0;
      });
    } catch (error) {
      console.error('Error updating group member counts:', error);
      throw error;
    }
  }
}