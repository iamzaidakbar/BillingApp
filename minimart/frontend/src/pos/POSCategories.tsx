import { Tag, LayoutGrid } from 'lucide-react';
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
    <div className="w-44 lg:w-48 bg-slate-900/95 backdrop-blur-sm border-r border-slate-800/80 flex flex-col h-full flex-shrink-0">
      {/* Header */}
      <div className="px-3 py-3 border-b border-slate-800/80">
        <h3 className="text-[11px] font-bold text-emerald-400/80 uppercase tracking-widest">
          Categories
        </h3>
      </div>

      {/* Category List */}
      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
        {/* All Items */}
        <button
          onClick={() => onSelectCategory(null)}
          className={`
            w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left 
            transition-all duration-150 text-sm
            ${selectedCategory === null
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
              : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 border border-transparent'
            }
          `}
        >
          <LayoutGrid className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium truncate">All Items</span>
        </button>

        {/* Category List */}
        {activeCategories.map((category) => {
          const isSelected = selectedCategory === category._id;
          
          return (
            <button
              key={category._id}
              onClick={() => onSelectCategory(category._id)}
              className={`
                w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left 
                transition-all duration-150 text-sm
                ${isSelected
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 border border-transparent'
                }
              `}
            >
              <Tag className="w-4 h-4 flex-shrink-0" />
              <span className="font-medium truncate">{category.name}</span>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="px-3 py-2 border-t border-slate-800/80">
        <p className="text-[10px] text-slate-600 text-center">
          {activeCategories.length} categories
        </p>
      </div>
    </div>
  );
}

export default POSCategories;
