import { useState, useCallback } from 'react';
import api, { clearCache } from '../lib/api';
import showToast from '../lib/toast';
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
      showToast.error('Failed to load categories');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const createCategory = useCallback(async (data: CreateCategoryDTO) => {
    // Validation
    if (!data.name || data.name.trim() === '') {
      showToast.error('Category name is required');
      throw new Error('Category name is required');
    }

    // Check for duplicate name
    const existingCategory = categories.find(
      c => c.name.toLowerCase() === data.name.toLowerCase()
    );
    if (existingCategory) {
      showToast.error(`Category "${data.name}" already exists`);
      throw new Error('Category already exists');
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.post<ApiResponse<Category>>('/categories', {
        ...data,
        name: data.name.trim(),
      });
      if (response.data.data) {
        setCategories((prev) => [...prev, response.data.data!]);
        clearCache('/categories');
        showToast.success(`Category "${response.data.data.name}" created`);
      }
      return response.data.data;
    } catch (err: unknown) {
      let message = 'Failed to create category';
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
  }, [categories]);

  const updateCategory = useCallback(async (id: string, data: UpdateCategoryDTO) => {
    // Validation
    if (data.name !== undefined && data.name.trim() === '') {
      showToast.error('Category name cannot be empty');
      throw new Error('Category name cannot be empty');
    }

    // Check for duplicate name (excluding current category)
    if (data.name) {
      const existingCategory = categories.find(
        c => c._id !== id && c.name.toLowerCase() === data.name!.toLowerCase()
      );
      if (existingCategory) {
        showToast.error(`Category "${data.name}" already exists`);
        throw new Error('Category already exists');
      }
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.put<ApiResponse<Category>>(`/categories/${id}`, {
        ...data,
        name: data.name?.trim(),
      });
      if (response.data.data) {
        setCategories((prev) =>
          prev.map((cat) => (cat._id === id ? response.data.data! : cat))
        );
        clearCache('/categories');
        showToast.success(`Category "${response.data.data.name}" updated`);
      }
      return response.data.data;
    } catch (err: unknown) {
      let message = 'Failed to update category';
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
  }, [categories]);

  const deleteCategory = useCallback(async (id: string) => {
    const category = categories.find(c => c._id === id);
    
    setLoading(true);
    setError(null);
    try {
      const response = await api.delete<ApiResponse<Category>>(`/categories/${id}`);
      if (response.data.data) {
        setCategories((prev) =>
          prev.map((cat) => (cat._id === id ? { ...cat, isActive: false } : cat))
        );
        clearCache('/categories');
        showToast.success(`Category "${category?.name || 'Unknown'}" deleted`);
      }
      return response.data.data;
    } catch (err: unknown) {
      let message = 'Failed to delete category';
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
  }, [categories]);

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
