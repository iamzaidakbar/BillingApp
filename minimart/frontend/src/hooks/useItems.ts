import { useState, useCallback, useRef } from 'react';
import api, { cachedGet, clearCache } from '../lib/api';
import { Item, CreateItemDTO, UpdateItemDTO, ApiResponse } from '../types';

// Cache TTL for items list (30 seconds)
const ITEMS_CACHE_TTL = 30 * 1000;

export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Track inflight requests to prevent duplicate fetches
  const inflightRef = useRef<AbortController | null>(null);

  const fetchItems = useCallback(async (categoryId?: string, activeOnly = false) => {
    // Cancel any inflight request
    if (inflightRef.current) {
      inflightRef.current.abort();
    }
    inflightRef.current = new AbortController();

    setLoading(true);
    setError(null);
    
    try {
      const params: Record<string, string> = {};
      if (categoryId) params.categoryId = categoryId;
      if (activeOnly) params.activeOnly = 'true';

      // Use cached GET for items list
      const response = await cachedGet<ApiResponse<Item[]>>('/items', {
        params,
        signal: inflightRef.current.signal,
        cacheConfig: { ttl: ITEMS_CACHE_TTL },
      });
      
      setItems(response.data || []);
      return response.data || [];
    } catch (err) {
      // Don't set error if request was aborted
      if (err instanceof Error && err.name === 'CanceledError') {
        return [];
      }
      const message = err instanceof Error ? err.message : 'Failed to fetch items';
      setError(message);
      return [];
    } finally {
      setLoading(false);
      inflightRef.current = null;
    }
  }, []);

  const fetchItem = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ApiResponse<Item>>(`/items/${id}`);
      return response.data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch item';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const createItem = useCallback(async (data: CreateItemDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<ApiResponse<Item>>('/items', data);
      if (response.data.data) {
        setItems((prev) => [...prev, response.data.data!]);
        // Clear items cache to force refresh
        clearCache('/items');
      }
      return response.data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create item';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateItem = useCallback(async (id: string, data: UpdateItemDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<ApiResponse<Item>>(`/items/${id}`, data);
      if (response.data.data) {
        setItems((prev) =>
          prev.map((item) => (item._id === id ? response.data.data! : item))
        );
        // Clear items cache to force refresh
        clearCache('/items');
      }
      return response.data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update item';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteItem = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.delete<ApiResponse<Item>>(`/items/${id}`);
      if (response.data.data) {
        setItems((prev) =>
          prev.map((item) => (item._id === id ? { ...item, isActive: false } : item))
        );
        // Clear items cache to force refresh
        clearCache('/items');
      }
      return response.data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete item';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    items,
    loading,
    error,
    fetchItems,
    fetchItem,
    createItem,
    updateItem,
    deleteItem,
  };
}

export default useItems;
