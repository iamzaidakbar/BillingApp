import { Calendar, Filter } from 'lucide-react';
import { Category } from '../types';

interface DateFilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function DateFilter({ label, value, onChange }: DateFilterProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-2">
        {label}
      </label>
      <div className="relative">
        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        />
      </div>
    </div>
  );
}

interface DateRangeFilterProps {
  fromDate: string;
  toDate: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}

export function DateRangeFilter({
  fromDate,
  toDate,
  onFromChange,
  onToChange,
}: DateRangeFilterProps) {
  return (
    <div className="flex items-end gap-4">
      <DateFilter label="From" value={fromDate} onChange={onFromChange} />
      <DateFilter label="To" value={toDate} onChange={onToChange} />
    </div>
  );
}

interface ItemFilterProps {
  items: { _id: string; name: string }[];
  selectedItem: string;
  onChange: (value: string) => void;
}

export function ItemFilter({ items, selectedItem, onChange }: ItemFilterProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-2">
        Filter by Item
      </label>
      <div className="relative">
        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <select
          value={selectedItem}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        >
          <option value="">All Items</option>
          {items.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface CategoryFilterProps {
  categories: Category[];
  selectedCategory: string;
  onChange: (value: string) => void;
}

export function CategoryFilter({
  categories,
  selectedCategory,
  onChange,
}: CategoryFilterProps) {
  const activeCategories = categories.filter((cat) => cat.isActive);

  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-2">
        Filter by Category
      </label>
      <div className="relative">
        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <select
          value={selectedCategory}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        >
          <option value="">All Categories</option>
          {activeCategories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default { DateFilter, DateRangeFilter, ItemFilter, CategoryFilter };

