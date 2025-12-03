import { useState } from 'react';
import { ShoppingCart, Plus, Minus, X, Trash2, CreditCard, Package } from 'lucide-react';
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
  const [isHovered, setIsHovered] = useState(false);
  const isCollapsed = !isHovered;

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const itemCount = basket.items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`bg-slate-900/95 backdrop-blur-sm border-l border-slate-800/80 flex flex-col h-full flex-shrink-0 transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-[70px]' : 'w-80'
      }`}
    >
      {/* Header */}
      <div className={`border-b border-slate-800/80 flex items-center transition-all duration-300 ${
        isCollapsed ? 'px-0 py-3 justify-center' : 'px-3 py-3 justify-between'
      }`}>
        <div className={`flex items-center transition-all duration-300 ${
          isCollapsed ? 'flex-col gap-1' : 'flex-row gap-2.5'
        }`}>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/15 flex items-center justify-center border border-emerald-500/20 relative flex-shrink-0">
            <ShoppingCart className="w-5 h-5 text-emerald-400" />
            {itemCount > 0 && isCollapsed && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden">
              <h3 className="font-semibold text-white text-sm whitespace-nowrap">Order</h3>
              <p className="text-[11px] text-slate-500 whitespace-nowrap">{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
            </div>
          )}
        </div>
        {!isCollapsed && basket.items.length > 0 && (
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
      <div className={`flex-1 overflow-y-auto overflow-x-hidden transition-all duration-300 ${
        isCollapsed ? 'p-1.5' : 'p-2'
      }`}>
        {basket.items.length === 0 ? (
          <div className={`flex flex-col items-center justify-center h-full text-slate-600 ${
            isCollapsed ? 'px-0' : 'px-2'
          }`}>
            <ShoppingCart className={`mb-2 opacity-40 transition-all duration-300 ${
              isCollapsed ? 'w-6 h-6' : 'w-10 h-10'
            }`} />
            {!isCollapsed && (
              <>
                <p className="text-sm font-medium text-slate-500">Empty order</p>
                <p className="text-xs">Tap items to add</p>
              </>
            )}
          </div>
        ) : isCollapsed ? (
          // Collapsed view - show item icons with quantity badges
          <div className="space-y-2">
            {basket.items.slice(0, 6).map((item) => (
              <div
                key={item.itemId}
                className="w-11 h-11 mx-auto rounded-lg bg-slate-800/70 border border-slate-700/40 flex items-center justify-center relative"
                title={`${item.name} × ${item.qty}`}
              >
                <Package className="w-5 h-5 text-slate-400" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {item.qty}
                </span>
              </div>
            ))}
            {basket.items.length > 6 && (
              <div className="w-11 h-11 mx-auto rounded-lg bg-slate-800/50 border border-slate-700/30 flex items-center justify-center">
                <span className="text-[10px] text-slate-500 font-medium">+{basket.items.length - 6}</span>
              </div>
            )}
          </div>
        ) : (
          // Expanded view - full item details
          <div className="space-y-2">
            {basket.items.map((item) => (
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
            ))}
          </div>
        )}
      </div>

      {/* Totals / Checkout */}
      {basket.items.length > 0 && (
        <div className={`border-t border-slate-800/80 bg-slate-900/50 transition-all duration-300 ${
          isCollapsed ? 'p-2' : 'p-3 space-y-3'
        }`}>
          {isCollapsed ? (
            // Collapsed - just show total and pay button icon
            <div className="flex flex-col items-center gap-2">
              <div className="text-center">
                <p className="text-[9px] text-slate-500 uppercase tracking-wider">Total</p>
                <p className="text-sm font-bold text-emerald-400">{formatPrice(basket.total)}</p>
              </div>
              <button
                onClick={onCheckout}
                className="w-11 h-11 rounded-lg bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white flex items-center justify-center transition-all shadow-lg shadow-emerald-500/20"
                title="Proceed to payment"
              >
                <CreditCard className="w-5 h-5" />
              </button>
            </div>
          ) : (
            // Expanded - full totals
            <>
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

              <button
                onClick={onCheckout}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <CreditCard className="w-4 h-4" />
                Pay {formatPrice(basket.total)}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default POSBasket;
