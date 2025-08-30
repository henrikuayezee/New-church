interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

interface PerformanceReport {
  metrics: PerformanceMetric[];
  summary: {
    totalOperations: number;
    averageResponseTime: number;
    slowestOperation: PerformanceMetric | null;
    fastestOperation: PerformanceMetric | null;
    p95ResponseTime: number;
    p99ResponseTime: number;
  };
  generatedAt: string;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private readonly MAX_METRICS = 1000;
  private timers = new Map<string, number>();

  startTimer(name: string, metadata?: Record<string, any>): string {
    const id = `${name}-${Date.now()}-${Math.random()}`;
    this.timers.set(id, performance.now());
    return id;
  }

  endTimer(id: string, metadata?: Record<string, any>): number {
    const startTime = this.timers.get(id);
    if (!startTime) {
      console.warn(`Timer ${id} not found`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.timers.delete(id);

    const name = id.split('-')[0];
    this.recordMetric(name, duration, metadata);
    
    return duration;
  }

  recordMetric(name: string, duration: number, metadata?: Record<string, any>): void {
    const metric: PerformanceMetric = {
      name,
      duration,
      timestamp: Date.now(),
      metadata,
    };

    this.metrics.push(metric);

    // Keep only the most recent metrics
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS);
    }

    // Log slow operations
    if (duration > 1000) {
      console.warn(`Slow operation detected: ${name} took ${duration.toFixed(2)}ms`, metadata);
    }
  }

  async measureAsync<T>(
    name: string, 
    operation: () => Promise<T>, 
    metadata?: Record<string, any>
  ): Promise<T> {
    const timerId = this.startTimer(name, metadata);
    try {
      const result = await operation();
      this.endTimer(timerId, { ...metadata, success: true });
      return result;
    } catch (error) {
      this.endTimer(timerId, { ...metadata, success: false, error: error.message });
      throw error;
    }
  }

  measure<T>(
    name: string, 
    operation: () => T, 
    metadata?: Record<string, any>
  ): T {
    const timerId = this.startTimer(name, metadata);
    try {
      const result = operation();
      this.endTimer(timerId, { ...metadata, success: true });
      return result;
    } catch (error) {
      this.endTimer(timerId, { ...metadata, success: false, error: error.message });
      throw error;
    }
  }

