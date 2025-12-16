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
  Github,
  Linkedin,
  Globe2,
  Mail,
  Phone,
} from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';
import { useLanguage } from '../../hooks/useLanguage';
import { favorites } from '../../lib/api';
import showToast from '../../lib/toast';

interface SidebarItem {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  labelKey: string;
  label: string;
}

// Define items with translation keys
const minimartItemsData = [
  { to: '/admin/pos', icon: ShoppingCart, labelKey: 'sidebar.pos' },
  { to: '/admin/items', icon: Package, labelKey: 'sidebar.inventory' },
  { to: '/admin/categories', icon: FolderTree, labelKey: 'sidebar.categories' },
  { to: '/admin/minimart/purchases', icon: ShoppingBag, labelKey: 'sidebar.purchases' },
  { to: '/admin/invoices', icon: FileCheck, labelKey: 'sidebar.invoices' },
  { to: '/admin/reports', icon: BarChart3, labelKey: 'sidebar.salesReports' },
];

const hotelItemsData = [
  { to: '/admin/hotel/customers', icon: Users, labelKey: 'sidebar.customers' },
  { to: '/admin/hotel/rooms', icon: Bed, labelKey: 'sidebar.rooms' },
  { to: '/admin/hotel/checkin', icon: LogIn, labelKey: 'sidebar.checkin' },
  { to: '/admin/hotel/checkout', icon: LogOut, labelKey: 'sidebar.checkout' },
  { to: '/admin/hotel/bookings', icon: Calendar, labelKey: 'sidebar.bookings' },
  { to: '/admin/hotel/silent-checkin/requests', icon: QrCode, labelKey: 'sidebar.silentCheckin' },
  { to: '/admin/hotel/reports/stays', icon: Receipt, labelKey: 'sidebar.stayReports' },
  { to: '/admin/hotel/reports', icon: BarChart3, labelKey: 'sidebar.hotelReports' },
  { to: '/admin/hotel/analytics-v2', icon: BarChart3, labelKey: 'sidebar.analyticsV2' },
];

export function Sidebar() {
  const { isCollapsed, setHovered, isMobileOpen, isMobile, toggleSidebar } = useSidebar();
  const { t } = useLanguage();
  const location = useLocation();
  const [userFavorites, setUserFavorites] = useState<string[]>([]);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  // Create items with translated labels
  const minimartItems: SidebarItem[] = minimartItemsData.map(item => ({
    ...item,
    label: t(item.labelKey),
  }));

  const hotelItems: SidebarItem[] = hotelItemsData.map(item => ({
    ...item,
    label: t(item.labelKey),
  }));

  // Combine all items for easy access
  const allItems: SidebarItem[] = [...minimartItems, ...hotelItems];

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
          showToast.success(t('sidebar.removedFromFavorites'));
        } else {
          await favorites.add(routeId);
          showToast.success(t('sidebar.addedToFavorites'));
        }
      } catch (error) {
        // Revert on error
        setUserFavorites(previousFavorites);
        console.error('Failed to toggle favorite:', error);
        showToast.error(t('sidebar.failedToUpdateFavorite'));
      }
    },
    [userFavorites, t]
  );

  // Get favorite items
  const favoriteItems = allItems.filter((item: SidebarItem) => userFavorites.includes(item.to));

  // Get non-favorite items (excluding favorites)
  const nonFavoriteMinimartItems = minimartItems.filter((item: SidebarItem) => !userFavorites.includes(item.to));
  const nonFavoriteHotelItems = hotelItems.filter((item: SidebarItem) => !userFavorites.includes(item.to));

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
          className={`flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 min-h-[44px] ${
            isCollapsed ? 'px-0 py-3 justify-center' : 'px-4 py-3 ml-2'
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
            aria-label={isFavorite ? `${t('sidebar.removedFromFavorites')} ${item.label}` : `${t('sidebar.addedToFavorites')} ${item.label}`}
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
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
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
              <p className="text-xs text-slate-400 whitespace-nowrap">{t('sidebar.adminPanel')}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-2 space-y-2 overflow-y-auto overflow-x-hidden">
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
              {t('sidebar.dashboard')}
            </span>
          </NavLink>

          {/* Favorites Section */}
          {!isCollapsed && favoriteItems.length > 0 && (
            <>
              <div className="px-4 py-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Favorites</p>
              </div>
              {favoriteItems.map((item) => {
                const isActive = isItemActive(item);
                const isFavorite = userFavorites.includes(item.to);
                return renderSidebarItem(item, isActive, isFavorite, true);
              })}
              <div className="px-4 py-2">
                <div className="h-px bg-slate-700/50" />
              </div>
            </>
          )}

          {/* MiniMart Section */}
          {!isCollapsed && (
            <div className="px-4 py-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('sidebar.minimart')}</p>
            </div>
          )}
          {nonFavoriteMinimartItems.map((item) => {
            const isActive = isItemActive(item);
            const isFavorite = userFavorites.includes(item.to);
            return renderSidebarItem(item, isActive, isFavorite, true);
          })}

          {/* Hotel Section */}
          {!isCollapsed && (
            <div className="px-4 py-2 mt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('sidebar.hotel')}</p>
            </div>
          )}
          {nonFavoriteHotelItems.map((item) => {
            const isActive = isItemActive(item);
            const isFavorite = userFavorites.includes(item.to);
            return renderSidebarItem(item, isActive, isFavorite, true);
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-700/50 cursor-pointer">
          <div className={`px-3 rounded-2xl bg-slate-900/80 ${isCollapsed ? 'py-0' : 'py-3'}`}>
            <div className={`flex items-center ${isCollapsed ? 'gap-1' : 'gap-3'}`}>
              <div
                className={`rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md transition-all duration-300 ${
                  isCollapsed ? 'w-9 h-9' : 'w-[60px] h-[60px]'
                }`}
              >
                <img
                  src="https://res.cloudinary.com/dzpzi0pk2/image/upload/v1765877514/aadhaar-cards/Vouge_01_db18vb.jpg"
                  alt="Zaid Akbar"
                  className="w-full h-full rounded-full object-cover border shadow-sm"
                />
                <span className="sr-only">ZA</span>
              </div>
              <div
                className={`flex-1 min-w-0 overflow-hidden transition-all duration-300 ${
                  isCollapsed ? 'max-w-0 opacity-0' : 'max-w-[200px] opacity-100'
                }`}
              >
                <p className="text-xs font-semibold text-slate-200 truncate">Zaid Akbar</p>
                <p className="text-[10px] text-slate-400 truncate">
                  Fullstack Engineer &amp; Entrepreneur
                </p>

                <div className="mt-2 flex flex-col items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <a
                      href="mailto:iamzaidakbar"
                      className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                      title="Email"
                    >
                      <Mail className="w-3 h-3" />
                    </a>
                    <a
                      href="tel:+917006186256"
                      className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                      title="Call"
                    >
                      <Phone className="w-3 h-3" />
                    </a>
                    <a
                      href="https://github.com/iamzaidakbar"
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                      title="GitHub"
                    >
                      <Github className="w-3 h-3" />
                    </a>
                    <a
                      href="https://www.linkedin.com/in/zaidakbar/"
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                      title="LinkedIn"
                    >
                      <Linkedin className="w-3 h-3" />
                    </a>
                    <a
                      href="https://zaidakbar.vercel.app/"
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                      title="Portfolio"
                    >
                      <Globe2 className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="text-left flex gap-2">
                    <p className="text-[10px] text-slate-500 leading-tight">v1.0.0</p>
                    <p className="text-[10px] text-slate-600 leading-tight">© 2025 MiniMart</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
