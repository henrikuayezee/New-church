import { useState, useEffect, useCallback } from 'react';
import { cacheManager, withCache, performanceMonitor } from '@/lib/cache/cache-manager';

interface UseCachedDataOptions {
  cacheKey: string;
  cacheTtl?: number;
  refetchOnMount?: boolean;
  refetchOnWindowFocus?: boolean;
  retryCount?: number;
  retryDelay?: number;
}

interface UseCachedDataReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  invalidate: () => void;
}

export function useCachedData<T>(
  fetcher: () => Promise<T>,
  options: UseCachedDataOptions
): UseCachedDataReturn<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    cacheKey,
    cacheTtl,
    refetchOnMount = true,
    refetchOnWindowFocus = false,
    retryCount = 3,
    retryDelay = 1000,
  } = options;

  const fetchData = useCallback(async (attempt = 1): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      const result = await withCache(
        cacheKey,
        async () => {
          return performanceMonitor.measureAsync(
            `fetch:${cacheKey}`,
            fetcher
          );
        },
        cacheTtl
      );

      setData(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      
      if (attempt < retryCount) {
        // Retry with exponential backoff
        setTimeout(() => {
          fetchData(attempt + 1);
        }, retryDelay * Math.pow(2, attempt - 1));
      } else {
        setError(errorMessage);
        console.error(`Failed to fetch data for ${cacheKey}:`, err);
      }
    } finally {
      setLoading(false);
    }
  }, [cacheKey, fetcher, cacheTtl, retryCount, retryDelay]);

  const invalidate = useCallback(() => {
    cacheManager.delete(cacheKey);
    setData(null);
  }, [cacheKey]);

  const refetch = useCallback(async () => {
    invalidate();
    await fetchData();
  }, [invalidate, fetchData]);

  // Initial fetch
  useEffect(() => {
    if (refetchOnMount) {
      fetchData();
    }
  }, []);

  // Refetch on window focus
  useEffect(() => {
    if (!refetchOnWindowFocus) return;

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchData();
      }
    };

    document.addEventListener('visibilitychange', handleFocus);
    return () => document.removeEventListener('visibilitychange', handleFocus);
  }, [refetchOnWindowFocus, fetchData]);

  return {
    data,
    loading,
    error,
    refetch,
    invalidate,
  };
}

// Specialized hooks for common data fetching patterns
export function useMembers() {
  return useCachedData(
    async () => {
      const response = await fetch('/api/members');
      if (!response.ok) throw new Error('Failed to fetch members');
      const result = await response.json();
      return result.data;
    },
    {
      cacheKey: 'members:all',
      cacheTtl: 2 * 60 * 1000, // 2 minutes
      refetchOnWindowFocus: true,
    }
  );
}

export function useAttendanceStats(startDate: string, endDate: string, group?: string) {
  return useCachedData(
    async () => {
      const params = new URLSearchParams({
        startDate,
        endDate,
        ...(group && { group }),
      });
      
      const response = await fetch(`/api/attendance/stats?${params}`);
      if (!response.ok) throw new Error('Failed to fetch attendance stats');
      const result = await response.json();
      return result.data;
    },
    {
      cacheKey: `attendance:stats:${startDate}:${endDate}${group ? `:${group}` : ''}`,
      cacheTtl: 5 * 60 * 1000, // 5 minutes
    }
  );
}

export function useAttendanceHistory(date?: string) {
  return useCachedData(
    async () => {
      const params = date ? `?date=${date}` : '';
      const response = await fetch(`/api/attendance/records${params}`);
      if (!response.ok) throw new Error('Failed to fetch attendance history');
      const result = await response.json();
      return result.data;
    },
    {
      cacheKey: date ? `attendance:records:${date}` : 'attendance:records:all',
      cacheTtl: 3 * 60 * 1000, // 3 minutes
    }
  );
}

export function useDashboardData() {
  return useCachedData(
    async () => {
      const today = new Date().toISOString().split('T')[0];
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const [
        membersResponse,
        weeklyStatsResponse,
        recentSessionsResponse,
        trendsResponse,
        engagementResponse,
        todaySessionsResponse
      ] = await Promise.all([
        fetch('/api/members'),
        fetch(`/api/attendance/stats?startDate=${weekAgo}&endDate=${today}`),
        fetch(`/api/attendance/sessions?limit=5`),
        fetch(`/api/analytics/trends?period=week`),
        fetch(`/api/analytics/engagement?limit=10`),
        fetch(`/api/attendance/sessions?date=${today}`)
      ]);

      const responses = await Promise.all([
        membersResponse.json(),
        weeklyStatsResponse.json(),
        recentSessionsResponse.json(),
        trendsResponse.json(),
        engagementResponse.json(),
        todaySessionsResponse.json(),
      ]);

      return {
        members: responses[0].data || [],
        weeklyStats: responses[1].data || {},
        recentSessions: responses[2].data || [],
        trends: responses[3].data || [],
        topEngaged: responses[4].data || [],
        todaySessions: responses[5].data || [],
      };
    },
    {
      cacheKey: 'dashboard:data',
      cacheTtl: 2 * 60 * 1000, // 2 minutes
      refetchOnWindowFocus: true,
    }
  );
}

// Performance tracking hook
export function usePerformanceReport(timeRangeMs?: number) {
  const [report, setReport] = useState(performanceMonitor.getReport(timeRangeMs));

  useEffect(() => {
    const interval = setInterval(() => {
      setReport(performanceMonitor.getReport(timeRangeMs));
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, [timeRangeMs]);

  return report;
}