  getReport(timeRangeMs?: number): PerformanceReport {
    const cutoff = timeRangeMs ? Date.now() - timeRangeMs : 0;
    const relevantMetrics = this.metrics.filter(m => m.timestamp > cutoff);
    
    if (relevantMetrics.length === 0) {
      return {
        metrics: [],
        summary: {
          totalOperations: 0,
          averageResponseTime: 0,
          slowestOperation: null,
          fastestOperation: null,
          p95ResponseTime: 0,
          p99ResponseTime: 0,
        },
        generatedAt: new Date().toISOString(),
      };
    }

    const durations = relevantMetrics.map(m => m.duration).sort((a, b) => a - b);
    const totalDuration = durations.reduce((sum, d) => sum + d, 0);
    
    const p95Index = Math.floor(durations.length * 0.95);
    const p99Index = Math.floor(durations.length * 0.99);

    return {
      metrics: relevantMetrics,
      summary: {
        totalOperations: relevantMetrics.length,
        averageResponseTime: totalDuration / relevantMetrics.length,
        slowestOperation: relevantMetrics.reduce((slowest, current) => 
          current.duration > (slowest?.duration || 0) ? current : slowest
        ),
        fastestOperation: relevantMetrics.reduce((fastest, current) => 
          current.duration < (fastest?.duration || Infinity) ? current : fastest
        ),
        p95ResponseTime: durations[p95Index] || 0,
        p99ResponseTime: durations[p99Index] || 0,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  getMetricsByName(name: string, timeRangeMs?: number): PerformanceMetric[] {
    const cutoff = timeRangeMs ? Date.now() - timeRangeMs : 0;
    return this.metrics.filter(m => 
      m.name === name && m.timestamp > cutoff
    );
  }

  clearMetrics(): void {
    this.metrics = [];
  }

  // Get top slowest operations
  getSlowestOperations(limit: number = 10, timeRangeMs?: number): PerformanceMetric[] {
    const cutoff = timeRangeMs ? Date.now() - timeRangeMs : 0;
    return this.metrics
      .filter(m => m.timestamp > cutoff)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, limit);
  }

  // Get operations by type
  getOperationStats(timeRangeMs?: number): Record<string, {
    count: number;
    totalDuration: number;
    averageDuration: number;
    maxDuration: number;
    minDuration: number;
  }> {
    const cutoff = timeRangeMs ? Date.now() - timeRangeMs : 0;
    const relevantMetrics = this.metrics.filter(m => m.timestamp > cutoff);
    
    const stats: Record<string, any> = {};
    
    relevantMetrics.forEach(metric => {
      if (!stats[metric.name]) {
        stats[metric.name] = {
          count: 0,
          totalDuration: 0,
          maxDuration: 0,
          minDuration: Infinity,
        };
      }
      
      const stat = stats[metric.name];
      stat.count++;
      stat.totalDuration += metric.duration;
      stat.maxDuration = Math.max(stat.maxDuration, metric.duration);
      stat.minDuration = Math.min(stat.minDuration, metric.duration);
    });
    
    // Calculate averages
    Object.keys(stats).forEach(key => {
      stats[key].averageDuration = stats[key].totalDuration / stats[key].count;
      if (stats[key].minDuration === Infinity) {
        stats[key].minDuration = 0;
      }
    });
    
    return stats;
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Utility decorator for measuring function performance
export function measure(name?: string) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    const metricName = name || `${target.constructor.name}.${propertyName}`;
    
    descriptor.value = function (...args: any[]) {
      if (method.constructor.name === 'AsyncFunction') {
        return performanceMonitor.measureAsync(metricName, () => method.apply(this, args));
      } else {
        return performanceMonitor.measure(metricName, () => method.apply(this, args));
      }
    };
    
    return descriptor;
  };
}

// React hook for measuring component render performance
export function usePerformanceTracker(componentName: string) {
  const renderStart = performance.now();
  
  // Track render completion
  setTimeout(() => {
    const renderTime = performance.now() - renderStart;
    performanceMonitor.recordMetric(`render:${componentName}`, renderTime);
  }, 0);
}

// API route performance middleware
export function withPerformanceTracking(handler: Function, operationName: string) {
  return async (...args: any[]) => {
    return performanceMonitor.measureAsync(
      `api:${operationName}`,
      () => handler(...args)
    );
  };
}

// Database operation tracking
export function trackDbOperation<T>(
  operation: string,
  fn: () => Promise<T>
): Promise<T> {
  return performanceMonitor.measureAsync(`db:${operation}`, fn);
}

// Memory usage tracking
export function getMemoryUsage() {
  if (typeof window !== 'undefined' && 'memory' in performance) {
    return {
      used: (performance as any).memory.usedJSHeapSize,
      total: (performance as any).memory.totalJSHeapSize,
      limit: (performance as any).memory.jsHeapSizeLimit,
    };
  }
  return null;
}

// Performance recommendations
export function getPerformanceRecommendations(report: PerformanceReport): string[] {
  const recommendations: string[] = [];
  const { summary } = report;

  if (summary.averageResponseTime > 500) {
    recommendations.push('Consider implementing caching for frequently accessed data');
  }

  if (summary.p95ResponseTime > 1000) {
    recommendations.push('Optimize slow database queries and API calls');
  }

  const dbOperations = report.metrics.filter(m => m.name.startsWith('db:'));
  if (dbOperations.length > 0) {
    const avgDbTime = dbOperations.reduce((sum, m) => sum + m.duration, 0) / dbOperations.length;
    if (avgDbTime > 200) {
      recommendations.push('Database operations are slow - consider indexing or query optimization');
    }
  }

  const renderOperations = report.metrics.filter(m => m.name.startsWith('render:'));
  if (renderOperations.length > 0) {
    const avgRenderTime = renderOperations.reduce((sum, m) => sum + m.duration, 0) / renderOperations.length;
    if (avgRenderTime > 16) {
      recommendations.push('Component renders are slow - consider memoization or virtualization');
    }
  }

  const apiOperations = report.metrics.filter(m => m.name.startsWith('api:'));
  if (apiOperations.length > 0) {
    const avgApiTime = apiOperations.reduce((sum, m) => sum + m.duration, 0) / apiOperations.length;
    if (avgApiTime > 300) {
      recommendations.push('API responses are slow - optimize server-side processing');
    }
  }

  return recommendations;
}