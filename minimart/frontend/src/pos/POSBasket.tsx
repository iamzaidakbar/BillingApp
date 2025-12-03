import { ShoppingCart, Plus, Minus, X, Trash2, CreditCard } from 'lucide-react';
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
    <div className="w-72 xl:w-80 bg-slate-900/95 backdrop-blur-sm border-l border-slate-800/80 flex flex-col h-full flex-shrink-0">
      {/* Header */}
      <div className="px-3 py-3 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 flex items-center justify-center border border-emerald-500/20">
            <ShoppingCart className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm">Order</h3>
            <p className="text-[11px] text-slate-500">{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
          </div>
        </div>
        {basket.items.length > 0 && (
          <button
            onClick={onClear}
            className="p-1.5 rounded-md text-slate-500 hover:bg-red-500/10 hover:text-red-400 transition-all"
            title="Clear order"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {basket.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-600">
            <ShoppingCart className="w-10 h-10 mb-2 opacity-40" />
            <p className="text-sm font-medium text-slate-500">Empty order</p>
            <p className="text-xs">Tap items to add</p>
          </div>
        ) : (
          basket.items.map((item) => (
            <div
              key={item.itemId}
              className="bg-slate-800/70 rounded-lg p-2.5 border border-slate-700/40"
            >
              {/* Item header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0 pr-1">
                  <h4 className="font-medium text-white text-sm leading-tight line-clamp-1">
                    {item.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatPrice(item.unitPrice)} × {item.qty}
                  </p>
                </div>
                <button
                  onClick={() => onRemove(item.itemId)}
                  className="p-1 rounded text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quantity controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onDecrement(item.itemId)}
                    className="w-7 h-7 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-300 transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-semibold text-white text-sm">
                    {item.qty}
                  </span>
                  <button
                    onClick={() => onIncrement(item.itemId)}
                    className="w-7 h-7 rounded bg-slate-700/80 hover:bg-slate-600 flex items-center justify-center text-slate-300 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="font-semibold text-emerald-400 text-sm">
                  {formatPrice(item.lineTotal)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals */}
      {basket.items.length > 0 && (
        <div className="p-3 border-t border-slate-800/80 space-y-3 bg-slate-900/50">
          {/* Summary */}
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="text-slate-300">{formatPrice(basket.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tax</span>
              <span className="text-slate-300">{formatPrice(basket.taxTotal)}</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-slate-700/50">
              <span className="text-white">Total</span>
              <span className="text-emerald-400">{formatPrice(basket.total)}</span>
            </div>
          </div>

          {/* Checkout button */}
          <button
            onClick={onCheckout}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
          >
            <CreditCard className="w-4 h-4" />
            Pay {formatPrice(basket.total)}
          </button>
        </div>
      )}
    </div>
  );
}

export default POSBasket;
