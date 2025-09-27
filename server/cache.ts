import NodeCache from 'node-cache';

// Cache configuration
const CACHE_TTL = {
  DASHBOARD_STATS: 300, // 5 minutes for dashboard stats
  ANALYTICS_DATA: 600,  // 10 minutes for analytics data
  USER_METRICS: 180,    // 3 minutes for user-specific metrics
} as const;

class CacheService {
  private cache: NodeCache;

  constructor() {
    this.cache = new NodeCache({
      stdTTL: CACHE_TTL.DASHBOARD_STATS, // Default TTL
      checkperiod: 60, // Check for expired keys every minute
      useClones: false, // Return references for better performance
    });

    // Log cache hits/misses in development
    if (process.env.NODE_ENV === 'development') {
      this.cache.on('hit', (key) => console.log(`[CACHE HIT] ${key}`));
      this.cache.on('miss', (key) => console.log(`[CACHE MISS] ${key}`));
      this.cache.on('expired', (key) => console.log(`[CACHE EXPIRED] ${key}`));
    }
  }

  // Dashboard stats caching
  getDashboardStats(userId: string) {
    return this.cache.get(`dashboard_stats:${userId}`);
  }

  setDashboardStats(userId: string, stats: any) {
    return this.cache.set(`dashboard_stats:${userId}`, stats, CACHE_TTL.DASHBOARD_STATS);
  }

  invalidateDashboardStats(userId: string) {
    return this.cache.del(`dashboard_stats:${userId}`);
  }

  // Analytics data caching
  getAnalyticsData(userId: string, timeRange: string) {
    return this.cache.get(`analytics:${userId}:${timeRange}`);
  }

  setAnalyticsData(userId: string, timeRange: string, data: any) {
    return this.cache.set(`analytics:${userId}:${timeRange}`, data, CACHE_TTL.ANALYTICS_DATA);
  }

  invalidateAnalyticsData(userId: string) {
    // Invalidate all analytics data for user (different time ranges)
    const keys = this.cache.keys().filter(key => key.startsWith(`analytics:${userId}:`));
    this.cache.del(keys);
  }

  // User metrics caching (application counts, income projections)
  getUserMetrics(userId: string, metric: string) {
    return this.cache.get(`metrics:${userId}:${metric}`);
  }

  setUserMetrics(userId: string, metric: string, data: any) {
    return this.cache.set(`metrics:${userId}:${metric}`, data, CACHE_TTL.USER_METRICS);
  }

  invalidateUserMetrics(userId: string, metric?: string) {
    if (metric) {
      return this.cache.del(`metrics:${userId}:${metric}`);
    } else {
      // Invalidate all metrics for user
      const keys = this.cache.keys().filter(key => key.startsWith(`metrics:${userId}:`));
      this.cache.del(keys);
    }
  }

  // Invalidate all data for a user (used on major changes)
  invalidateUser(userId: string) {
    const userKeys = this.cache.keys().filter(key => 
      key.includes(`:${userId}:`) || key.endsWith(`:${userId}`)
    );
    
    if (userKeys.length > 0) {
      this.cache.del(userKeys);
      console.log(`[CACHE] Invalidated ${userKeys.length} keys for user ${userId}`);
    }
  }

  // Cache warming - preload frequently accessed data
  async warmCache(userId: string, statsCalculator: () => Promise<any>) {
    try {
      const stats = await statsCalculator();
      this.setDashboardStats(userId, stats);
      console.log(`[CACHE] Warmed dashboard stats for user ${userId}`);
    } catch (error) {
      console.error(`[CACHE] Failed to warm cache for user ${userId}:`, error);
    }
  }

  // Get cache statistics
  getStats() {
    return {
      keys: this.cache.keys().length,
      hits: this.cache.getStats().hits,
      misses: this.cache.getStats().misses,
      values: this.cache.getStats().vsize,
    };
  }

  // Clear all cache (for debugging)
  clearAll() {
    this.cache.flushAll();
    console.log('[CACHE] All cache cleared');
  }
}

// Export singleton instance
export const cacheService = new CacheService();