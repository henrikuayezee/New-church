/**
 * Simple in-memory cache with TTL support
 * For production, consider using Redis or other external cache
 */

interface CacheItem<T> {
  value: T;
  expiresAt: number;
}

class Cache {
  private cache = new Map<string, CacheItem<any>>();
  private defaultTTL = 5 * 60 * 1000; // 5 minutes default

  /**
   * Get value from cache
   */
  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    // Check if expired
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.value as T;
  }

  /**
   * Set value in cache with TTL
   */
  set<T>(key: string, value: T, ttlMs?: number): void {
    const ttl = ttlMs || this.defaultTTL;
    const expiresAt = Date.now() + ttl;

    this.cache.set(key, {
      value,
      expiresAt,
    });
  }

  /**
   * Delete specific key from cache
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    size: number;
    keys: string[];
    expired: number;
  } {
    const now = Date.now();
    let expired = 0;
    
    // Count expired items
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        expired++;
      }
    }

    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      expired,
    };
  }

  /**
   * Clean up expired items
   */
  cleanup(): void {
    const now = Date.now();
    
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
      }
    }
  }
}

// Global cache instance
const cache = new Cache();

// Cache key generators
export const CacheKeys = {
  USER_BY_USERNAME: (username: string) => `user:username:${username}`,
  USER_BY_ID: (id: string) => `user:id:${id}`,
  ALL_USERS: () => 'users:all',
  ALL_MEMBERS: () => 'members:all',
  MEMBER_BY_ID: (id: string) => `member:id:${id}`,
  ATTENDANCE_BY_DATE: (date: string) => `attendance:date:${date}`,
  ATTENDANCE_RANGE: (startDate: string, endDate: string) => 
    `attendance:range:${startDate}:${endDate}`,
  MEMBER_GROUPS: () => 'members:groups',
  CONNECTION_TEST: () => 'connection:test',
} as const;

// Cache TTL configurations (in milliseconds)
export const CacheTTL = {
  USERS: 10 * 60 * 1000,        // 10 minutes - users change infrequently
  MEMBERS: 5 * 60 * 1000,       // 5 minutes - members change occasionally  
  ATTENDANCE: 2 * 60 * 1000,    // 2 minutes - attendance changes frequently
  GROUPS: 30 * 60 * 1000,       // 30 minutes - groups change rarely
  CONNECTION_TEST: 1 * 60 * 1000, // 1 minute - connection test
  SESSION_DATA: 15 * 60 * 1000,  // 15 minutes - session-related data
} as const;

/**
 * Cached wrapper for functions
 */
export async function withCache<T>(
  cacheKey: string,
  fetchFunction: () => Promise<T>,
  ttl?: number
): Promise<T> {
  // Try to get from cache first
  const cached = cache.get<T>(cacheKey);
  if (cached !== null) {
    return cached;
  }

  // Fetch data and cache it
  const data = await fetchFunction();
  cache.set(cacheKey, data, ttl);
  
  return data;
}

/**
 * Invalidate cache entries by pattern
 */
export function invalidateCache(pattern: string): void {
  const keys = cache.getStats().keys;
  
  for (const key of keys) {
    if (key.includes(pattern)) {
      cache.delete(key);
    }
  }
}

/**
 * Invalidate cache for specific user
 */
export function invalidateUserCache(username?: string, userId?: string): void {
  if (username) {
    cache.delete(CacheKeys.USER_BY_USERNAME(username));
  }
  if (userId) {
    cache.delete(CacheKeys.USER_BY_ID(userId));
  }
  cache.delete(CacheKeys.ALL_USERS());
}

/**
 * Invalidate cache for members
 */
export function invalidateMemberCache(memberId?: string): void {
  if (memberId) {
    cache.delete(CacheKeys.MEMBER_BY_ID(memberId));
  }
  cache.delete(CacheKeys.ALL_MEMBERS());
  cache.delete(CacheKeys.MEMBER_GROUPS());
}

/**
 * Invalidate cache for attendance
 */
export function invalidateAttendanceCache(date?: string): void {
  if (date) {
    cache.delete(CacheKeys.ATTENDANCE_BY_DATE(date));
  }
  // Invalidate all attendance range queries
  invalidateCache('attendance:range');
}

// Export the main cache instance
export { cache };

// Periodic cleanup (every 5 minutes)
if (typeof window === 'undefined') {
  setInterval(() => {
    cache.cleanup();
  }, 5 * 60 * 1000);
}