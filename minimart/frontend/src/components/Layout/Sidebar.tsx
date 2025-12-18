import { NavLink, useLocation } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  FolderTree,
  Package,
  ShoppingCart,
  ShoppingBag,
  BarChart3,
  Store,
  Receipt,
  Users,
  Bed,
  LogIn,
  LogOut,
  Calendar,
  Star,
  QrCode,
  FileCheck,
  Shield,
  FileText,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';
import { favorites } from '../../lib/api';
import showToast from '../../lib/toast';
import { useRole } from '../../hooks/useRole';

interface SidebarItem {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

const minimartItems: SidebarItem[] = [
  { to: '/admin/pos', icon: ShoppingCart, label: 'POS' },
  { to: '/admin/items', icon: Package, label: 'Inventory' },
  { to: '/admin/categories', icon: FolderTree, label: 'Categories' },
  { to: '/admin/minimart/purchases', icon: ShoppingBag, label: 'Purchases' },
  { to: '/admin/invoices', icon: FileCheck, label: 'Invoices' },
  { to: '/admin/reports', icon: BarChart3, label: 'Sales Reports' },
];

const hotelItems: SidebarItem[] = [
  { to: '/admin/hotel/customers', icon: Users, label: 'Customers' },
  { to: '/admin/hotel/rooms', icon: Bed, label: 'Rooms' },
  { to: '/admin/hotel/checkin', icon: LogIn, label: 'Check-In' },
  { to: '/admin/hotel/checkout', icon: LogOut, label: 'Check-Out' },
  { to: '/admin/hotel/bookings', icon: Calendar, label: 'Bookings' },
  { to: '/admin/hotel/silent-checkin/requests', icon: QrCode, label: 'Silent Check-In' },
  { to: '/admin/hotel/reports/stays', icon: Receipt, label: 'Stay Reports' },
  { to: '/admin/hotel/reports', icon: BarChart3, label: 'Hotel Reports' },
  { to: '/admin/hotel/analytics-v2', icon: BarChart3, label: 'Analytics V2' },
];

const staffItems: SidebarItem[] = [
  { to: '/admin/staff', icon: Shield, label: 'Staff Management' },
  { to: '/admin/audit-trail', icon: FileText, label: 'Audit Trail' },
];

// Combine all items for easy access
const allItems: SidebarItem[] = [...minimartItems, ...hotelItems, ...staffItems];

type SectionKey = 'favorites' | 'minimart' | 'hotel' | 'staff';

interface SectionState {
  favorites: boolean;
  minimart: boolean;
  hotel: boolean;
  staff: boolean;
}

const STORAGE_KEY = 'sidebar-sections-state';
const DEFAULT_STATE: SectionState = {
  favorites: true,
  minimart: true,
  hotel: true,
  staff: true,
};

// Helper function to load section states from localStorage
const loadSectionStates = (): SectionState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Merge with default to ensure all keys exist
      return { ...DEFAULT_STATE, ...parsed };
    }
  } catch (error) {
    console.error('Failed to load sidebar section states:', error);
  }
  return DEFAULT_STATE;
};

