/**
 * Rate limiting utility for Google Sheets API calls
 * Google Sheets API has limits: 100 requests per 100 seconds per user
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private limits = new Map<string, RateLimitEntry>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests = 100, windowMs = 100 * 1000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  /**
   * Check if request is allowed
   */
  isAllowed(key: string = 'default'): boolean {
    const now = Date.now();
    const entry = this.limits.get(key);

    // No previous requests or window expired
    if (!entry || now >= entry.resetTime) {
      this.limits.set(key, {
        count: 1,
        resetTime: now + this.windowMs,
      });
      return true;
    }

    // Within limit
    if (entry.count < this.maxRequests) {
      entry.count++;
      return true;
    }

    // Rate limited
    return false;
  }

  /**
   * Get remaining requests
   */
  getRemaining(key: string = 'default'): number {
    const entry = this.limits.get(key);
    if (!entry || Date.now() >= entry.resetTime) {
      return this.maxRequests;
    }
    return Math.max(0, this.maxRequests - entry.count);
  }

  /**
   * Get reset time
   */
  getResetTime(key: string = 'default'): number {
    const entry = this.limits.get(key);
    if (!entry || Date.now() >= entry.resetTime) {
      return Date.now() + this.windowMs;
    }
    return entry.resetTime;
  }

  /**
   * Reset limits for a key
   */
  reset(key: string = 'default'): void {
    this.limits.delete(key);
  }

  /**
   * Clean up expired entries
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.limits.entries()) {
      if (now >= entry.resetTime) {
        this.limits.delete(key);
      }
    }
  }
}

// Global rate limiter instances
const sheetsReadLimiter = new RateLimiter(80, 100 * 1000);  // Conservative for reads
const sheetsWriteLimiter = new RateLimiter(50, 100 * 1000); // More conservative for writes

/**
 * Rate limited wrapper for Google Sheets operations
 */
export async function withRateLimit<T>(
  operation: () => Promise<T>,
  operationType: 'read' | 'write' = 'read',
  key?: string
): Promise<T> {
  const limiter = operationType === 'write' ? sheetsWriteLimiter : sheetsReadLimiter;
  const rateLimitKey = key || 'sheets-api';

  // Check rate limit
  if (!limiter.isAllowed(rateLimitKey)) {
    const resetTime = limiter.getResetTime(rateLimitKey);
    const waitTime = resetTime - Date.now();
    
    throw new Error(
      `Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds.`
    );
  }

  try {
    return await operation();
  } catch (error: any) {
    // Handle rate limit errors from Google API
    if (error.code === 429 || error.message?.includes('rate limit')) {
      // Mark as rate limited and throw appropriate error
      throw new Error('Google Sheets API rate limit exceeded. Please try again later.');
    }
    throw error;
  }
}

/**
 * Exponential backoff retry utility
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;

      // Don't retry on certain types of errors
      if (
        error.code === 401 || // Unauthorized
        error.code === 403 || // Forbidden
        error.code === 404 || // Not found
        error.message?.includes('not found') ||
        error.message?.includes('permission denied')
      ) {
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        break;
      }

      // Calculate delay with exponential backoff and jitter
      const delay = baseDelayMs * Math.pow(2, attempt) + Math.random() * 1000;
      
      console.log(`Attempt ${attempt + 1} failed, retrying in ${delay}ms:`, error.message);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError || new Error('Max retries exceeded');
}

/**
 * Combined rate limiting and retry wrapper
 */
export async function withRateLimitAndRetry<T>(
  operation: () => Promise<T>,
  options: {
    operationType?: 'read' | 'write';
    key?: string;
    maxRetries?: number;
    baseDelayMs?: number;
  } = {}
): Promise<T> {
  const {
    operationType = 'read',
    key,
    maxRetries = 3,
    baseDelayMs = 1000,
  } = options;

  return withRetry(
    () => withRateLimit(operation, operationType, key),
    maxRetries,
    baseDelayMs
  );
}

/**
 * Batch operations with rate limiting
 */
export async function batchWithRateLimit<T, R>(
  items: T[],
  batchSize: number,
  operation: (batch: T[]) => Promise<R[]>,
  options: {
    operationType?: 'read' | 'write';
    delayBetweenBatches?: number;
  } = {}
): Promise<R[]> {
  const { operationType = 'read', delayBetweenBatches = 1000 } = options;
  const results: R[] = [];

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    
    const batchResults = await withRateLimit(
      () => operation(batch),
      operationType,
      `batch-${Math.floor(i / batchSize)}`
    );
    
    results.push(...batchResults);

    // Add delay between batches to avoid rate limiting
    if (i + batchSize < items.length) {
      await new Promise(resolve => setTimeout(resolve, delayBetweenBatches));
    }
  }

  return results;
}

// Periodic cleanup
if (typeof window === 'undefined') {
  setInterval(() => {
    sheetsReadLimiter.cleanup();
    sheetsWriteLimiter.cleanup();
  }, 60 * 1000); // Clean up every minute
}

export { sheetsReadLimiter, sheetsWriteLimiter };