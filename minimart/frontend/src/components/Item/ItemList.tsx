import { Edit2, Trash2, Package } from 'lucide-react';
import { Item, Category } from '../../types';
import { Loader } from '../ui/Loader';
import ProductImage from './ProductImage';

interface ItemListProps {
  items: Item[];
  onEdit?: (item: Item) => void;
  onDelete?: (item: Item) => void;
  isLoading?: boolean;
}

export function ItemList({ items, onEdit, onDelete, isLoading }: ItemListProps) {
  const getCategoryName = (categoryId: Category | string): string => {
    if (typeof categoryId === 'string') return 'Unknown';
    return categoryId.name || 'Unknown';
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
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
        <Loader text="Loading items..." />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
        <div className="flex flex-col items-center justify-center text-slate-400">
          <Package className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg font-medium mb-1">No items found</p>
          <p className="text-sm">Create your first item to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-800">
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">Item</th>
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 hidden sm:table-cell whitespace-nowrap">Category</th>
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">Price</th>
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 hidden md:table-cell whitespace-nowrap">Tax</th>
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">Stock</th>
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 hidden sm:table-cell whitespace-nowrap">Status</th>
              {(onEdit || onDelete) && (
                <th className="text-right px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">Actions</th>
              )}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={item._id}
                className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
              >
                <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-800 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {typeof item.categoryId === 'string' ? (
                        <ProductImage name={item.name} imageUrl={item.imageUrl} />
                      ) : (
                        <ProductImage name={item.name} category={item.categoryId.name} imageUrl={item.imageUrl} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-white text-sm sm:text-base truncate">{item.name}</p>
                      {item.sku && (
                        <p className="text-xs text-slate-500">SKU: {item.sku}</p>
                      )}
                      {/* Show category on mobile */}
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] sm:hidden font-medium bg-slate-800 text-slate-300 mt-1">
                        {getCategoryName(item.categoryId)}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-3 sm:px-6 py-3 sm:py-4 hidden sm:table-cell whitespace-nowrap">
                  <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium bg-slate-800 text-slate-300">
                    {getCategoryName(item.categoryId)}
                  </span>
                </td>
                <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                  <span className="font-medium text-white text-sm sm:text-base">{formatPrice(item.unitPrice)}</span>
                </td>
                <td className="px-3 sm:px-6 py-3 sm:py-4 hidden md:table-cell whitespace-nowrap">
                  <span className="text-slate-300 text-sm">{item.taxRate}%</span>
                </td>
                <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                  <span
                    className={`font-medium text-sm sm:text-base ${
                      item.stockLevel <= 10
                        ? 'text-red-400'
                        : item.stockLevel <= 25
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {item.stockLevel}
                  </span>
                </td>
                <td className="px-3 sm:px-6 py-3 sm:py-4 hidden sm:table-cell whitespace-nowrap">
                  {item.isActive ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">
                      Inactive
                    </span>
                  )}
                </td>
                {(onEdit || onDelete) && (
                  <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1 sm:gap-2">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(item)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(item)}
                          disabled={!item.isActive}
                          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ItemList;

