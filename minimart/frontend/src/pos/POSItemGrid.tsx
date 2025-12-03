import { Package, Plus } from 'lucide-react';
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
    <div className="flex-1 overflow-y-auto p-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6 gap-3">
        {items.map((item) => {
          const isDisabled = !item.isActive || item.stockLevel <= 0;
          
          return (
            <button
              key={item._id}
              onClick={() => onAddItem(item)}
              disabled={isDisabled}
              className={`
                group relative bg-slate-800/90 rounded-xl p-3 text-left 
                transition-all duration-200 flex flex-col min-h-[140px]
                border border-slate-700/50
                ${isDisabled
                  ? 'opacity-50 cursor-not-allowed'
                  : 'cursor-pointer hover:bg-slate-700/90 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5 active:scale-[0.98]'
                }
              `}
            >
              {/* Add indicator */}
              {!isDisabled && (
                <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:bg-emerald-500">
                  <Plus className="w-4 h-4 text-emerald-400 group-hover:text-white transition-colors" />
                </div>
              )}

              {/* Item icon */}
              <div className="w-10 h-10 rounded-lg bg-slate-700/80 flex items-center justify-center mb-2 flex-shrink-0">
                <Package className="w-5 h-5 text-emerald-400" />
              </div>

              {/* Item name - 2 lines max */}
              <h4 className="font-medium text-white text-sm leading-tight line-clamp-2 mb-1 flex-grow">
                {item.name}
              </h4>

              {/* Category */}
              <p className="text-[11px] text-slate-500 mb-2 truncate">
                {getCategoryName(item.categoryId)}
              </p>

              {/* Bottom row: Price and Stock */}
              <div className="flex items-center justify-between gap-2 mt-auto">
                <span className="text-base font-bold text-emerald-400">
                  {formatPrice(item.unitPrice)}
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                    item.stockLevel <= 0
                      ? 'bg-red-500/20 text-red-400'
                      : item.stockLevel <= 10
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-slate-700/80 text-slate-400'
                  }`}
                >
                  {item.stockLevel <= 0 ? 'Out' : item.stockLevel}
                </span>
              </div>

              {/* Tax indicator */}
              {item.taxRate > 0 && (
                <span className="absolute top-3 right-3 text-[9px] text-slate-600">
                  {/* +{item.taxRate}% */}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default POSItemGrid;
