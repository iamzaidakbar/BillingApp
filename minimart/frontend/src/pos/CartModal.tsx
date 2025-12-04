import { ShoppingCart, Plus, Minus, X, Trash2, CreditCard, AlertTriangle } from 'lucide-react';
import { Basket } from '../types/pos';
import { Item } from '../types';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
  basket: Basket;
  items?: Item[]; // Available items for stock checking
  onIncrement: (itemId: string, stockLevel?: number) => boolean;
  onDecrement: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export function CartModal({
  isOpen,
  onClose,
  basket,
  items = [],
  onIncrement,
  onDecrement,
  onRemove,
  onClear,
  onCheckout,
}: CartModalProps) {
  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const itemCount = basket.items.reduce((sum, item) => sum + item.qty, 0);

  // Get current stock level for an item
  const getStockLevel = (itemId: string): number => {
    const item = items.find(i => i._id === itemId);
    return item?.stockLevel ?? 999; // Default to high value if not found
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Sliding Panel - full width on mobile */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[380px] md:w-[420px] bg-slate-900 border-l border-slate-800 z-50 flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-16 px-3 sm:px-5 flex items-center justify-between border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center border border-emerald-500/25">
              <ShoppingCart className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Your Order</h3>
              <p className="text-xs text-slate-500">{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {basket.items.length > 0 && (
              <button
                onClick={onClear}
                className="p-2 rounded-lg text-slate-500 hover:bg-red-500/10 hover:text-red-400 transition-all"
                title="Clear order"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-4">
          {basket.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-600">
              <ShoppingCart className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg font-medium text-slate-500 mb-1">Your cart is empty</p>
              <p className="text-sm text-slate-600">Tap items to add them to your order</p>
            </div>
          ) : (
            <div className="space-y-3">
              {basket.items.map((item) => {
                const stockLevel = item.stockLevel || getStockLevel(item.itemId);
                const isAtMaxStock = item.qty >= stockLevel;
                const isLowStock = stockLevel <= 5;

                return (
                  <div
                    key={item.itemId}
                    className="bg-slate-800/70 rounded-xl p-4 border border-slate-700/50"
                  >
                    {/* Item header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0 pr-2">
                        <h4 className="font-medium text-white text-sm leading-tight line-clamp-2">
                          {item.name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1">
                          {formatPrice(item.unitPrice)} each
                        </p>
                        {/* Stock indicator */}
                        {isLowStock && (
                          <p className="text-xs text-amber-400 mt-1 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Only {stockLevel} left in stock
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => onRemove(item.itemId)}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quantity controls and total - stack on mobile */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0">
                      <div className="flex items-center gap-2 justify-center sm:justify-start">
                        <button
                          onClick={() => onDecrement(item.itemId)}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-slate-700 hover:bg-slate-600 flex items-center justify-center text-slate-300 transition-colors min-h-[44px] sm:min-h-0"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-12 sm:w-10 text-center font-bold text-white text-base sm:text-sm">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => onIncrement(item.itemId, stockLevel)}
                          disabled={isAtMaxStock}
                          className={`w-10 h-10 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors min-h-[44px] sm:min-h-0 ${
                            isAtMaxStock
                              ? 'bg-slate-700/50 text-slate-600 cursor-not-allowed'
                              : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                          }`}
                          title={isAtMaxStock ? 'Maximum stock reached' : 'Increase quantity'}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-lg sm:text-lg font-bold text-emerald-400 text-center sm:text-right">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>

                    {/* Max stock warning */}
                    {isAtMaxStock && (
                      <p className="text-xs text-amber-400 mt-2 text-center">
                        Maximum available quantity in cart
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Totals & Checkout */}
        {basket.items.length > 0 && (
          <div className="border-t border-slate-800 p-4 sm:p-5 bg-slate-900/80 backdrop-blur-sm flex-shrink-0">
            {/* Summary */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Subtotal</span>
                <span className="text-slate-300">{formatPrice(basket.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Tax</span>
                <span className="text-slate-300">{formatPrice(basket.taxTotal)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold pt-3 border-t border-slate-700">
                <span className="text-white">Total</span>
                <span className="text-emerald-400">{formatPrice(basket.total)}</span>
              </div>
            </div>

            {/* Checkout button */}
            <button
              onClick={onCheckout}
              className="w-full py-3.5 sm:py-4 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-emerald-500/25 min-h-[44px] text-sm sm:text-base"
            >
              <CreditCard className="w-5 h-5" />
              Proceed to Payment
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default CartModal;
