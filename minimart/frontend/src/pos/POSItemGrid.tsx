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
          <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p>Loading items...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center text-slate-400">
          <Package className="w-16 h-16 mb-4 opacity-50" />
          <p className="text-lg font-medium">No items found</p>
          <p className="text-sm">Try a different category or search term</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((item) => (
          <button
            key={item._id}
            onClick={() => onAddItem(item)}
            disabled={!item.isActive || item.stockLevel <= 0}
            className={`group relative bg-slate-800 rounded-2xl p-4 text-left transition-all hover:scale-[1.02] hover:shadow-lg hover:shadow-emerald-500/10 ${
              !item.isActive || item.stockLevel <= 0
                ? 'opacity-50 cursor-not-allowed'
                : 'cursor-pointer hover:bg-slate-700'
            }`}
          >
            {/* Add indicator */}
            <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Plus className="w-5 h-5 text-emerald-400" />
            </div>

            {/* Item icon */}
            <div className="w-12 h-12 rounded-xl bg-slate-700 flex items-center justify-center mb-3">
              <Package className="w-6 h-6 text-emerald-400" />
            </div>

            {/* Item name */}
            <h4 className="font-semibold text-white mb-1 truncate">{item.name}</h4>

            {/* Category */}
            <p className="text-xs text-slate-400 mb-3 truncate">
              {getCategoryName(item.categoryId)}
            </p>

            {/* Price and Stock */}
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-emerald-400">
                {formatPrice(item.unitPrice)}
              </span>
              <span
                className={`text-xs px-2 py-1 rounded-lg ${
                  item.stockLevel <= 0
                    ? 'bg-red-500/20 text-red-400'
                    : item.stockLevel <= 10
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-slate-700 text-slate-400'
                }`}
              >
                {item.stockLevel <= 0 ? 'Out of stock' : `${item.stockLevel} left`}
              </span>
            </div>

            {/* Tax badge */}
            {item.taxRate > 0 && (
              <div className="absolute bottom-3 right-3">
                <span className="text-xs text-slate-500">{item.taxRate}% tax</span>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default POSItemGrid;

