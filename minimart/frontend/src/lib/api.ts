import axios, { AxiosRequestConfig } from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling and token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized (token expired or invalid)
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('token');
      // Only redirect if not already on login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    const message = error.response?.data?.message || error.message || 'An error occurred';
    console.error('API Error:', message);
    return Promise.reject(error);
  }
);

// ============================================
// Simple Client-Side Cache Implementation
// ============================================

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  etag?: string;
}

interface CacheConfig {
  ttl: number; // Time to live in milliseconds
}

const cache = new Map<string, CacheEntry<unknown>>();

// Default cache TTL: 30 seconds for items, 60 seconds for categories
const DEFAULT_CACHE_TTL: Record<string, number> = {
  '/items': 30 * 1000,
  '/categories': 60 * 1000,
};

/**
 * Get cached data if valid
 */
function getCached<T>(key: string, ttl: number): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;

  const isExpired = Date.now() - entry.timestamp > ttl;
  if (isExpired) {
    cache.delete(key);
    return null;
  }

  return entry.data;
}

/**
 * Set cache entry
 */
function setCache<T>(key: string, data: T, etag?: string): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    etag,
  });
}

/**
 * Clear cache for a specific key or pattern
 */
export function clearCache(keyPattern?: string): void {
  if (!keyPattern) {
    cache.clear();
    return;
  }

  for (const key of cache.keys()) {
    if (key.includes(keyPattern)) {
      cache.delete(key);
    }
  }
}

/**
 * GET request with caching support (stale-while-revalidate pattern)
 */
export async function cachedGet<T>(
  url: string,
  config?: AxiosRequestConfig & { cacheConfig?: CacheConfig }
): Promise<T> {
  const cacheKey = url + (config?.params ? JSON.stringify(config.params) : '');
  const ttl = config?.cacheConfig?.ttl ?? DEFAULT_CACHE_TTL[url] ?? 30000;

  // Check cache first
  const cached = getCached<T>(cacheKey, ttl);
  if (cached) {
    // Return cached data immediately (stale-while-revalidate could refresh in background)
    return cached;
  }

  // Fetch fresh data
  const response = await api.get<T>(url, config);
  const etag = response.headers['etag'] as string | undefined;
  
  setCache(cacheKey, response.data, etag);
  return response.data;
}

export default api;
