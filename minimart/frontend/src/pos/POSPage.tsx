import { useState, useEffect, useMemo } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import POSCategories from './POSCategories';
import POSItemGrid from './POSItemGrid';
import POSBasket from './POSBasket';
import PaymentModal from './PaymentModal';
import Receipt from './Receipt';
import usePOS from '../hooks/usePOS';
import useCategories from '../hooks/useCategories';
import useItems from '../hooks/useItems';
import { Item } from '../types';

export function POSPage() {
  const {
    basket,
    completedSale,
    loading: posLoading,
    error: posError,
    addItem,
    removeItem,
    incrementQty,
    decrementQty,
    clearBasket,
    processSale,
    clearCompletedSale,
  } = usePOS();

  const { categories, fetchCategories } = useCategories();
  const { items, loading: itemsLoading, fetchItems } = useItems();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Fetch data on mount
  useEffect(() => {
    fetchCategories();
    fetchItems();
  }, [fetchCategories, fetchItems]);

  // Filter items based on category and search
  const filteredItems = useMemo(() => {
    let filtered = items.filter((item) => item.isActive);

    // Filter by category
    if (selectedCategory) {
      filtered = filtered.filter((item) => {
        const categoryId = typeof item.categoryId === 'string' 
          ? item.categoryId 
          : item.categoryId._id;
        return categoryId === selectedCategory;
      });
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          (item.sku && item.sku.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [items, selectedCategory, searchQuery]);

  const handleCategorySelect = (categoryId: string | null) => {
    setSelectedCategory(categoryId);
  };

  const handleAddItem = (item: Item) => {
    addItem(item);
  };

  const handleCheckout = () => {
    if (basket.items.length > 0) {
      setIsPaymentModalOpen(true);
    }
  };

  const handlePaymentConfirm = async (paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'OTHER') => {
    const result = await processSale(paymentMethod);
    if (result) {
      setIsPaymentModalOpen(false);
    }
  };

  const handlePaymentCancel = () => {
    setIsPaymentModalOpen(false);
  };

  const handleNewSale = () => {
    clearCompletedSale();
    clearBasket();
  };

  const handleRefresh = () => {
    fetchCategories();
    fetchItems();
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-slate-950 -m-6">
      {/* Categories Sidebar */}
      <POSCategories
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategorySelect}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header with Search */}
        <div className="h-16 bg-slate-900 border-b border-slate-800 flex items-center gap-4 px-4">
          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items by name or SKU..."
              className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={itemsLoading}
            className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50"
            title="Refresh items"
          >
            <RefreshCw className={`w-5 h-5 ${itemsLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Error Message */}
        {posError && (
          <div className="mx-4 mt-4 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <p className="text-red-400">{posError}</p>
          </div>
        )}

        {/* Items Grid */}
        <POSItemGrid
          items={filteredItems}
          categories={categories}
          onAddItem={handleAddItem}
          isLoading={itemsLoading}
        />
      </div>

      {/* Basket */}
      <POSBasket
        basket={basket}
        onIncrement={incrementQty}
        onDecrement={decrementQty}
        onRemove={removeItem}
        onClear={clearBasket}
        onCheckout={handleCheckout}
      />

      {/* Payment Modal */}
      {isPaymentModalOpen && (
        <PaymentModal
          basket={basket}
          onConfirm={handlePaymentConfirm}
          onCancel={handlePaymentCancel}
          isLoading={posLoading}
        />
      )}

      {/* Receipt Modal */}
      {completedSale && (
        <Receipt
          sale={completedSale}
          onClose={clearCompletedSale}
          onNewSale={handleNewSale}
        />
      )}
    </div>
  );
}

export default POSPage;

