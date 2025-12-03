import { useState, useCallback } from 'react';
import api from '../lib/api';
import { Category, CreateCategoryDTO, UpdateCategoryDTO, ApiResponse } from '../types';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async (activeOnly = false) => {
    setLoading(true);
    setError(null);
    try {
      const params = activeOnly ? { activeOnly: 'true' } : {};
      const response = await api.get<ApiResponse<Category[]>>('/categories', { params });
      setCategories(response.data.data || []);
      return response.data.data || [];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch categories';
      setError(message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const createCategory = useCallback(async (data: CreateCategoryDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<ApiResponse<Category>>('/categories', data);
      if (response.data.data) {
        setCategories((prev) => [...prev, response.data.data!]);
      }
      return response.data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create category';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateCategory = useCallback(async (id: string, data: UpdateCategoryDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<ApiResponse<Category>>(`/categories/${id}`, data);
      if (response.data.data) {
        setCategories((prev) =>
          prev.map((cat) => (cat._id === id ? response.data.data! : cat))
        );
      }
      return response.data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update category';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteCategory = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.delete<ApiResponse<Category>>(`/categories/${id}`);
      if (response.data.data) {
        setCategories((prev) =>
          prev.map((cat) => (cat._id === id ? { ...cat, isActive: false } : cat))
        );
      }
      return response.data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete category';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    categories,
    loading,
    error,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}

export default useCategories;

