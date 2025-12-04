import { useState, useCallback, useRef } from 'react';
import api, { cachedGet, clearCache } from '../lib/api';
import showToast from '../lib/toast';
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
      showToast.error('Failed to load items');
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
      showToast.error('Failed to load item details');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const createItem = useCallback(async (data: CreateItemDTO) => {
    // Validation
    if (!data.name || data.name.trim() === '') {
      showToast.error('Item name is required');
      throw new Error('Item name is required');
    }

    if (!data.categoryId) {
      showToast.error('Category is required');
      throw new Error('Category is required');
    }

    if (data.unitPrice === undefined || data.unitPrice < 0) {
      showToast.error('Price must be 0 or greater');
      throw new Error('Invalid price');
    }

    if (data.taxRate !== undefined && (data.taxRate < 0 || data.taxRate > 100)) {
      showToast.error('Tax rate must be between 0 and 100');
      throw new Error('Invalid tax rate');
    }

    if (data.stockLevel !== undefined && data.stockLevel < 0) {
      showToast.error('Stock level cannot be negative');
      throw new Error('Invalid stock level');
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.post<ApiResponse<Item>>('/items', {
        ...data,
        name: data.name.trim(),
        sku: data.sku?.trim(),
      });
      if (response.data.data) {
        setItems((prev) => [...prev, response.data.data!]);
        clearCache('/items');
        showToast.success(`Item "${response.data.data.name}" created`);
      }
      return response.data.data;
    } catch (err: unknown) {
      let message = 'Failed to create item';
      if (err instanceof Error) message = err.message;
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const axiosError = err as { response?: { data?: { message?: string } } };
        if (axiosError.response?.data?.message) {
          message = axiosError.response.data.message;
        }
      }
      setError(message);
      showToast.error(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateItem = useCallback(async (id: string, data: UpdateItemDTO) => {
    // Validation
    if (data.name !== undefined && data.name.trim() === '') {
      showToast.error('Item name cannot be empty');
      throw new Error('Item name cannot be empty');
    }

    if (data.unitPrice !== undefined && data.unitPrice < 0) {
      showToast.error('Price must be 0 or greater');
      throw new Error('Invalid price');
    }

    if (data.taxRate !== undefined && (data.taxRate < 0 || data.taxRate > 100)) {
      showToast.error('Tax rate must be between 0 and 100');
      throw new Error('Invalid tax rate');
    }

    if (data.stockLevel !== undefined && data.stockLevel < 0) {
      showToast.error('Stock level cannot be negative');
      throw new Error('Invalid stock level');
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.put<ApiResponse<Item>>(`/items/${id}`, {
        ...data,
        name: data.name?.trim(),
        sku: data.sku?.trim(),
      });
      if (response.data.data) {
        setItems((prev) =>
          prev.map((item) => (item._id === id ? response.data.data! : item))
        );
        clearCache('/items');
        showToast.success(`Item "${response.data.data.name}" updated`);
      }
      return response.data.data;
    } catch (err: unknown) {
      let message = 'Failed to update item';
      if (err instanceof Error) message = err.message;
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const axiosError = err as { response?: { data?: { message?: string } } };
        if (axiosError.response?.data?.message) {
          message = axiosError.response.data.message;
        }
      }
      setError(message);
      showToast.error(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteItem = useCallback(async (id: string) => {
    const item = items.find(i => i._id === id);
    
    setLoading(true);
    setError(null);
    try {
      const response = await api.delete<ApiResponse<Item>>(`/items/${id}`);
      if (response.data.data) {
        setItems((prev) =>
          prev.map((item) => (item._id === id ? { ...item, isActive: false } : item))
        );
        clearCache('/items');
        showToast.success(`Item "${item?.name || 'Unknown'}" deleted`);
      }
      return response.data.data;
    } catch (err: unknown) {
      let message = 'Failed to delete item';
      if (err instanceof Error) message = err.message;
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const axiosError = err as { response?: { data?: { message?: string } } };
        if (axiosError.response?.data?.message) {
          message = axiosError.response.data.message;
        }
      }
      setError(message);
      showToast.error(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [items]);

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
