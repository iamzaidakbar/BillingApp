import { Edit2, Trash2, Package } from 'lucide-react';
import { Item, Category } from '../../types';

interface ItemListProps {
  items: Item[];
  onEdit: (item: Item) => void;
  onDelete: (item: Item) => void;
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
        <div className="flex flex-col items-center justify-center text-slate-400">
          <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p>Loading items...</p>
        </div>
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
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800">
              <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">Item</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">Category</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">Price</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">Tax</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">Stock</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">Status</th>
              <th className="text-right px-6 py-4 text-sm font-medium text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={item._id}
                className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                      <Package className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-medium text-white">{item.name}</p>
                      {item.sku && (
                        <p className="text-xs text-slate-500">SKU: {item.sku}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium bg-slate-800 text-slate-300">
                    {getCategoryName(item.categoryId)}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="font-medium text-white">{formatPrice(item.unitPrice)}</span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-slate-300">{item.taxRate}%</span>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`font-medium ${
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
                <td className="px-6 py-4">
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
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onEdit(item)}
                      className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(item)}
                      disabled={!item.isActive}
                      className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ItemList;

