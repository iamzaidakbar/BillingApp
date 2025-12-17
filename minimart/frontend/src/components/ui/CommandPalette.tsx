import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, Bed, Calendar, ShoppingBag, FileText, BarChart3, Package, ShoppingCart, X, ArrowRight, Clock, Star, StarOff, Filter } from 'lucide-react';
import { hotel, minimart } from '../../lib/api';
import { Loader } from './Loader';

interface SearchResult {
  id: string;
  type: 'page' | 'customer' | 'booking' | 'room' | 'purchase';
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  keywords?: string[];
  category?: string;
}

type CommandHistory = {
  id: string;
  timestamp: number;
  count: number;
};

type FavoriteCommands = string[];

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [commandHistory, setCommandHistory] = useState<CommandHistory[]>([]);
  const [favoriteCommands, setFavoriteCommands] = useState<FavoriteCommands>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Global keyboard shortcut handler (Ctrl+K / Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Ctrl+K (Windows/Linux) or Cmd+K (Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (!isOpen) {
          // Open command palette - this will be handled by parent component
          // For now, we'll just prevent default
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Load command history and favorites from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedHistory = localStorage.getItem('commandHistory');
      const storedFavorites = localStorage.getItem('favoriteCommands');
      
      if (storedHistory) {
        try {
          setCommandHistory(JSON.parse(storedHistory));
        } catch (e) {
          console.error('Failed to parse command history:', e);
        }
      }
      
      if (storedFavorites) {
        try {
          setFavoriteCommands(JSON.parse(storedFavorites));
        } catch (e) {
          console.error('Failed to parse favorite commands:', e);
        }
      }
    }
  }, []);

  // Pages/routes that can be navigated to
  const pages: SearchResult[] = [
    {
      id: 'dashboard',
      type: 'page',
      title: 'Dashboard',
      icon: BarChart3,
      action: () => {
        trackCommand('dashboard');
        navigate('/admin');
        onClose();
      },
      keywords: ['home', 'main', 'overview'],
      category: 'Navigation',
    },
    {
      id: 'pos',
      type: 'page',
      title: 'POS',
      icon: ShoppingCart,
      action: () => {
        trackCommand('pos');
        navigate('/admin/pos');
        onClose();
      },
      keywords: ['point of sale', 'sales', 'checkout'],
      category: 'MiniMart',
    },
    {
      id: 'customers',
      type: 'page',
      title: 'Customers',
      icon: Users,
      action: () => {
        trackCommand('customers');
        navigate('/admin/hotel/customers');
        onClose();
      },
      keywords: ['guests', 'clients'],
      category: 'Hotel',
    },
    {
      id: 'bookings',
      type: 'page',
      title: 'Bookings',
      icon: Calendar,
      action: () => {
        trackCommand('bookings');
        navigate('/admin/hotel/bookings');
        onClose();
      },
      keywords: ['reservations', 'stays'],
      category: 'Hotel',
    },
    {
      id: 'rooms',
      type: 'page',
      title: 'Rooms',
      icon: Bed,
      action: () => {
        trackCommand('rooms');
        navigate('/admin/hotel/rooms');
        onClose();
      },
      keywords: ['room management'],
      category: 'Hotel',
    },
    {
      id: 'checkin',
      type: 'page',
      title: 'Check-In',
      icon: ArrowRight,
      action: () => {
        trackCommand('checkin');
        navigate('/admin/hotel/checkin');
        onClose();
      },
      keywords: ['check in', 'arrival'],
      category: 'Hotel',
    },
    {
      id: 'checkout',
      type: 'page',
      title: 'Check-Out',
      icon: ArrowRight,
      action: () => {
        trackCommand('checkout');
        navigate('/admin/hotel/checkout');
        onClose();
      },
      keywords: ['check out', 'departure'],
      category: 'Hotel',
    },
    {
      id: 'purchases',
      type: 'page',
      title: 'Purchases',
      icon: ShoppingBag,
      action: () => {
        trackCommand('purchases');
        navigate('/admin/minimart/purchases');
        onClose();
      },
      keywords: ['sales', 'transactions'],
      category: 'MiniMart',
    },
    {
      id: 'invoices',
      type: 'page',
      title: 'Invoices',
      icon: FileText,
      action: () => {
        trackCommand('invoices');
        navigate('/admin/invoices');
        onClose();
      },
      keywords: ['bills', 'receipts'],
      category: 'MiniMart',
    },
    {
      id: 'items',
      type: 'page',
      title: 'Inventory',
      icon: Package,
      action: () => {
        trackCommand('items');
        navigate('/admin/items');
        onClose();
      },
      keywords: ['products', 'stock'],
      category: 'MiniMart',
    },
    {
      id: 'reports',
      type: 'page',
      title: 'Sales Reports',
      icon: BarChart3,
      action: () => {
        trackCommand('reports');
        navigate('/admin/reports');
        onClose();
      },
      keywords: ['analytics', 'statistics'],
      category: 'Reports',
    },
    {
      id: 'hotel-reports',
      type: 'page',
      title: 'Hotel Reports',
      icon: BarChart3,
      action: () => {
        trackCommand('hotel-reports');
        navigate('/admin/hotel/reports');
        onClose();
      },
      keywords: ['hotel analytics', 'stay reports'],
      category: 'Reports',
    },
  ];

  // Track command usage
  const trackCommand = useCallback((commandId: string) => {
    if (typeof window === 'undefined') return;
    
    setCommandHistory((prev) => {
      const existing = prev.find((h) => h.id === commandId);
      const updated = existing
        ? prev.map((h) =>
            h.id === commandId
              ? { ...h, count: h.count + 1, timestamp: Date.now() }
              : h
          )
        : [...prev, { id: commandId, timestamp: Date.now(), count: 1 }];
      
      // Sort by count (desc) and timestamp (desc), keep top 10
      const sorted = updated
        .sort((a, b) => {
          if (b.count !== a.count) return b.count - a.count;
          return b.timestamp - a.timestamp;
        })
        .slice(0, 10);
      
      localStorage.setItem('commandHistory', JSON.stringify(sorted));
      return sorted;
    });
  }, []);

  // Toggle favorite command
  const toggleFavorite = useCallback((commandId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    
    setFavoriteCommands((prev) => {
      const isFavorite = prev.includes(commandId);
      const updated = isFavorite
        ? prev.filter((id) => id !== commandId)
        : [...prev, commandId];
      
      localStorage.setItem('favoriteCommands', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Get recent commands
  const getRecentCommands = useCallback((): SearchResult[] => {
    const recentIds = commandHistory
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5)
      .map((h) => h.id);
    
    return pages.filter((page) => recentIds.includes(page.id))
      .sort((a, b) => {
        const aIndex = recentIds.indexOf(a.id);
        const bIndex = recentIds.indexOf(b.id);
        return aIndex - bIndex;
      });
  }, [commandHistory]);

  // Get favorite commands
  const getFavoriteCommands = useCallback((): SearchResult[] => {
    return pages.filter((page) => favoriteCommands.includes(page.id));
  }, [favoriteCommands]);

  // Get all unique categories - memoize to avoid recalculation
  const categories = useMemo(() => {
    return Array.from(new Set(pages.map((p) => p.category).filter((cat): cat is string => Boolean(cat))));
  }, []);

  // Search function
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      // Show favorites first, then recent, then all pages
      const favorites = getFavoriteCommands();
      const recent = getRecentCommands().filter((cmd) => !favorites.some((f) => f.id === cmd.id));
      const otherPages = pages.filter(
        (p) => !favorites.some((f) => f.id === p.id) && !recent.some((r) => r.id === p.id)
      );
      
      let combined: SearchResult[] = [];
      if (favorites.length > 0) {
        combined.push(...favorites);
      }
      if (recent.length > 0) {
        combined.push(...recent);
      }
      combined.push(...otherPages);
      
      // Filter by category if active (only for page types)
      const filtered = activeCategory
        ? combined.filter((r) => r.type === 'page' && r.category === activeCategory)
        : combined;
      
      setResults(filtered);
      setLoading(false);
      return;
    }

    setLoading(true);
    const queryLower = searchQuery.toLowerCase();
    const matchedResults: SearchResult[] = [];

    // Filter pages
    const matchedPages = pages.filter(
      (page) =>
        page.title.toLowerCase().includes(queryLower) ||
        page.keywords?.some((kw) => kw.toLowerCase().includes(queryLower))
    );
    matchedResults.push(...matchedPages);

    try {
      // Search customers
      try {
        const hotelCustomers = await hotel.customers.list();
        const minimartCustomers = await minimart.customers.list();
        const allCustomers = [...hotelCustomers, ...minimartCustomers];

        allCustomers
          .filter(
            (customer) =>
              customer.fullName.toLowerCase().includes(queryLower) ||
              customer.phone.includes(queryLower) ||
              (customer.email && customer.email.toLowerCase().includes(queryLower))
          )
          .slice(0, 5)
          .forEach((customer) => {
            // Add customer detail page result
            matchedResults.push({
              id: `customer-${customer._id}`,
              type: 'customer',
              title: customer.fullName,
              subtitle: customer.phone,
              icon: Users,
              action: () => {
                navigate(`/admin/hotel/customers/${customer._id}`);
                onClose();
              },
            });
            // Add "View Bookings" option for this customer
            matchedResults.push({
              id: `customer-bookings-${customer._id}`,
              type: 'booking',
              title: `${customer.fullName} - View Bookings`,
              subtitle: `View all bookings for ${customer.fullName}`,
              icon: Calendar,
              action: () => {
                navigate(`/admin/hotel/bookings?customerId=${customer._id}`);
                onClose();
              },
            });
          });
      } catch (error) {
        console.error('Failed to search customers:', error);
      }

      // Search bookings
      try {
        const bookings = await hotel.bookings.getAll();
        bookings
          .filter((booking) => {
            const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
            const customerName = customer?.fullName?.toLowerCase() || '';
            const bookingId = booking._id.toLowerCase();
            return customerName.includes(queryLower) || bookingId.includes(queryLower);
          })
          .slice(0, 5)
          .forEach((booking) => {
            const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
            const room = typeof booking.roomId === 'object' ? booking.roomId : null;
            matchedResults.push({
              id: `booking-${booking._id}`,
              type: 'booking',
              title: `Booking ${booking._id.slice(-8)}`,
              subtitle: `${customer?.fullName || 'Unknown'} - Room ${room?.roomNumber || 'N/A'}`,
              icon: Calendar,
              action: () => {
                navigate(`/admin/hotel/bookings?bookingId=${booking._id}`);
                onClose();
              },
            });
          });
      } catch (error) {
        console.error('Failed to search bookings:', error);
      }

      // Search rooms
      try {
        const rooms = await hotel.rooms.listWithOccupants();
        rooms
          .filter(
            (room) =>
              room.roomNumber.toLowerCase().includes(queryLower) ||
              room.type.toLowerCase().includes(queryLower)
          )
          .slice(0, 5)
          .forEach((room) => {
            matchedResults.push({
              id: `room-${room._id}`,
              type: 'room',
              title: `Room ${room.roomNumber}`,
              subtitle: `${room.type} - ₹${room.pricePerNight}/night`,
              icon: Bed,
              action: () => {
                navigate('/admin/hotel/rooms');
                onClose();
              },
            });
          });
      } catch (error) {
        console.error('Failed to search rooms:', error);
      }

      // Search purchases
      try {
        const purchases = await minimart.purchases.getAll();
        purchases
          .filter(
            (purchase) =>
              purchase.customerName?.toLowerCase().includes(queryLower) ||
              purchase.invoiceNumber?.toLowerCase().includes(queryLower) ||
              purchase._id.toLowerCase().includes(queryLower)
          )
          .slice(0, 5)
          .forEach((purchase) => {
            matchedResults.push({
              id: `purchase-${purchase._id}`,
              type: 'purchase',
              title: `Purchase ${purchase.invoiceNumber}`,
              subtitle: `${purchase.customerName || 'Unknown'} - ₹${purchase.totalAmount.toLocaleString()}`,
              icon: ShoppingBag,
              action: () => {
                navigate('/admin/minimart/purchases');
                onClose();
              },
            });
          });
      } catch (error) {
        console.error('Failed to search purchases:', error);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
      // Filter by category if active (only for page types when searching)
      const filtered = activeCategory
        ? matchedResults.filter((r) => r.type === 'page' ? r.category === activeCategory : true)
        : matchedResults;
      setResults(filtered);
      setSelectedIndex(0);
    }
  }, [navigate, onClose, activeCategory]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, performSearch]);

  // Re-run search when category filter changes
  useEffect(() => {
    performSearch(query);
  }, [activeCategory, performSearch, query]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        const result = results[selectedIndex];
        if (result.type === 'page') {
          trackCommand(result.id);
        }
        result.action();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab' && !e.shiftKey) {
        // Cycle through categories
        e.preventDefault();
        if (categories.length > 0) {
          const currentIndex = activeCategory ? categories.indexOf(activeCategory) : -1;
          const nextIndex = (currentIndex + 1) % (categories.length + 1);
          setActiveCategory(nextIndex === categories.length ? null : (categories[nextIndex] || null));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, onClose, activeCategory, categories, trackCommand]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      setQuery('');
      setActiveCategory(null);
      // Will be set by performSearch when query is empty
      const favorites = getFavoriteCommands();
      const recent = getRecentCommands().filter((cmd) => !favorites.some((f) => f.id === cmd.id));
      const otherPages = pages.filter(
        (p) => !favorites.some((f) => f.id === p.id) && !recent.some((r) => r.id === p.id)
      );
      setResults([...favorites, ...recent, ...otherPages]);
      setSelectedIndex(0);
    }
  }, [isOpen, getFavoriteCommands, getRecentCommands]);

  // Scroll selected item into view
  useEffect(() => {
    if (resultsRef.current) {
      const selectedElement = resultsRef.current.children[selectedIndex] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  const getTypeLabel = (type: SearchResult['type']) => {
    switch (type) {
      case 'page':
        return 'Page';
      case 'customer':
        return 'Customer';
      case 'booking':
        return 'Booking';
      case 'room':
        return 'Room';
      case 'purchase':
        return 'Purchase';
      default:
        return '';
    }
  };

  const getTypeColor = (type: SearchResult['type']) => {
    switch (type) {
      case 'page':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'customer':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'booking':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'room':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'purchase':
        return 'bg-teal-500/20 text-teal-400 border-teal-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  // Get icon color class based on type and category
  const getIconColorClass = (type: SearchResult['type'], category?: string) => {
    if (category) {
      switch (category) {
        case 'Navigation':
          return 'text-blue-400';
        case 'MiniMart':
          return 'text-emerald-400';
        case 'Hotel':
          return 'text-purple-400';
        case 'Reports':
          return 'text-amber-400';
        default:
          return 'text-slate-400';
      }
    }
    
    switch (type) {
      case 'page':
        return 'text-blue-400';
      case 'customer':
        return 'text-emerald-400';
      case 'booking':
        return 'text-purple-400';
      case 'room':
        return 'text-amber-400';
      case 'purchase':
        return 'text-indigo-400';
      default:
        return 'text-slate-400';
    }
  };

  // Render a single result item
  const renderResult = (result: SearchResult, _index: number, isSelected: boolean) => {
    const Icon = result.icon;
    const isFavorite = favoriteCommands.includes(result.id);
    const commandHistoryEntry = commandHistory.find((h) => h.id === result.id);
    const useCount = commandHistoryEntry?.count || 0;
    const iconColorClass = getIconColorClass(result.type, result.category);

    return (
      <button
        key={result.id}
        onClick={result.action}
        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors group ${
          isSelected
            ? 'bg-slate-800/80 text-white'
            : 'hover:bg-slate-800/50 text-slate-300'
        }`}
      >
        <div className={`p-2 rounded-lg ${isSelected ? 'bg-slate-700' : 'bg-slate-800'}`}>
          <Icon className={`w-5 h-5 ${iconColorClass}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="font-medium text-sm truncate">{result.title}</p>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium border flex-shrink-0 ${getTypeColor(
                result.type
              )}`}
            >
              {getTypeLabel(result.type)}
            </span>
            {result.category && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-700/50 text-slate-400 border border-slate-600/50 flex-shrink-0">
                {result.category}
              </span>
            )}
          </div>
          {result.subtitle && (
            <p className="text-xs text-slate-500 truncate">{result.subtitle}</p>
          )}
          {useCount > 0 && !query.trim() && (
            <p className="text-[10px] text-slate-600 mt-0.5">
              Used {useCount} time{useCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Favorite Toggle - only for page types */}
          {result.type === 'page' && (
            <button
              onClick={(e) => toggleFavorite(result.id, e)}
              className={`p-1.5 rounded-lg transition-colors ${
                isFavorite
                  ? 'text-yellow-400 hover:bg-slate-700'
                  : 'text-slate-500 hover:text-yellow-400 hover:bg-slate-700 opacity-0 group-hover:opacity-100'
              }`}
              title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              {isFavorite ? (
                <Star className="w-4 h-4 fill-current" />
              ) : (
                <StarOff className="w-4 h-4" />
              )}
            </button>
          )}
          {isSelected && (
            <ArrowRight className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      className="fixed h-[100vh] inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-start justify-center pt-[10vh] px-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-slate-800">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveCategory(null); // Clear category filter when typing
            }}
            placeholder="Search pages, customers, bookings, rooms, purchases..."
            className="flex-1 bg-transparent text-white placeholder-slate-500 focus:outline-none text-lg"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filters */}
        {!query.trim() && categories.length > 0 && (
          <div className="px-4 py-2 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
            <Filter className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                activeCategory === null
                  ? 'bg-slate-700 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category || null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeCategory === category
                    ? 'bg-slate-700 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div
          ref={resultsRef}
          className="max-h-[60vh] overflow-y-auto"
        >
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader size="sm" text="Searching..." />
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4">
              <Search className="w-12 h-12 text-slate-600 mb-3" />
              <p className="text-slate-400 font-medium">No results found</p>
              <p className="text-sm text-slate-500 mt-1">Try a different search term</p>
            </div>
          ) : (
            <div className="py-2">
              {(() => {
                // Group results by section when query is empty
                if (!query.trim()) {
                  const favorites = results.filter((r) => favoriteCommands.includes(r.id));
                  const recent = results.filter(
                    (r) =>
                      !favoriteCommands.includes(r.id) &&
                      commandHistory.some((h) => h.id === r.id)
                  );
                  const other = results.filter(
                    (r) =>
                      !favoriteCommands.includes(r.id) &&
                      !commandHistory.some((h) => h.id === r.id)
                  );

                  return (
                    <>
                      {favorites.length > 0 && (
                        <div className="px-4 py-2">
                          <div className="flex items-center gap-2 mb-2">
                            <Star className="w-3.5 h-3.5 text-yellow-400 fill-current" />
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                              Favorites
                            </p>
                          </div>
                          {favorites.map((result) => {
                            const globalIndex = results.indexOf(result);
                            return renderResult(result, globalIndex, globalIndex === selectedIndex);
                          })}
                        </div>
                      )}
                      {recent.length > 0 && (
                        <div className="px-4 py-2">
                          <div className="flex items-center gap-2 mb-2">
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                              Recent
                            </p>
                          </div>
                          {recent.map((result) => {
                            const globalIndex = results.indexOf(result);
                            return renderResult(result, globalIndex, globalIndex === selectedIndex);
                          })}
                        </div>
                      )}
                      {other.length > 0 && (
                        <div className="px-4 py-2">
                          {other.map((result) => {
                            const globalIndex = results.indexOf(result);
                            return renderResult(result, globalIndex, globalIndex === selectedIndex);
                          })}
                        </div>
                      )}
                    </>
                  );
                }

                // Regular search results
                return results.map((result, index) => renderResult(result, index, index === selectedIndex));
              })()}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px]">↑↓</kbd>
                <span>Navigate</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px]">↵</kbd>
                <span>Select</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px]">Esc</kbd>
                <span>Close</span>
              </span>
            </div>
            <span>{results.length} result{results.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
