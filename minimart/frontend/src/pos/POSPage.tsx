import { useState, useEffect, useMemo } from 'react';
import { Search, RefreshCw, ShoppingCart, X } from 'lucide-react';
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
  const [isBasketOpen, setIsBasketOpen] = useState(false);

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
      setIsBasketOpen(false);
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

  const itemCount = basket.items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-slate-950">
      {/* Categories Sidebar */}
      <POSCategories
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategorySelect}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header with Search */}
        <div className="h-14 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 flex items-center gap-3 px-3 flex-shrink-0">
          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700/50 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
            />
          </div>

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={itemsLoading}
            className="p-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all disabled:opacity-50 border border-slate-700/50"
            title="Refresh items"
          >
            <RefreshCw className={`w-4 h-4 ${itemsLoading ? 'animate-spin' : ''}`} />
          </button>

          {/* Mobile Basket Toggle */}
          <button
            onClick={() => setIsBasketOpen(true)}
            className="xl:hidden p-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 transition-all border border-emerald-500/30 relative"
            title="View basket"
          >
            <ShoppingCart className="w-4 h-4" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </button>
        </div>

        {/* Error Message */}
        {posError && (
          <div className="mx-3 mt-3 bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex-shrink-0">
            <p className="text-red-400 text-sm">{posError}</p>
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

      {/* Desktop Basket - Always visible on xl screens */}
      <div className="hidden xl:block">
        <POSBasket
          basket={basket}
          onIncrement={incrementQty}
          onDecrement={decrementQty}
          onRemove={removeItem}
          onClear={clearBasket}
          onCheckout={handleCheckout}
        />
      </div>

      {/* Mobile Basket - Slide-in panel */}
      {isBasketOpen && (
        <div className="xl:hidden fixed inset-0 z-50">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsBasketOpen(false)}
          />
          {/* Panel */}
          <div className="absolute right-0 top-0 h-full w-full max-w-sm animate-slide-in-right">
            <div className="relative h-full">
              <button
                onClick={() => setIsBasketOpen(false)}
                className="absolute top-4 left-4 z-10 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <POSBasket
                basket={basket}
                onIncrement={incrementQty}
                onDecrement={decrementQty}
                onRemove={removeItem}
                onClear={clearBasket}
                onCheckout={handleCheckout}
              />
            </div>
          </div>
        </div>
      )}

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
