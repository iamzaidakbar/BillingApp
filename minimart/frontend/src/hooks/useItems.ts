import { useState, useCallback } from 'react';
import api from '../lib/api';
import { Item, CreateItemDTO, UpdateItemDTO, ApiResponse } from '../types';

export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = useCallback(async (categoryId?: string, activeOnly = false) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (categoryId) params.categoryId = categoryId;
      if (activeOnly) params.activeOnly = 'true';

      const response = await api.get<ApiResponse<Item[]>>('/items', { params });
      setItems(response.data.data || []);
      return response.data.data || [];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch items';
      setError(message);
      return [];
    } finally {
      setLoading(false);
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

