import { useCallback, useMemo, useRef, useEffect, useState, memo } from 'react';
import { FixedSizeGrid as Grid, GridChildComponentProps } from 'react-window';
import { Package } from 'lucide-react';
import { Item, Category } from '../types';
import POSItemCard from './POSItemCard';

interface POSItemGridProps {
  items: Item[];
  categories: Category[];
  onAddItem: (item: Item) => void;
  isLoading?: boolean;
  getItemQtyInCart?: (itemId: string) => number;
}

// Constants for grid layout
const ITEM_HEIGHT = 200; // Card height + gap
const ITEM_MIN_WIDTH_MOBILE = 140; // Smaller for mobile
const ITEM_MIN_WIDTH = 220; // Desktop
const GAP = 12; // Reduced gap for mobile

// Item data passed to each cell
interface ItemData {
  items: Item[];
  columnCount: number;
  onAddItem: (item: Item) => void;
  getCategoryName: (categoryId: Category | string) => string;
  getItemQtyInCart: (itemId: string) => number;
}

// Memoized cell renderer
const Cell = memo(function Cell({
  columnIndex,
  rowIndex,
  style,
  data,
}: GridChildComponentProps<ItemData>) {
  const { items, columnCount, onAddItem, getCategoryName, getItemQtyInCart } = data;
  const itemIndex = rowIndex * columnCount + columnIndex;
  
  if (itemIndex >= items.length) {
    return null;
  }

  const item = items[itemIndex];

  return (
    <div
      style={{
        ...style,
        left: Number(style.left) + GAP,
        top: Number(style.top) + GAP,
        width: Number(style.width) - GAP,
        height: Number(style.height) - GAP,
      }}
    >
      <POSItemCard
        item={item}
        categoryName={getCategoryName(item.categoryId)}
        onAddItem={onAddItem}
        qtyInCart={getItemQtyInCart(item._id)}
      />
    </div>
  );
});

export function POSItemGrid({ 
  items, 
  categories, 
  onAddItem, 
  isLoading,
  getItemQtyInCart = () => 0,
}: POSItemGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Handle resize - always keep container mounted
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateDimensions = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDimensions({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    // Initial measurement
    updateDimensions();
    
    const resizeObserver = new ResizeObserver(updateDimensions);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Calculate responsive columns based on screen width
  const columnCount = useMemo(() => {
    if (dimensions.width === 0) return 1;
    const availableWidth = dimensions.width - GAP * 2;
    
    // Mobile-first responsive breakpoints
    if (dimensions.width < 400) {
      // 2 columns on very small screens
      return 2;
    } else if (dimensions.width < 768) {
      // 3 columns on small tablets
      return 3;
    } else if (dimensions.width < 1024) {
      // 4 columns on tablets
      return 4;
    } else {
      // 5+ columns on desktop (dynamic based on width)
      const minWidth = ITEM_MIN_WIDTH + GAP;
      return Math.max(5, Math.floor(availableWidth / minWidth));
    }
  }, [dimensions.width]);

  const columnWidth = useMemo(() => {
    if (dimensions.width === 0) return ITEM_MIN_WIDTH;
    const availableWidth = dimensions.width - GAP * 2;
    return availableWidth / columnCount;
  }, [dimensions.width, columnCount]);

  const rowCount = useMemo(() => {
    return Math.ceil(items.length / columnCount);
  }, [items.length, columnCount]);

  // Memoized category lookup
  const getCategoryName = useCallback((categoryId: Category | string): string => {
    if (typeof categoryId === 'object' && categoryId.name) {
      return categoryId.name;
    }
    const category = categories.find((c) => c._id === categoryId);
    return category?.name || 'Unknown';
  }, [categories]);

  // Memoized item data for grid
  const itemData = useMemo((): ItemData => ({
    items,
    columnCount,
    onAddItem,
    getCategoryName,
    getItemQtyInCart,
  }), [items, columnCount, onAddItem, getCategoryName, getItemQtyInCart]);

  // Determine what to render inside the container
  const renderContent = () => {
    // Loading state
    if (isLoading) {
      return (
        <div className="flex-1 flex items-center justify-center h-full">
          <div className="flex flex-col items-center text-slate-400">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-sm">Loading items...</p>
          </div>
        </div>
      );
    }

    // Empty state
    if (items.length === 0) {
      return (
        <div className="flex-1 flex items-center justify-center h-full">
          <div className="flex flex-col items-center text-slate-500">
            <Package className="w-14 h-14 mb-3 opacity-40" />
            <p className="text-base font-medium text-slate-400">No items found</p>
            <p className="text-sm">Try a different category or search</p>
          </div>
        </div>
      );
    }

    // Waiting for dimensions
    if (dimensions.width === 0 || dimensions.height === 0) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }

    // Render the grid
    return (
      <Grid
        columnCount={columnCount}
        columnWidth={columnWidth}
        height={dimensions.height}
        rowCount={rowCount}
        rowHeight={ITEM_HEIGHT}
        width={dimensions.width}
        itemData={itemData}
        overscanRowCount={2}
        className="scrollbar-thin scrollbar-track-slate-900 scrollbar-thumb-slate-700"
        style={{ padding: GAP }}
      >
        {Cell}
      </Grid>
    );
  };

  // Always render the container so ref is stable
  return (
    <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden">
      {renderContent()}
    </div>
  );
}

export default POSItemGrid;
