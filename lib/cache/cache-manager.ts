import { Member, AttendanceRecord, AttendanceSession, AttendanceStats } from '@/types';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiry: number;
}

class CacheManager {
  private cache = new Map<string, CacheEntry<any>>();
  private readonly DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

  set<T>(key: string, data: T, ttl?: number): void {
    const expiry = Date.now() + (ttl || this.DEFAULT_TTL);
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expiry,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }
    
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data as T;
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return false;
    }
    
    return true;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  invalidatePattern(pattern: string): void {
    const regex = new RegExp(pattern);
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiry) {
        this.cache.delete(key);
      }
    }
  }

  getStats() {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());
    const expired = entries.filter(([, entry]) => now > entry.expiry).length;
    
    return {
      total: this.cache.size,
      active: this.cache.size - expired,
      expired,
      oldestEntry: entries.length > 0 
        ? Math.min(...entries.map(([, entry]) => entry.timestamp))
        : null,
    };
  }
}

// Global cache instance
export const cacheManager = new CacheManager();

// Cache key generators
export const CacheKeys = {
  MEMBERS_ALL: 'members:all',
  MEMBERS_ACTIVE: 'members:active',
  MEMBERS_BY_GROUP: (group: string) => `members:group:${group}`,
  ATTENDANCE_STATS: (startDate: string, endDate: string, group?: string) => 
    `attendance:stats:${startDate}:${endDate}${group ? `:${group}` : ''}`,
  ATTENDANCE_RECORDS: (date: string) => `attendance:records:${date}`,
  ATTENDANCE_RECORDS_RANGE: (startDate: string, endDate: string) => 
    `attendance:records:range:${startDate}:${endDate}`,
  ATTENDANCE_SESSIONS: (date: string) => `attendance:sessions:${date}`,
  ATTENDANCE_SESSIONS_RANGE: (startDate: string, endDate: string) => 
    `attendance:sessions:range:${startDate}:${endDate}`,
  DASHBOARD_DATA: 'dashboard:data',
  ANALYTICS_TRENDS: (period: string) => `analytics:trends:${period}`,
  MEMBER_ENGAGEMENT: (startDate: string, endDate: string) => 
    `member:engagement:${startDate}:${endDate}`,
};

// Helper functions for common caching patterns
export const withCache = async <T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl?: number
): Promise<T> => {
  // Check cache first
  const cached = cacheManager.get<T>(key);
  if (cached !== null) {
    return cached;
  }

  // Fetch and cache
  const data = await fetcher();
  cacheManager.set(key, data, ttl);
  return data;
};

export const invalidateRelatedCaches = (operation: 'member' | 'attendance' | 'session', date?: string) => {
  switch (operation) {
    case 'member':
      cacheManager.invalidatePattern('^members:');
      cacheManager.invalidatePattern('^dashboard:');
      cacheManager.invalidatePattern('^analytics:');
      cacheManager.invalidatePattern('^member:');
      break;
      
    case 'attendance':
      if (date) {
        cacheManager.delete(CacheKeys.ATTENDANCE_RECORDS(date));
        cacheManager.invalidatePattern(`^attendance:records:range:.*${date}`);
        cacheManager.invalidatePattern(`^attendance:stats:.*${date}`);
      }
      cacheManager.invalidatePattern('^dashboard:');
      cacheManager.invalidatePattern('^analytics:');
      cacheManager.invalidatePattern('^member:engagement:');
      break;
      
    case 'session':
      if (date) {
        cacheManager.delete(CacheKeys.ATTENDANCE_SESSIONS(date));
        cacheManager.invalidatePattern(`^attendance:sessions:range:.*${date}`);
      }
      cacheManager.invalidatePattern('^dashboard:');
      cacheManager.invalidatePattern('^analytics:');
      break;
  }
};

// Cleanup interval - run every 10 minutes
if (typeof window !== 'undefined') {
  setInterval(() => {
    cacheManager.cleanup();
  }, 10 * 60 * 1000);
}