import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Search, RefreshCw, ShoppingCart } from 'lucide-react';
import debounce from 'lodash.debounce';
import POSCategories from './POSCategories';
import POSCategoriesMobile from './POSCategoriesMobile';
import POSItemGrid from './POSItemGrid';
import CartModal from './CartModal';
import PaymentModal from './PaymentModal';
import Receipt from './Receipt';
import usePOS from '../hooks/usePOS';
import useCategories from '../hooks/useCategories';
import useItems from '../hooks/useItems';
import showToast from '../lib/toast';
import api from '../lib/api';
import { Item } from '../types';
import { Payment } from '../types/pos';

// Search debounce delay in milliseconds
const SEARCH_DEBOUNCE_MS = 300;

export function POSPage() {
  const {
    basket,
    completedSale,
    loading: posLoading,
    error: posError,
    itemCount,
    isCartOpen,
    openCart,
    closeCart,
    addItem,
    removeItem,
    incrementQty,
    decrementQty,
    clearBasket,
    processSale,
    clearCompletedSale,
    getItemQtyInCart,
  } = usePOS();

  const { categories, fetchCategories } = useCategories();
  const { items, loading: itemsLoading, fetchItems } = useItems();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // AbortController for cancelling inflight searches
  const abortControllerRef = useRef<AbortController | null>(null);

  // Debounced search handler
  const debouncedSetQuery = useMemo(
    () =>
      debounce((query: string) => {
        // Cancel any previous pending request
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();
        setDebouncedQuery(query);
      }, SEARCH_DEBOUNCE_MS),
    []
  );

  // Update debounced query when search changes
  useEffect(() => {
    debouncedSetQuery(searchQuery);
    return () => {
      debouncedSetQuery.cancel();
    };
  }, [searchQuery, debouncedSetQuery]);

  // Cleanup abort controller on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Fetch data on mount
  useEffect(() => {
    fetchCategories();
    fetchItems();
  }, [fetchCategories, fetchItems]);

  // Filter items based on category and search (using debounced query)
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

    // Filter by debounced search query
    if (debouncedQuery.trim()) {
      const query = debouncedQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          (item.sku && item.sku.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [items, selectedCategory, debouncedQuery]);

  // Stable callback for category selection
  const handleCategorySelect = useCallback((categoryId: string | null) => {
    setSelectedCategory(categoryId);
  }, []);

  // Stable callback for adding items with stock validation
  const handleAddItem = useCallback((item: Item) => {
    addItem(item);
  }, [addItem]);

  const handleCheckout = useCallback(() => {
    if (basket.items.length === 0) {
      showToast.warning('Cart is empty');
      return;
    }
    closeCart();
    setIsPaymentModalOpen(true);
  }, [basket.items.length, closeCart]);

  const handlePaymentConfirm = useCallback(async (payments: Payment[], customerName: string) => {
    const result = await processSale(payments, customerName);
    if (result) {
      setIsPaymentModalOpen(false);
      // Refresh items to get updated stock levels
      fetchItems();
    }
  }, [processSale, fetchItems]);

  const handleChargeToRoom = useCallback(async (customerName: string, bookingId: string) => {
    try {
      // Convert basket items to room charge format
      const items = basket.items.map((item) => ({
        name: item.name,
        qty: item.qty,
        price: item.unitPrice,
        total: item.lineTotal,
      }));

      // Call the add-room-charge endpoint
      await api.post('/hotel/bookings/add-room-charge', {
        bookingId,
        customerName,
        items,
        total: basket.total,
      });

      showToast.success('Added to room bill');
      setIsPaymentModalOpen(false);
      clearBasket();
      // Refresh items to get updated stock levels
      fetchItems();
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to charge to room';
      showToast.error(message);
    }
  }, [basket, clearBasket, fetchItems]);

  const handlePaymentCancel = useCallback(() => {
    setIsPaymentModalOpen(false);
  }, []);

  const handleNewSale = useCallback(() => {
    clearCompletedSale();
    clearBasket();
  }, [clearCompletedSale, clearBasket]);

  const handleRefresh = useCallback(() => {
    fetchCategories();
    fetchItems();
  }, [fetchCategories, fetchItems]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  // Wrapper for increment to work with CartModal
  const handleIncrement = useCallback((itemId: string, stockLevel?: number): boolean => {
    return incrementQty(itemId, stockLevel);
  }, [incrementQty]);

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-slate-950 relative">
      {/* Categories Sidebar - hidden on mobile, visible on desktop */}
      <div className="hidden md:block">
        <POSCategories
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleCategorySelect}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Categories - horizontal scrollable */}
        <POSCategoriesMobile
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleCategorySelect}
        />

        {/* Header with Search - responsive stacking */}
        <div className="h-auto min-h-[64px] bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-0 flex-shrink-0">
          {/* Search Bar - full width on mobile */}
          <div className="flex-1 relative w-full sm:max-w-xl">
            <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search items..."
              className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3 bg-slate-800/80 border border-slate-700/50 rounded-xl text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all min-h-[44px]"
            />
          </div>

          {/* Action Buttons - flex row on mobile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={itemsLoading}
              className="p-2.5 sm:p-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all disabled:opacity-50 border border-slate-700/50 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Refresh items"
            >
              <RefreshCw className={`w-4 h-4 sm:w-5 sm:h-5 ${itemsLoading ? 'animate-spin' : ''}`} />
            </button>

            {/* Cart Button */}
            <button
              onClick={openCart}
              className="relative p-2.5 sm:p-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 transition-all border border-emerald-500/30 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="View cart"
            >
              <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Error Message */}
        {posError && (
          <div className="mx-3 sm:mx-4 mt-3 sm:mt-4 bg-red-500/10 border border-red-500/30 rounded-xl p-3 sm:p-4 flex-shrink-0">
            <p className="text-red-400 text-xs sm:text-sm">{posError}</p>
          </div>
        )}

        {/* Items Grid - Virtualized */}
        <POSItemGrid
          items={filteredItems}
          categories={categories}
          onAddItem={handleAddItem}
          isLoading={itemsLoading}
          getItemQtyInCart={getItemQtyInCart}
        />
      </div>

      {/* Cart Sliding Modal */}
      <CartModal
        isOpen={isCartOpen}
        onClose={closeCart}
        basket={basket}
        items={items}
        onIncrement={handleIncrement}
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
              onChargeToRoom={handleChargeToRoom}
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