export function Sidebar() {
  const { isAdmin } = useRole();
  const { isCollapsed, setHovered, isMobileOpen, isMobile, toggleSidebar, openOnHover, sidebarRef } = useSidebar();
  const location = useLocation();
  const [userFavorites, setUserFavorites] = useState<string[]>([]);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  
  // Initialize state from localStorage using lazy initializer
  const [sectionStates, setSectionStates] = useState<SectionState>(() => loadSectionStates());

  // Save section states to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sectionStates));
    } catch (error) {
      console.error('Failed to save sidebar section states:', error);
    }
  }, [sectionStates]);

  // Toggle section collapsed state
  const toggleSection = (section: SectionKey) => {
    setSectionStates((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Fetch favorites on mount
  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    try {
      const favs = await favorites.get();
      setUserFavorites(favs);
    } catch (error) {
      console.error('Failed to fetch favorites:', error);
    }
  };

  const toggleFavorite = useCallback(
    async (routeId: string, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Prevent favoriting dashboard
      if (routeId === '/admin' || routeId === '/admin/') {
        return;
      }

      const isFavorite = userFavorites.includes(routeId);
      const previousFavorites = [...userFavorites];

      // Optimistic update
      if (isFavorite) {
        setUserFavorites(userFavorites.filter((fav) => fav !== routeId));
      } else {
        setUserFavorites([...userFavorites, routeId]);
      }

      try {
        if (isFavorite) {
          await favorites.remove(routeId);
          showToast.success('Removed from favorites');
        } else {
          await favorites.add(routeId);
          showToast.success('Added to favorites');
        }
      } catch (error) {
        // Revert on error
        setUserFavorites(previousFavorites);
        console.error('Failed to toggle favorite:', error);
        showToast.error('Failed to update favorite');
      }
    },
    [userFavorites]
  );

  // Get favorite items
  const favoriteItems = allItems.filter((item) => userFavorites.includes(item.to));

  // Get non-favorite items (excluding favorites)
  const nonFavoriteMinimartItems = minimartItems.filter((item) => !userFavorites.includes(item.to));
  const nonFavoriteHotelItems = hotelItems.filter((item) => !userFavorites.includes(item.to));
  const nonFavoriteStaffItems = staffItems.filter((item) => !userFavorites.includes(item.to));

  // Render a sidebar item with favorite star
  const renderSidebarItem = (
    item: SidebarItem,
    isActive: boolean,
    isFavorite: boolean,
    showStar: boolean = true
  ) => {
    const Icon = item.icon;
    return (
      <div
        key={item.to}
        className="group relative"
        onMouseEnter={() => setHoveredItem(item.to)}
        onMouseLeave={() => setHoveredItem(null)}
      >
        <NavLink
          to={item.to}
          title={isCollapsed ? item.label : undefined}
          onClick={isMobile ? toggleSidebar : undefined}
          className={`flex items-center rounded-xl text-sm font-medium transition-all duration-200 min-h-[44px] ${
            isCollapsed ? 'px-0 py-3 justify-center' : 'px-4 py-3 ml-2 gap-3'
          } ${
            isActive
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Icon className="w-5 h-5 flex-shrink-0" />
          <span
            className={`whitespace-nowrap overflow-hidden transition-all duration-300 ${
              isCollapsed ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100'
            }`}
          >
            {item.label}
          </span>
        </NavLink>
        {/* Favorite Star */}
        {showStar && !isCollapsed && (
          <button
            onClick={(e) => toggleFavorite(item.to, e)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleFavorite(item.to, e as any);
              }
            }}
            className={`absolute right-3 inset-y-0 flex items-center transition-opacity duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-slate-900 rounded ${
              hoveredItem === item.to || isFavorite
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100'
            }`}
            aria-label={isFavorite ? `Remove ${item.label} from favorites` : `Add ${item.label} to favorites`}
            tabIndex={0}
          >
            <Star
              className={`w-4 h-4 transition-colors ${
                isFavorite ? 'text-yellow-400 fill-current' : 'text-slate-400 hover:text-yellow-400'
              }`}
              fill={isFavorite ? 'currentColor' : 'none'}
            />
          </button>
        )}
      </div>
    );
  };

  // Check if item is active
  const isItemActive = (item: SidebarItem): boolean => {
    if (item.to === '/admin/hotel/reports/stays') {
      return location.pathname === '/admin/hotel/reports/stays' || location.pathname.startsWith('/admin/hotel/reports/stays/');
    } else if (item.to === '/admin/hotel/reports') {
      return location.pathname === '/admin/hotel/reports' && !location.pathname.startsWith('/admin/hotel/reports/stays');
    } else {
      return location.pathname === item.to || (location.pathname.startsWith(item.to + '/') && item.to !== '/admin/hotel/reports');
    }
  };

  // Render section header with collapse functionality
  const renderSectionHeader = (
    label: string,
    section: SectionKey,
    itemCount: number
  ) => {
    // When collapsed, show a simple divider with label as tooltip
    if (isCollapsed) {
      return (
        <div className="px-2 py-2" title={label}>
          <div className="h-px bg-slate-700/50" />
        </div>
      );
    }
    
    // When expanded, show collapsible header
    const isExpanded = sectionStates[section];
    const Icon = isExpanded ? ChevronDown : ChevronRight;

    return (
      <button
        onClick={() => toggleSection(section)}
        className="w-full flex items-center justify-between gap-2 px-4 py-2 rounded-lg transition-all duration-200 hover:bg-slate-800/50 group"
        title={label}
      >
        <div className="flex items-center gap-2 flex-1">
          <Icon className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-400 transition-colors flex-shrink-0" />
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider group-hover:text-slate-400 transition-colors">
            {label}
          </p>
          {itemCount > 0 && (
            <span className="text-xs text-slate-600 group-hover:text-slate-500">
              ({itemCount})
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef as React.RefObject<HTMLElement>}
        onMouseEnter={openOnHover && !isMobile ? () => setHovered(true) : undefined}
        onMouseLeave={openOnHover && !isMobile ? () => setHovered(false) : undefined}
        className={`
          fixed left-0 top-0 h-full bg-slate-900 border-r border-slate-700/50 flex flex-col z-50
          transition-all duration-300 ease-in-out
          ${isMobile 
            ? `w-60 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`
            : `${isCollapsed ? 'w-[70px]' : 'w-[300px]'}`
          }
        `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center border-b border-slate-700/50">
          <div
            className={`flex items-center gap-3 transition-all duration-300 ${
              isCollapsed ? 'px-0 w-full justify-center' : 'px-4'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div
              className={`overflow-hidden transition-all duration-300 ${
                isCollapsed ? 'max-w-0 opacity-0' : 'max-w-[180px] opacity-100'
              }`}
            >
              <h1 className="text-lg font-bold text-white tracking-tight whitespace-nowrap">
                MiniMart
              </h1>
              <p className="text-xs text-slate-400 whitespace-nowrap">Admin Panel</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-2 space-y-2 overflow-y-auto overflow-x-hidden no-scrollbar">
          {/* Dashboard */}
          <NavLink
            to="/admin"
            end
            title={isCollapsed ? 'Dashboard' : undefined}
            onClick={isMobile ? toggleSidebar : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 min-h-[44px] ${
                isCollapsed ? 'px-0 py-3 justify-center' : 'px-4 py-3'
              } ${
                isActive
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
              }`
            }
          >
            <LayoutDashboard className="w-5 h-5 flex-shrink-0" />
            <span
              className={`whitespace-nowrap transition-all duration-300 ${
                isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'
              }`}
            >
              Dashboard
            </span>
          </NavLink>

          {/* Favorites Section */}
          {favoriteItems.length > 0 && (
            <>
              {renderSectionHeader('Favorites', 'favorites', favoriteItems.length)}
              {(sectionStates.favorites || isCollapsed) && (
                <>
                  {favoriteItems.map((item) => {
                    const isActive = isItemActive(item);
                    const isFavorite = userFavorites.includes(item.to);
                    return renderSidebarItem(item, isActive, isFavorite, true);
                  })}
                  {!isCollapsed && (
                    <div className="px-4 py-2">
                      <div className="h-px bg-slate-700/50" />
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* MiniMart Section */}
          {renderSectionHeader('MiniMart', 'minimart', nonFavoriteMinimartItems.filter((item) => {
            if (!isAdmin && item.to === '/admin/reports') {
              return false;
            }
            return true;
          }).length)}
          {(sectionStates.minimart || isCollapsed) && (
            <>
              {nonFavoriteMinimartItems
                .filter((item) => {
                  // Hide Reports for staff
                  if (!isAdmin && item.to === '/admin/reports') {
                    return false;
                  }
                  return true;
                })
                .map((item) => {
                  const isActive = isItemActive(item);
                  const isFavorite = userFavorites.includes(item.to);
                  return renderSidebarItem(item, isActive, isFavorite, true);
                })}
            </>
          )}

          {/* Hotel Section */}
          {renderSectionHeader('Hotel', 'hotel', nonFavoriteHotelItems.filter((item) => {
            if (!isAdmin && (item.to === '/admin/hotel/reports/stays' || item.to === '/admin/hotel/reports' || item.to === '/admin/hotel/analytics-v2')) {
              return false;
            }
            return true;
          }).length)}
          {(sectionStates.hotel || isCollapsed) && (
            <>
              {nonFavoriteHotelItems
                .filter((item) => {
                  // Hide Reports and Analytics for staff
                  if (!isAdmin && (item.to === '/admin/hotel/reports/stays' || item.to === '/admin/hotel/reports' || item.to === '/admin/hotel/analytics-v2')) {
                    return false;
                  }
                  return true;
                })
                .map((item) => {
                  const isActive = isItemActive(item);
                  const isFavorite = userFavorites.includes(item.to);
                  return renderSidebarItem(item, isActive, isFavorite, true);
                })}
            </>
          )}

          {/* Staff Section - Only show to admins */}
          {isAdmin && (
            <>
              {renderSectionHeader('Staff', 'staff', nonFavoriteStaffItems.length)}
              {(sectionStates.staff || isCollapsed) && (
                <>
                  {nonFavoriteStaffItems.map((item) => {
                    const isActive = isItemActive(item);
                    const isFavorite = userFavorites.includes(item.to);
                    return renderSidebarItem(item, isActive, isFavorite, true);
                  })}
                </>
              )}
            </>
          )}
        </nav>
      </aside>
    </>
  );
}

export default Sidebar;
