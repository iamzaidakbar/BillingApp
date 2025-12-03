import { ShoppingCart, Plus, Minus, X, Trash2 } from 'lucide-react';
import { Basket } from '../types/pos';

interface POSBasketProps {
  basket: Basket;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export function POSBasket({
  basket,
  onIncrement,
  onDecrement,
  onRemove,
  onClear,
  onCheckout,
}: POSBasketProps) {
  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const itemCount = basket.items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Current Order</h3>
            <p className="text-xs text-slate-400">{itemCount} items</p>
          </div>
        </div>
        {basket.items.length > 0 && (
          <button
            onClick={onClear}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-colors"
            title="Clear basket"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {basket.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <ShoppingCart className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">Your basket is empty</p>
            <p className="text-xs">Click items to add them</p>
          </div>
        ) : (
          basket.items.map((item) => (
            <div
              key={item.itemId}
              className="bg-slate-800 rounded-xl p-3 space-y-2"
            >
              {/* Item header */}
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-white text-sm truncate">
                    {item.name}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {formatPrice(item.unitPrice)} each
                  </p>
                </div>
                <button
                  onClick={() => onRemove(item.itemId)}
                  className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-slate-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quantity controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onDecrement(item.itemId)}
                    className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 flex items-center justify-center text-slate-300 transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-semibold text-white">
                    {item.qty}
                  </span>
                  <button
                    onClick={() => onIncrement(item.itemId)}
                    className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 flex items-center justify-center text-slate-300 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="font-semibold text-emerald-400">
                  {formatPrice(item.lineTotal)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals */}
      {basket.items.length > 0 && (
        <div className="p-4 border-t border-slate-800 space-y-4">
          {/* Summary */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Subtotal</span>
              <span className="text-white">{formatPrice(basket.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Tax</span>
              <span className="text-white">{formatPrice(basket.taxTotal)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-700">
              <span className="text-white">Total</span>
              <span className="text-emerald-400">{formatPrice(basket.total)}</span>
            </div>
          </div>

          {/* Checkout button */}
          <button
            onClick={onCheckout}
            className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <ShoppingCart className="w-5 h-5" />
            Proceed to Payment
          </button>
        </div>
      )}
    </div>
  );
}

export default POSBasket;

