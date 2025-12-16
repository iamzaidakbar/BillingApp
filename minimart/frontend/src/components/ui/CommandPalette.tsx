import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, Bed, Calendar, ShoppingBag, FileText, BarChart3, Package, ShoppingCart, X, ArrowRight } from 'lucide-react';
import { hotel, minimart } from '../../lib/api';

interface SearchResult {
  id: string;
  type: 'page' | 'customer' | 'booking' | 'room' | 'purchase';
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  keywords?: string[];
}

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

  // Pages/routes that can be navigated to
  const pages: SearchResult[] = [
    {
      id: 'dashboard',
      type: 'page',
      title: 'Dashboard',
      icon: BarChart3,
      action: () => navigate('/admin'),
      keywords: ['home', 'main', 'overview'],
    },
    {
      id: 'pos',
      type: 'page',
      title: 'POS',
      icon: ShoppingCart,
      action: () => navigate('/admin/pos'),
      keywords: ['point of sale', 'sales', 'checkout'],
    },
    {
      id: 'customers',
      type: 'page',
      title: 'Customers',
      icon: Users,
      action: () => navigate('/admin/hotel/customers'),
      keywords: ['guests', 'clients'],
    },
    {
      id: 'bookings',
      type: 'page',
      title: 'Bookings',
      icon: Calendar,
      action: () => navigate('/admin/hotel/bookings'),
      keywords: ['reservations', 'stays'],
    },
    {
      id: 'rooms',
      type: 'page',
      title: 'Rooms',
      icon: Bed,
      action: () => navigate('/admin/hotel/rooms'),
      keywords: ['room management'],
    },
    {
      id: 'checkin',
      type: 'page',
      title: 'Check-In',
      icon: ArrowRight,
      action: () => navigate('/admin/hotel/checkin'),
      keywords: ['check in', 'arrival'],
    },
    {
      id: 'checkout',
      type: 'page',
      title: 'Check-Out',
      icon: ArrowRight,
      action: () => navigate('/admin/hotel/checkout'),
      keywords: ['check out', 'departure'],
    },
    {
      id: 'purchases',
      type: 'page',
      title: 'Purchases',
      icon: ShoppingBag,
      action: () => navigate('/admin/minimart/purchases'),
      keywords: ['sales', 'transactions'],
    },
    {
      id: 'invoices',
      type: 'page',
      title: 'Invoices',
      icon: FileText,
      action: () => navigate('/admin/invoices'),
      keywords: ['bills', 'receipts'],
    },
    {
      id: 'items',
      type: 'page',
      title: 'Inventory',
      icon: Package,
      action: () => navigate('/admin/items'),
      keywords: ['products', 'stock'],
    },
    {
      id: 'reports',
      type: 'page',
      title: 'Sales Reports',
      icon: BarChart3,
      action: () => navigate('/admin/reports'),
      keywords: ['analytics', 'statistics'],
    },
    {
      id: 'hotel-reports',
      type: 'page',
      title: 'Hotel Reports',
      icon: BarChart3,
      action: () => navigate('/admin/hotel/reports'),
      keywords: ['hotel analytics', 'stay reports'],
    },
  ];

  // Search function
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults(pages);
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
                navigate('/admin/hotel/bookings');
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
      setResults(matchedResults);
      setSelectedIndex(0);
    }
  }, [navigate, onClose]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, performSearch]);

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
        results[selectedIndex].action();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, onClose]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      setQuery('');
      setResults(pages);
      setSelectedIndex(0);
    }
  }, [isOpen]);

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
            onChange={(e) => setQuery(e.target.value)}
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

        {/* Results */}
        <div
          ref={resultsRef}
          className="max-h-[60vh] overflow-y-auto"
        >
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-slate-400">Searching...</p>
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4">
              <Search className="w-12 h-12 text-slate-600 mb-3" />
              <p className="text-slate-400 font-medium">No results found</p>
              <p className="text-sm text-slate-500 mt-1">Try a different search term</p>
            </div>
          ) : (
            <div className="py-2">
              {results.map((result, index) => {
                const Icon = result.icon;
                const isSelected = index === selectedIndex;
                return (
                  <button
                    key={result.id}
                    onClick={result.action}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-slate-800/80 text-white'
                        : 'hover:bg-slate-800/50 text-slate-300'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${isSelected ? 'bg-slate-700' : 'bg-slate-800'}`}>
                      <Icon className="w-5 h-5" />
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
                      </div>
                      {result.subtitle && (
                        <p className="text-xs text-slate-500 truncate">{result.subtitle}</p>
                      )}
                    </div>
                    {isSelected && (
                      <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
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
