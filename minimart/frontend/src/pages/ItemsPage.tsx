import { useState, useEffect } from 'react';
import { Plus, RefreshCw, Filter } from 'lucide-react';
import ItemList from '../components/Item/ItemList';
import ItemForm from '../components/Item/ItemForm';
import useItems from '../hooks/useItems';
import useCategories from '../hooks/useCategories';
import { Item, CreateItemDTO, UpdateItemDTO } from '../types';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useRole } from '../hooks/useRole';

export function ItemsPage() {
  const { isAdmin } = useRole();
  const {
    items,
    loading: itemsLoading,
    error: itemsError,
    fetchItems,
    createItem,
    updateItem,
    deleteItem,
  } = useItems();

  const {
    categories,
    fetchCategories,
  } = useCategories();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [showInactive, setShowInactive] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, [fetchItems, fetchCategories]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item: Item) => {
    setEditingItem(item);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingItem(null);
  };

  const handleSubmit = async (data: CreateItemDTO | UpdateItemDTO) => {
    try {
      if (editingItem) {
        await updateItem(editingItem._id, data);
      } else {
        await createItem(data as CreateItemDTO);
      }
      handleCloseForm();
      // Refresh items to get updated category population
      fetchItems();
    } catch {
      // Error is handled in the hook
    }
  };

  const handleDeleteClick = (item: Item) => {
    setItemToDelete(item);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
      try {
      await deleteItem(itemToDelete._id);
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      } catch {
        // Error is handled in the hook
    }
  };

  const handleRefresh = () => {
    fetchItems();
  };

  const handleCategoryFilter = (categoryId: string) => {
    setSelectedCategory(categoryId);
    if (categoryId) {
      fetchItems(categoryId);
    } else {
      fetchItems();
    }
  };

  const filteredItems = showInactive
    ? items
    : items.filter((item) => item.isActive);

  const activeCategories = categories.filter((cat) => cat.isActive);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Items</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">Manage your inventory items</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            onClick={handleRefresh}
            disabled={itemsLoading}
            className="p-2.5 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 sm:w-5 sm:h-5 ${itemsLoading ? 'animate-spin' : ''}`} />
          </button>
          {isAdmin && (
            <button
              onClick={handleOpenCreate}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px] text-sm sm:text-base"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Add Item</span>
              <span className="sm:hidden">Add</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-6">
        {/* Category Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={(e) => handleCategoryFilter(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          >
            <option value="">All Categories</option>
            {activeCategories.map((category) => (
              <option key={category._id} value={category._id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Show Inactive Toggle */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500/50"
          />
          <span className="text-sm text-slate-300">Show inactive items</span>
        </label>

        {/* Item Count */}
        <div className="text-sm text-slate-400">
          Showing {filteredItems.length} items
        </div>
      </div>

      {/* Error Message */}
      {itemsError && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <p className="text-red-400">{itemsError}</p>
        </div>
      )}

      {/* Items List */}
      <ItemList
        items={filteredItems}
        onEdit={isAdmin ? handleOpenEdit : undefined}
        onDelete={isAdmin ? handleDeleteClick : undefined}
        isLoading={itemsLoading && items.length === 0}
      />

      {/* Item Form Modal */}
      {isFormOpen && (
        <ItemForm
          item={editingItem}
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={handleCloseForm}
          isLoading={itemsLoading}
        />
      )}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Item"
        message={itemToDelete ? `Are you sure you want to delete "${itemToDelete.name}"? This action cannot be undone.` : ''}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setItemToDelete(null);
        }}
        variant="danger"
        confirmText="Delete"
        cancelText="Cancel"
      />
    </div>
  );
}

export default ItemsPage;

