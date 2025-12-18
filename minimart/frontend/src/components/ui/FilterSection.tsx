import { ReactNode } from 'react';
import { Filter, X, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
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
    <div className={`bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 rounded-2xl border border-slate-800/60 shadow-lg shadow-black/20 overflow-hidden backdrop-blur-sm ${className}`}>
      {/* Header */}
      <div className="relative flex items-center justify-between p-5 border-b border-slate-800/60 bg-gradient-to-r from-slate-900/50 to-slate-800/30">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-3 text-white hover:text-emerald-400 transition-all duration-200 group flex-1"
        >
          <div className="flex items-center gap-3">
            <div className="relative p-2 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 group-hover:from-emerald-500/20 group-hover:to-emerald-600/10 transition-all duration-200 border border-slate-700/50 group-hover:border-emerald-500/30 shadow-sm">
              <Filter className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-all duration-200" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
                  <span className="text-[8px] text-white font-bold">{activeFilterCount}</span>
                </span>
              )}
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors duration-200">
                  {title}
                </h3>
                {activeFilterCount > 0 && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span className="text-xs font-semibold text-emerald-400">
                      {activeFilterCount}
                    </span>
                  </div>
                )}
              </div>
              {activeFilterCount > 0 && (
                <p className="text-xs text-slate-400 mt-1 font-medium">
                  {activeFilterCount} active filter{activeFilterCount !== 1 ? 's' : ''} applied
                </p>
              )}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {isCollapsed ? (
              <ChevronDown className="w-5 h-5 text-slate-400 group-hover:text-emerald-400 transition-all duration-200" />
            ) : (
              <ChevronUp className="w-5 h-5 text-slate-400 group-hover:text-emerald-400 transition-all duration-200" />
            )}
          </div>
        </button>
        {activeFilterCount > 0 && onClear && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-red-500/20 bg-slate-800/60 hover:border-red-500/40 border border-slate-700/50 rounded-xl transition-all duration-200 backdrop-blur-sm shadow-sm hover:shadow-red-500/10"
          >
            <X className="w-3.5 h-3.5" />
            Clear All
          </button>
        )}
      </div>

      {/* Content */}
      <div
        className={`transition-all duration-200 ease-in-out ${
          isCollapsed ? 'max-h-0 opacity-0' : 'max-h-[2000px] opacity-100'
        }`}
      >
        <div className="p-6 space-y-5 bg-gradient-to-b from-slate-900/50 to-slate-900">
          {children}
        </div>
      </div>
      {/* Global styles for select elements */}
      <style>{`
        select.filter-select {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2394a3b8' d='M6 9L1 4h10z'/%3E%3C/svg%3E") !important;
          background-repeat: no-repeat !important;
          background-position: right 0.75rem center !important;
          background-size: 1em 1em !important;
          padding-right: 2.5rem !important;
          background-color: rgb(30 41 59) !important;
        }
        select.filter-select:focus {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2310b981' d='M6 9L1 4h10z'/%3E%3C/svg%3E") !important;
        }
        select.filter-select option {
          background-color: rgb(30 41 59) !important;
          color: rgb(255 255 255) !important;
        }
      `}</style>
    </div>
  );
}

interface FilterFieldProps {
  label: string;
  children: ReactNode;
  className?: string;
  description?: string;
}

export function FilterField({ label, children, className = '', description }: FilterFieldProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      <div>
        <label className="block text-sm font-semibold text-slate-200 mb-1.5 tracking-wide">
          {label}
        </label>
        {description && (
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        )}
      </div>
      <div className="relative">
        {children}
      </div>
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
    emerald: {
      bg: 'bg-gradient-to-r from-emerald-500/20 to-emerald-600/10',
      text: 'text-emerald-300',
      border: 'border-emerald-500/40',
      hover: 'hover:from-emerald-500/30 hover:to-emerald-600/20',
      remove: 'hover:bg-emerald-500/30',
    },
    blue: {
      bg: 'bg-gradient-to-r from-blue-500/20 to-blue-600/10',
      text: 'text-blue-300',
      border: 'border-blue-500/40',
      hover: 'hover:from-blue-500/30 hover:to-blue-600/20',
      remove: 'hover:bg-blue-500/30',
    },
    purple: {
      bg: 'bg-gradient-to-r from-purple-500/20 to-purple-600/10',
      text: 'text-purple-300',
      border: 'border-purple-500/40',
      hover: 'hover:from-purple-500/30 hover:to-purple-600/20',
      remove: 'hover:bg-purple-500/30',
    },
    amber: {
      bg: 'bg-gradient-to-r from-amber-500/20 to-amber-600/10',
      text: 'text-amber-300',
      border: 'border-amber-500/40',
      hover: 'hover:from-amber-500/30 hover:to-amber-600/20',
      remove: 'hover:bg-amber-500/30',
    },
    red: {
      bg: 'bg-gradient-to-r from-red-500/20 to-red-600/10',
      text: 'text-red-300',
      border: 'border-red-500/40',
      hover: 'hover:from-red-500/30 hover:to-red-600/20',
      remove: 'hover:bg-red-500/30',
    },
  };

  const colors = colorClasses[color];

  return (
    <span className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border backdrop-blur-sm shadow-sm transition-all duration-200 ${colors.bg} ${colors.text} ${colors.border} ${colors.hover}`}>
      <span className="font-semibold">{label}:</span>
      <span className="font-bold text-white/90">{value}</span>
      <button
        onClick={onRemove}
        className={`ml-0.5 p-0.5 rounded-md transition-all duration-200 ${colors.remove} group`}
        title="Remove filter"
      >
        <X className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform duration-200" />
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
    <div className="relative flex items-start gap-3 flex-wrap p-4 bg-gradient-to-br from-slate-800/60 via-slate-800/40 to-slate-900/60 rounded-xl border border-slate-700/60 backdrop-blur-sm shadow-inner">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-600/50 to-transparent"></div>
      <div className="flex items-center gap-2 min-w-[120px]">
        <div className="p-1.5 rounded-lg bg-slate-900/50 border border-slate-700/50">
          <Filter className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Active:</span>
      </div>
      <div className="flex items-center gap-2 flex-wrap flex-1">
        {filters.map((filter, index) => (
          <FilterChip
            key={index}
            label={filter.label}
            value={filter.value}
            onRemove={filter.onRemove}
            color={filter.color}
          />
        ))}
      </div>
      {onClearAll && (
        <button
          onClick={onClearAll}
          className="ml-auto px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-red-500/20 bg-slate-900/50 border border-slate-700/50 hover:border-red-500/40 rounded-lg transition-all duration-200 backdrop-blur-sm shadow-sm hover:shadow-red-500/10"
        >
          Clear All
        </button>
      )}
    </div>
  );
}

// Utility function for consistent input/select styling
export const filterInputClass = "w-full px-4 py-3 bg-gradient-to-br from-slate-800 via-slate-800 to-slate-900 border border-slate-700/60 rounded-xl text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 hover:border-slate-600 transition-all duration-200 backdrop-blur-sm shadow-sm min-h-[44px]";

export const filterSelectClass = "w-full px-4 py-3 bg-gradient-to-br from-slate-800 via-slate-800 to-slate-900 border border-slate-700/60 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 hover:border-slate-600 transition-all duration-200 backdrop-blur-sm shadow-sm min-h-[44px] cursor-pointer appearance-none filter-select [&>option]:bg-slate-800 [&>option]:text-white [&>option]:hover:bg-slate-700";

export default FilterSection;
