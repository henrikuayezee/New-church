import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { 
  UserPreferences, 
  defaultPreferences, 
  validatePreferences, 
  mergePreferences,
  STORAGE_KEYS 
} from '@/lib/preferences/user-preferences';

interface UseUserPreferencesReturn {
  preferences: UserPreferences;
  loading: boolean;
  error: string | null;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  resetPreferences: () => Promise<void>;
  exportPreferences: () => void;
  importPreferences: (file: File) => Promise<void>;
}

export function useUserPreferences(): UseUserPreferencesReturn {
  const { data: session } = useSession();
  const [preferences, setPreferences] = useState<UserPreferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load preferences from localStorage and server
  const loadPreferences = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Load from localStorage first (immediate UI response)
      const localPrefs = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      if (localPrefs) {
        try {
          const parsed = JSON.parse(localPrefs);
          const validated = validatePreferences(parsed);
          setPreferences(validated);
        } catch (e) {
          console.warn('Invalid local preferences, using defaults');
        }
      }

      // Load from server if authenticated
      if (session?.user) {
        try {
          const response = await fetch('/api/user/preferences');
          if (response.ok) {
            const result = await response.json();
            if (result.success && result.data) {
              const serverPrefs = validatePreferences(result.data);
              setPreferences(serverPrefs);
              
              // Update localStorage
              localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(serverPrefs));
              localStorage.setItem(STORAGE_KEYS.LAST_SYNC, new Date().toISOString());
            }
          }
        } catch (e) {
          console.warn('Failed to load server preferences, using local/default');
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load preferences');
    } finally {
      setLoading(false);
    }
  }, [session]);

  // Save preferences to localStorage and server
  const savePreferences = useCallback(async (newPreferences: UserPreferences) => {
    try {
      // Save to localStorage immediately
      localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(newPreferences));
      
      // Save to server if authenticated
      if (session?.user) {
        const response = await fetch('/api/user/preferences', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(newPreferences),
        });

        if (!response.ok) {
          throw new Error('Failed to save preferences to server');
        }

        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, new Date().toISOString());
      }
    } catch (e) {
      console.error('Failed to save preferences:', e);
      // Don't throw - we still have local storage
    }
  }, [session]);

  const updatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    try {
      setError(null);
      const newPreferences = mergePreferences(preferences, updates);
      setPreferences(newPreferences);
      await savePreferences(newPreferences);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update preferences');
    }
  }, [preferences, savePreferences]);

  const resetPreferences = useCallback(async () => {
    try {
      setError(null);
      setPreferences(defaultPreferences);
      await savePreferences(defaultPreferences);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to reset preferences');
    }
  }, [savePreferences]);

  const exportPreferences = useCallback(() => {
    const dataStr = JSON.stringify(preferences, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `church-attendance-preferences-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
  }, [preferences]);

  const importPreferences = useCallback(async (file: File) => {
    try {
      setError(null);
      const text = await file.text();
      const importedPrefs = JSON.parse(text);
      const validatedPrefs = validatePreferences(importedPrefs);
      
      setPreferences(validatedPrefs);
      await savePreferences(validatedPrefs);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to import preferences');
    }
  }, [savePreferences]);

  // Load preferences on mount and session change
  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  // Apply theme preference to document
  useEffect(() => {
    const applyTheme = () => {
      const { theme } = preferences.ui;
      const isDark = theme === 'dark' || 
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      
      document.documentElement.classList.toggle('dark', isDark);
    };

    applyTheme();

    // Listen for system theme changes if using system theme
    if (preferences.ui.theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => applyTheme();
      
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [preferences.ui.theme]);

  return {
    preferences,
    loading,
    error,
    updatePreferences,
    resetPreferences,
    exportPreferences,
    importPreferences,
  };
}

// Context for sharing preferences across components

const PreferencesContext = createContext<UseUserPreferencesReturn | undefined>(undefined);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const preferencesData = useUserPreferences();
  
  return (
    <PreferencesContext.Provider value={preferencesData}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (context === undefined) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
}

// Utility hooks for specific preference categories
export function useUIPreferences() {
  const { preferences, updatePreferences } = usePreferences();
  
  const updateUI = useCallback((updates: Partial<UserPreferences['ui']>) => {
    return updatePreferences({ ui: updates });
  }, [updatePreferences]);

  return {
    ui: preferences.ui,
    updateUI,
  };
}

export function useDashboardPreferences() {
  const { preferences, updatePreferences } = usePreferences();
  
  const updateDashboard = useCallback((updates: Partial<UserPreferences['dashboard']>) => {
    return updatePreferences({ dashboard: updates });
  }, [updatePreferences]);

  return {
    dashboard: preferences.dashboard,
    updateDashboard,
  };
}

export function useAttendancePreferences() {
  const { preferences, updatePreferences } = usePreferences();
  
  const updateAttendance = useCallback((updates: Partial<UserPreferences['attendance']>) => {
    return updatePreferences({ attendance: updates });
  }, [updatePreferences]);

  return {
    attendance: preferences.attendance,
    updateAttendance,
  };
}