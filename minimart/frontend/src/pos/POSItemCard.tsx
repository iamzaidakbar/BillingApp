import { memo } from 'react';
import { Plus, AlertTriangle } from 'lucide-react';
import { Item } from '../types';
import ProductImage from '../components/Item/ProductImage';

interface POSItemCardProps {
  item: Item;
  categoryName: string;
  onAddItem: (item: Item) => void;
  qtyInCart?: number;
}

const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(price);
};

// Low stock threshold
const LOW_STOCK_THRESHOLD = 5;

export const POSItemCard = memo(function POSItemCard({
  item,
  categoryName,
  onAddItem,
  qtyInCart = 0,
}: POSItemCardProps) {
  const isOutOfStock = item.stockLevel <= 0;
  const isDisabled = !item.isActive || isOutOfStock;
  const isLowStock = item.stockLevel > 0 && item.stockLevel <= LOW_STOCK_THRESHOLD;
  const availableToAdd = item.stockLevel - qtyInCart;
  const cannotAddMore = availableToAdd <= 0 && !isOutOfStock;

  return (
    <button
      onClick={() => !cannotAddMore && onAddItem(item)}
      disabled={isDisabled || cannotAddMore}
      className={`
        group relative bg-slate-800 p-4 rounded-xl shadow 
        transition-all duration-200 flex flex-col w-full h-full
        border border-slate-700/50
        ${isDisabled || cannotAddMore
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:scale-[0.98] hover:bg-slate-700/90 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10'
        }
      `}
    >
      {/* Low stock badge */}
      {isLowStock && !isOutOfStock && (
        <div className="absolute -top-2 -right-2 z-10">
          <span className="flex items-center gap-1 px-2 py-1 bg-amber-500/90 text-amber-950 text-[10px] font-bold rounded-full">
            <AlertTriangle className="w-3 h-3" />
            Low
          </span>
        </div>
      )}

      {/* Qty in cart badge */}
      {qtyInCart > 0 && (
        <div className="absolute -top-2 -left-2 z-10">
          <span className="flex items-center justify-center w-6 h-6 bg-emerald-500 text-white text-xs font-bold rounded-full">
            {qtyInCart}
          </span>
        </div>
      )}

      {/* Thumbnail / Image placeholder */}
      <div className="w-full h-16 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center mb-3 overflow-hidden relative">
        <ProductImage name={item.name} category={categoryName} imageUrl={item.imageUrl} />
        {/* Add button overlay on hover */}
        {!isDisabled && !cannotAddMore && (
          <div className="absolute inset-0 bg-emerald-500/0 group-hover:bg-emerald-500/90 flex items-center justify-center transition-all duration-200">
            <Plus className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          </div>
        )}
      </div>

      {/* Item name */}
      <h4 className="font-semibold text-white text-sm leading-tight mb-1 flex-grow text-left break-words">
        {item.name}
      </h4>

      {/* Category */}
      <p className="text-[11px] text-slate-500 mb-2 truncate text-left">
        {categoryName}
      </p>

      {/* Bottom row: Price and Stock */}
      <div className="flex items-center justify-between gap-2 mt-auto">
        <div className="text-left">
          <span className="text-lg font-bold text-emerald-400 block">
            {formatPrice(item.unitPrice)}
          </span>
          {item.taxRate > 0 && (
            <span className="text-[10px] text-slate-500">
              {/* +{item.taxRate}% tax */}
            </span>
          )}
        </div>
        <span
          className={`text-[10px] px-2 py-1 rounded-md font-medium ${
            isOutOfStock
              ? 'bg-red-500/20 text-red-400'
              : cannotAddMore
                ? 'bg-amber-500/20 text-amber-400'
                : isLowStock
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-slate-700/80 text-slate-400'
          }`}
        >
          {isOutOfStock 
            ? 'Out of stock' 
            : cannotAddMore
              ? 'Max in cart'
              : `${item.stockLevel} left`
          }
        </span>
      </div>
    </button>
  );
});

export default POSItemCard;
