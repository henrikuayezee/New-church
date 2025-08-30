export const USER_ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  STAFF: 'staff',
  VIEWER: 'viewer',
} as const;

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  EXCUSED: 'excused',
} as const;

export const PERMISSIONS = {
  ALL: 'all',
  VIEW_DASHBOARD: 'view_dashboard',
  MARK_ATTENDANCE: 'mark_attendance',
  MANAGE_MEMBERS: 'manage_members',
  VIEW_ANALYTICS: 'view_analytics',
  GENERATE_REPORTS: 'generate_reports',
  VIEW_HISTORY: 'view_history',
  ADMIN_PANEL: 'admin_panel',
} as const;

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  ATTENDANCE: '/dashboard/attendance',
  ATTENDANCE_MARK: '/dashboard/attendance/mark',
  MEMBERS: '/dashboard/members',
  GROUPS: '/dashboard/groups',
  ANALYTICS: '/dashboard/analytics',
  REPORTS: '/dashboard/reports',
  HISTORY: '/dashboard/history',
  ADMIN: '/dashboard/admin',
  DATA_INTEGRITY: '/dashboard/admin/data-integrity',
  SETTINGS: '/dashboard/settings',
  PREFERENCES: '/dashboard/settings/preferences',
  USERS: '/admin/users',
} as const;