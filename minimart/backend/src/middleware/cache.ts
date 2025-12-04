import { Request, Response, NextFunction } from 'express';
import NodeCache from 'node-cache';

// ============================================
// Cache Configuration
// ============================================

// Default TTL values in seconds
const DEFAULT_TTL = 60;
const REPORT_TTL = 300; // 5 minutes for reports

// Initialize in-memory cache
const memoryCache = new NodeCache({
  stdTTL: DEFAULT_TTL,
  checkperiod: 60,
  useClones: true,
});

// Optional Redis client (initialized if REDIS_URL is present)
let redisClient: {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string, options?: { EX: number }) => Promise<void>;
  del: (key: string) => Promise<void>;
} | null = null;

// Redis initialization (optional - uncomment to enable)
// async function initRedis(): Promise<void> {
//   if (process.env.REDIS_URL) {
//     try {
//       const { createClient } = await import('redis');
//       const client = createClient({ url: process.env.REDIS_URL });
//       await client.connect();
//       redisClient = {
//         get: (key: string) => client.get(key),
//         set: (key: string, value: string, options?: { EX: number }) => 
//           client.set(key, value, options) as unknown as Promise<void>,
//         del: (key: string) => client.del(key) as unknown as Promise<void>,
//       };
//       console.log('✅ Redis cache connected');
//     } catch (error) {
//       console.warn('⚠️ Redis connection failed, using memory cache:', error);
//     }
//   }
// }
// initRedis();

// ============================================
// Cache Helper Functions
// ============================================

/**
 * Generate cache key from request
 */
function getCacheKey(req: Request, prefix?: string): string {
  const base = prefix || req.originalUrl;
  const query = JSON.stringify(req.query);
  return `cache:${base}:${query}`;
}

/**
 * Get cached value
 */
async function getCached<T>(key: string): Promise<T | null> {
  // Try Redis first if available
  if (redisClient) {
    try {
      const value = await redisClient.get(key);
      if (value) {
        return JSON.parse(value) as T;
      }
    } catch (error) {
      console.warn('Redis get error:', error);
    }
  }

  // Fallback to memory cache
  const value = memoryCache.get<T>(key);
  return value ?? null;
}

/**
 * Set cached value
 */
async function setCached<T>(key: string, value: T, ttl: number): Promise<void> {
  // Set in Redis if available
  if (redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), { EX: ttl });
    } catch (error) {
      console.warn('Redis set error:', error);
    }
  }

  // Always set in memory cache as fallback
  memoryCache.set(key, value, ttl);
}

/**
 * Clear cached value
 */
export async function clearCached(pattern: string): Promise<void> {
  // Clear from Redis if available
  if (redisClient) {
    try {
      await redisClient.del(pattern);
    } catch (error) {
      console.warn('Redis del error:', error);
    }
  }

  // Clear from memory cache - delete keys matching pattern
  const keys = memoryCache.keys().filter(key => key.includes(pattern));
  keys.forEach(key => memoryCache.del(key));
}

// ============================================
// Cache Middleware
// ============================================

interface CacheOptions {
  ttl?: number;
  prefix?: string;
}

/**
 * Cache middleware factory
 * Caches GET request responses for the specified TTL
 */
export function cacheMiddleware(options: CacheOptions = {}) {
  const { ttl = DEFAULT_TTL, prefix } = options;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      next();
      return;
    }

    const cacheKey = getCacheKey(req, prefix);

    try {
      // Check for cached response
      const cached = await getCached<{ body: unknown; statusCode: number }>(cacheKey);
      
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        res.status(cached.statusCode).json(cached.body);
        return;
      }

      // No cache hit - intercept response to cache it
      const originalJson = res.json.bind(res);
      
      res.json = function(body: unknown) {
        // Cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          setCached(cacheKey, { body, statusCode: res.statusCode }, ttl).catch(err => {
            console.warn('Cache set error:', err);
          });
        }
        
        res.setHeader('X-Cache', 'MISS');
        return originalJson(body);
      };

      next();
    } catch (error) {
      // On error, just continue without caching
      next();
    }
  };
}

/**
 * Cache middleware for reports (longer TTL)
 */
export const reportCacheMiddleware = cacheMiddleware({ ttl: REPORT_TTL, prefix: 'report' });

/**
 * Cache middleware for static-like data (categories, items)
 */
export const staticDataCacheMiddleware = cacheMiddleware({ ttl: 30 });

/**
 * Clear cache for items (call after create/update/delete)
 */
export function invalidateItemsCache(): void {
  clearCached('items');
}

/**
 * Clear cache for categories (call after create/update/delete)
 */
export function invalidateCategoriesCache(): void {
  clearCached('categories');
}

/**
 * Clear cache for reports
 */
export function invalidateReportsCache(): void {
  clearCached('report');
}

export default cacheMiddleware;

