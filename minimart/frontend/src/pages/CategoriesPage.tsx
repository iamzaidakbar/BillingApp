import { useState, useEffect } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import CategoryList from '../components/Category/CategoryList';
import CategoryForm from '../components/Category/CategoryForm';
import useCategories from '../hooks/useCategories';
import { Category, CreateCategoryDTO, UpdateCategoryDTO } from '../types';

export function CategoriesPage() {
  const {
    categories,
    loading,
    error,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  } = useCategories();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showInactive, setShowInactive] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setEditingCategory(category);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingCategory(null);
  };

  const handleSubmit = async (data: CreateCategoryDTO | UpdateCategoryDTO) => {
    try {
      if (editingCategory) {
        await updateCategory(editingCategory._id, data);
      } else {
        await createCategory(data as CreateCategoryDTO);
      }
      handleCloseForm();
    } catch {
      // Error is handled in the hook
    }
  };

  const handleDelete = async (category: Category) => {
    if (window.confirm(`Are you sure you want to delete "${category.name}"?`)) {
      try {
        await deleteCategory(category._id);
      } catch {
        // Error is handled in the hook
      }
    }
  };

  const handleRefresh = () => {
    fetchCategories();
  };

  const filteredCategories = showInactive
    ? categories
    : categories.filter((cat) => cat.isActive);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Categories</h1>
          <p className="text-slate-400 mt-1">Manage your product categories</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Category
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500/50"
          />
          <span className="text-sm text-slate-300">Show inactive categories</span>
        </label>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Category List */}
      <CategoryList
        categories={filteredCategories}
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
        isLoading={loading && categories.length === 0}
      />

      {/* Category Form Modal */}
      {isFormOpen && (
        <CategoryForm
          category={editingCategory}
          onSubmit={handleSubmit}
          onCancel={handleCloseForm}
          isLoading={loading}
        />
      )}
    </div>
  );
}

export default CategoriesPage;

