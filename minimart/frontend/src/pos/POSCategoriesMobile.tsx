import { Tag, LayoutGrid } from 'lucide-react';
import { Category } from '../types';

interface POSCategoriesMobileProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export function POSCategoriesMobile({
  categories,
  selectedCategory,
  onSelectCategory,
}: POSCategoriesMobileProps) {
  const activeCategories = categories.filter((cat) => cat.isActive);

  return (
    <div className="md:hidden bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 flex-shrink-0 overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-2 px-3 py-2.5 whitespace-nowrap">
        {/* All Items */}
        <button
          onClick={() => onSelectCategory(null)}
          className={`
            flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium
            transition-all duration-150 min-h-[44px] flex-shrink-0
            ${selectedCategory === null
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
              : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 border border-transparent bg-slate-800/50'
            }
          `}
        >
          <LayoutGrid className="w-4 h-4 flex-shrink-0" />
          <span>All Items</span>
        </button>

        {/* Category List */}
        {activeCategories.map((category) => {
          const isSelected = selectedCategory === category._id;
          
          return (
            <button
              key={category._id}
              onClick={() => onSelectCategory(category._id)}
              className={`
                flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium
                transition-all duration-150 min-h-[44px] flex-shrink-0
                ${isSelected
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 border border-transparent bg-slate-800/50'
                }
              `}
            >
              <Tag className="w-4 h-4 flex-shrink-0" />
              <span>{category.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default POSCategoriesMobile;

