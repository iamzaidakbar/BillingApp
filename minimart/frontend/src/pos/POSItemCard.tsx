import { memo } from 'react';
import { Plus, ImageIcon } from 'lucide-react';
import { Item } from '../types';

interface POSItemCardProps {
  item: Item;
  categoryName: string;
  onAddItem: (item: Item) => void;
}

const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(price);
};

export const POSItemCard = memo(function POSItemCard({
  item,
  categoryName,
  onAddItem,
}: POSItemCardProps) {
  const isDisabled = !item.isActive || item.stockLevel <= 0;

  return (
    <button
      onClick={() => onAddItem(item)}
      disabled={isDisabled}
      className={`
        group relative bg-slate-800 p-4 rounded-xl shadow 
        transition-all duration-200 flex flex-col w-full h-full
        border border-slate-700/50
        ${isDisabled
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:scale-[0.98] hover:bg-slate-700/90 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10'
        }
      `}
    >
      {/* Thumbnail / Image placeholder */}
      <div className="w-full h-16 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center mb-3 overflow-hidden relative">
        <ImageIcon className="w-6 h-6 text-slate-600" />
        {/* Add button overlay on hover */}
        {!isDisabled && (
          <div className="absolute inset-0 bg-emerald-500/0 group-hover:bg-emerald-500/90 flex items-center justify-center transition-all duration-200">
            <Plus className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          </div>
        )}
      </div>

      {/* Item name */}
      <h4 className="font-semibold text-white text-sm leading-tight line-clamp-2 mb-1 flex-grow text-left">
        {item.name}
      </h4>

      {/* Category */}
      <p className="text-[11px] text-slate-500 mb-2 truncate text-left">
        {categoryName}
      </p>

      {/* Bottom row: Price and Tax/Stock */}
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
            item.stockLevel <= 0
              ? 'bg-red-500/20 text-red-400'
              : item.stockLevel <= 5
                ? 'bg-amber-500/20 text-amber-400'
                : 'bg-slate-700/80 text-slate-400'
          }`}
        >
          {item.stockLevel <= 0 ? 'Out of stock' : `${item.stockLevel} left`}
        </span>
      </div>
    </button>
  );
});

export default POSItemCard;

