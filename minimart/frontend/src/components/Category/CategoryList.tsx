import { Edit2, Trash2, FolderTree } from 'lucide-react';
import { Category } from '../../types';
import { Loader } from '../ui/Loader';

interface CategoryListProps {
  categories: Category[];
  onEdit?: (category: Category) => void;
  onDelete?: (category: Category) => void;
  isLoading?: boolean;
}

export function CategoryList({ categories, onEdit, onDelete, isLoading }: CategoryListProps) {
  if (isLoading) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
        <Loader text="Loading categories..." />
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
        <div className="flex flex-col items-center justify-center text-slate-400">
          <FolderTree className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg font-medium mb-1">No categories found</p>
          <p className="text-sm">Create your first category to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[500px]">
          <thead>
            <tr className="border-b border-slate-800">
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">Name</th>
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 hidden sm:table-cell whitespace-nowrap">Order</th>
              <th className="text-left px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">Status</th>
              {(onEdit || onDelete) && (
                <th className="text-right px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-400 whitespace-nowrap">Actions</th>
              )}
            </tr>
          </thead>
        <tbody>
          {categories.map((category) => (
            <tr
              key={category._id}
              className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
            >
              <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-800 flex items-center justify-center flex-shrink-0">
                    <FolderTree className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-medium text-white text-sm sm:text-base truncate">{category.name}</span>
                    {/* Show order on mobile */}
                    <span className="block sm:hidden text-xs text-slate-500 mt-0.5">Order: {category.order}</span>
                  </div>
                </div>
              </td>
              <td className="px-3 sm:px-6 py-3 sm:py-4 hidden sm:table-cell whitespace-nowrap">
                <span className="text-slate-300 text-sm">{category.order}</span>
              </td>
              <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                {category.isActive ? (
                  <span className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">
                    Inactive
                  </span>
                )}
              </td>
              {(onEdit || onDelete) && (
                <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1 sm:gap-2">
                    {onEdit && (
                      <button
                        onClick={() => onEdit(category)}
                        className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        onClick={() => onDelete(category)}
                        disabled={!category.isActive}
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

export default CategoryList;

