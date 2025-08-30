import { z } from 'zod';

// User preferences schema
export const userPreferencesSchema = z.object({
  ui: z.object({
    theme: z.enum(['light', 'dark', 'system']).default('system'),
    sidebarCollapsed: z.boolean().default(false),
    density: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
    language: z.string().default('en'),
    dateFormat: z.enum(['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD']).default('MM/DD/YYYY'),
    timeFormat: z.enum(['12h', '24h']).default('12h'),
  }),
  dashboard: z.object({
    defaultView: z.enum(['overview', 'attendance', 'analytics']).default('overview'),
    showQuickActions: z.boolean().default(true),
    chartsEnabled: z.boolean().default(true),
    refreshInterval: z.enum(['off', '30s', '1m', '5m', '15m']).default('5m'),
    defaultDateRange: z.enum(['today', 'week', 'month', 'quarter']).default('week'),
  }),
  attendance: z.object({
    defaultStatus: z.enum(['present', 'absent', 'excused']).default('present'),
    showMemberPhotos: z.boolean().default(true),
    groupByDefault: z.string().optional(),
    autoSave: z.boolean().default(true),
    confirmBeforeSubmit: z.boolean().default(true),
    soundEnabled: z.boolean().default(false),
  }),
  reports: z.object({
    defaultFormat: z.enum(['pdf', 'excel', 'csv']).default('pdf'),
    includeCharts: z.boolean().default(true),
    includeDetails: z.boolean().default(true),
    autoDownload: z.boolean().default(true),
    emailReports: z.boolean().default(false),
    emailAddress: z.string().email().optional(),
  }),
  notifications: z.object({
    enabled: z.boolean().default(true),
    sound: z.boolean().default(false),
    desktop: z.boolean().default(false),
    email: z.boolean().default(false),
    types: z.object({
      attendanceReminders: z.boolean().default(true),
      reportGeneration: z.boolean().default(true),
      systemUpdates: z.boolean().default(false),
      dataIssues: z.boolean().default(true),
    }),
  }),
  privacy: z.object({
    shareUsageData: z.boolean().default(false),
    analyticsEnabled: z.boolean().default(true),
    crashReporting: z.boolean().default(true),
  }),
});

export type UserPreferences = z.infer<typeof userPreferencesSchema>;

// Default preferences
export const defaultPreferences: UserPreferences = {
  ui: {
    theme: 'system',
    sidebarCollapsed: false,
    density: 'comfortable',
    language: 'en',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
  },
  dashboard: {
    defaultView: 'overview',
    showQuickActions: true,
    chartsEnabled: true,
    refreshInterval: '5m',
    defaultDateRange: 'week',
  },
  attendance: {
    defaultStatus: 'present',
    showMemberPhotos: true,
    autoSave: true,
    confirmBeforeSubmit: true,
    soundEnabled: false,
  },
  reports: {
    defaultFormat: 'pdf',
    includeCharts: true,
    includeDetails: true,
    autoDownload: true,
    emailReports: false,
  },
  notifications: {
    enabled: true,
    sound: false,
    desktop: false,
    email: false,
    types: {
      attendanceReminders: true,
      reportGeneration: true,
      systemUpdates: false,
      dataIssues: true,
    },
  },
  privacy: {
    shareUsageData: false,
    analyticsEnabled: true,
    crashReporting: true,
  },
};

// Preference categories for UI organization
export const preferenceCategories = [
  {
    id: 'ui',
    title: 'User Interface',
    description: 'Customize the appearance and behavior of the interface',
    icon: 'Palette',
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    description: 'Configure dashboard layout and default settings',
    icon: 'LayoutDashboard',
  },
  {
    id: 'attendance',
    title: 'Attendance',
    description: 'Set defaults for attendance marking and tracking',
    icon: 'CheckSquare',
  },
  {
    id: 'reports',
    title: 'Reports',
    description: 'Configure report generation and export settings',
    icon: 'FileText',
  },
  {
    id: 'notifications',
    title: 'Notifications',
    description: 'Manage notification preferences and delivery methods',
    icon: 'Bell',
  },
  {
    id: 'privacy',
    title: 'Privacy',
    description: 'Control data sharing and privacy settings',
    icon: 'Shield',
  },
] as const;

// Utility functions
export const validatePreferences = (preferences: unknown): UserPreferences => {
  try {
    return userPreferencesSchema.parse(preferences);
  } catch (error) {
    console.warn('Invalid preferences, using defaults:', error);
    return defaultPreferences;
  }
};

export const mergePreferences = (
  current: Partial<UserPreferences>, 
  updates: Partial<UserPreferences>
): UserPreferences => {
  const merged = { ...defaultPreferences, ...current };
  
  // Deep merge nested objects
  (Object.keys(updates) as Array<keyof UserPreferences>).forEach(key => {
    const updateValue = updates[key];
    if (updateValue && typeof updateValue === 'object' && !Array.isArray(updateValue)) {
      merged[key] = { ...merged[key], ...updateValue } as any;
    } else if (updateValue !== undefined) {
      merged[key] = updateValue as any;
    }
  });

  return validatePreferences(merged);
};

export const formatDateByPreference = (date: Date | string, format: string): string => {
  const d = new Date(date);
  
  switch (format) {
    case 'DD/MM/YYYY':
      return d.toLocaleDateString('en-GB');
    case 'YYYY-MM-DD':
      return d.toISOString().split('T')[0];
    case 'MM/DD/YYYY':
    default:
      return d.toLocaleDateString('en-US');
  }
};

export const formatTimeByPreference = (date: Date | string, format: string): string => {
  const d = new Date(date);
  
  switch (format) {
    case '24h':
      return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    case '12h':
    default:
      return d.toLocaleTimeString('en-US', { hour12: true, hour: 'numeric', minute: '2-digit' });
  }
};

// Preferences storage keys
export const STORAGE_KEYS = {
  USER_PREFERENCES: 'church-attendance:user-preferences',
  LAST_SYNC: 'church-attendance:preferences-last-sync',
} as const;