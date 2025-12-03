import { Package, Plus, ImageIcon } from 'lucide-react';
import { Item, Category } from '../types';

interface POSItemGridProps {
  items: Item[];
  categories: Category[];
  onAddItem: (item: Item) => void;
  isLoading?: boolean;
}

export function POSItemGrid({ items, categories, onAddItem, isLoading }: POSItemGridProps) {
  const getCategoryName = (categoryId: Category | string): string => {
    if (typeof categoryId === 'object' && categoryId.name) {
      return categoryId.name;
    }
    const category = categories.find((c) => c._id === categoryId);
    return category?.name || 'Unknown';
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-400">
          <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">Loading items...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-500">
          <Package className="w-14 h-14 mb-3 opacity-40" />
          <p className="text-base font-medium text-slate-400">No items found</p>
          <p className="text-sm">Try a different category or search</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {items.map((item) => {
          const isDisabled = !item.isActive || item.stockLevel <= 0;
          
          return (
            <button
              key={item._id}
              onClick={() => onAddItem(item)}
              disabled={isDisabled}
              className={`
                group relative bg-slate-800 p-4 rounded-xl shadow 
                transition-all duration-200 flex flex-col min-h-[160px]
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
                {getCategoryName(item.categoryId)}
              </p>

              {/* Bottom row: Price and Tax/Stock */}
              <div className="flex items-center justify-between gap-2 mt-auto">
                <div className="text-left">
                  <span className="text-lg font-bold text-emerald-400 block">
                    {formatPrice(item.unitPrice)}
                  </span>
                  {item.taxRate > 0 && (
                    <span className="text-[10px] text-slate-500">
                      +{item.taxRate}% tax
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
        })}
      </div>
    </div>
  );
}

export default POSItemGrid;
