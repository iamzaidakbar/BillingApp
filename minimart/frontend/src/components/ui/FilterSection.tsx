import { ReactNode } from 'react';
import { Filter, X, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

interface FilterSectionProps {
  title?: string;
  children: ReactNode;
  activeFilterCount?: number;
  onClear?: () => void;
  defaultCollapsed?: boolean;
  className?: string;
}

export function FilterSection({
  title = 'Filters',
  children,
  activeFilterCount = 0,
  onClear,
  defaultCollapsed = false,
  className = '',
}: FilterSectionProps) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  return (
    <div className={`bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-2 text-white hover:text-emerald-400 transition-colors group"
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-slate-800 group-hover:bg-emerald-500/10 transition-colors">
              <Filter className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors" />
            </div>
            <div className="text-left">
              <h3 className="text-sm font-semibold text-white">{title}</h3>
              {activeFilterCount > 0 && (
                <p className="text-xs text-slate-400 mt-0.5">
                  {activeFilterCount} active filter{activeFilterCount !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>
          {isCollapsed ? (
            <ChevronDown className="w-4 h-4 text-slate-400 ml-auto" />
          ) : (
            <ChevronUp className="w-4 h-4 text-slate-400 ml-auto" />
          )}
        </button>
        {activeFilterCount > 0 && onClear && (
          <button
            onClick={onClear}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-red-400 bg-slate-800 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Clear All
          </button>
        )}
      </div>

      {/* Content */}
      {!isCollapsed && (
        <div className="p-4 space-y-4">
          {children}
        </div>
      )}
    </div>
  );
}

interface FilterFieldProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function FilterField({ label, children, className = '' }: FilterFieldProps) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-slate-300 mb-2">{label}</label>
      {children}
    </div>
  );
}

interface FilterChipProps {
  label: string;
  value: string;
  onRemove: () => void;
  color?: 'emerald' | 'blue' | 'purple' | 'amber' | 'red';
}

export function FilterChip({ label, value, onRemove, color = 'emerald' }: FilterChipProps) {
  const colorClasses = {
    emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    amber: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    red: 'bg-red-500/20 text-red-400 border-red-500/30',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${colorClasses[color]}`}>
      <span>{label}:</span>
      <span className="font-semibold">{value}</span>
      <button
        onClick={onRemove}
        className="ml-1 hover:opacity-70 transition-opacity"
        title="Remove filter"
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

interface ActiveFiltersProps {
  filters: Array<{ label: string; value: string; onRemove: () => void; color?: 'emerald' | 'blue' | 'purple' | 'amber' | 'red' }>;
  onClearAll?: () => void;
}

export function ActiveFilters({ filters, onClearAll }: ActiveFiltersProps) {
  if (filters.length === 0) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
      <span className="text-xs font-medium text-slate-400">Active filters:</span>
      {filters.map((filter, index) => (
        <FilterChip
          key={index}
          label={filter.label}
          value={filter.value}
          onRemove={filter.onRemove}
          color={filter.color}
        />
      ))}
      {onClearAll && (
        <button
          onClick={onClearAll}
          className="ml-auto px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-red-400 transition-colors"
        >
          Clear All
        </button>
      )}
    </div>
  );
}

export default FilterSection;
