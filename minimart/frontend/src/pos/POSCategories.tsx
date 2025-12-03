import { FolderTree, Grid3X3 } from 'lucide-react';
import { Category } from '../types';

interface POSCategoriesProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export function POSCategories({
  categories,
  selectedCategory,
  onSelectCategory,
}: POSCategoriesProps) {
  const activeCategories = categories.filter((cat) => cat.isActive);

  return (
    <div className="w-48 bg-slate-900 border-r border-slate-800 flex flex-col h-full">
      <div className="p-4 border-b border-slate-800">
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
          Categories
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {/* All Items */}
        <button
          onClick={() => onSelectCategory(null)}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
            selectedCategory === null
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Grid3X3 className="w-5 h-5 flex-shrink-0" />
          <span className="font-medium truncate">All Items</span>
        </button>

        {/* Category List */}
        {activeCategories.map((category) => (
          <button
            key={category._id}
            onClick={() => onSelectCategory(category._id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
              selectedCategory === category._id
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <FolderTree className="w-5 h-5 flex-shrink-0" />
            <span className="font-medium truncate">{category.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default POSCategories;

