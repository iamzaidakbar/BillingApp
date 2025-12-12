import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderTree,
  Package,
  ShoppingCart,
  BarChart3,
  Store,
  Receipt,
  Users,
  Bed,
  LogIn,
  LogOut,
  Calendar,
} from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';

const minimartItems = [
  { to: '/admin/pos', icon: ShoppingCart, label: 'POS' },
  { to: '/admin/items', icon: Package, label: 'Inventory' },
  { to: '/admin/categories', icon: FolderTree, label: 'Categories' },
  { to: '/admin/reports', icon: BarChart3, label: 'Sales Reports' },
];

const hotelItems = [
  { to: '/admin/hotel/customers', icon: Users, label: 'Customers' },
  { to: '/admin/hotel/rooms', icon: Bed, label: 'Rooms' },
  { to: '/admin/hotel/checkin', icon: LogIn, label: 'Check-In' },
  { to: '/admin/hotel/checkout', icon: LogOut, label: 'Check-Out' },
  { to: '/admin/hotel/bookings', icon: Calendar, label: 'Bookings List' },
  { to: '/admin/hotel/timeline', icon: Calendar, label: 'Timeline View' },
  { to: '/admin/hotel/reports/stays', icon: Receipt, label: 'Stay Reports' },
  { to: '/admin/hotel/reports', icon: BarChart3, label: 'Hotel Reports' },
];

export function Sidebar() {
  const { isCollapsed, setHovered, isMobileOpen, isMobile, toggleSidebar } = useSidebar();
  const location = useLocation();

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
            : `${isCollapsed ? 'w-[70px]' : 'w-60'}`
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
              isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'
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
            Dashboard
          </span>
        </NavLink>

        {/* MiniMart Section */}
        {!isCollapsed && (
          <div className="px-4 py-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">MiniMart</p>
          </div>
        )}
        {minimartItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={isCollapsed ? item.label : undefined}
            onClick={isMobile ? toggleSidebar : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 min-h-[44px] ${
                isCollapsed ? 'px-0 py-3 justify-center' : 'px-4 py-3 ml-2'
              } ${
                isActive
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
              }`
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span
              className={`whitespace-nowrap transition-all duration-300 ${
                isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'
              }`}
            >
              {item.label}
            </span>
          </NavLink>
        ))}

        {/* Hotel Section */}
        {!isCollapsed && (
          <div className="px-4 py-2 mt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Hotel</p>
          </div>
        )}
        {hotelItems.map((item) => {
          // Fix active state for reports routes - prevent double highlighting
          let isActive = false;
          if (item.to === '/admin/hotel/reports/stays') {
            // Only active if exactly on stays page or sub-pages
            isActive = location.pathname === '/admin/hotel/reports/stays' || location.pathname.startsWith('/admin/hotel/reports/stays/');
          } else if (item.to === '/admin/hotel/reports') {
            // Only active if on reports page but NOT on stays
            isActive = location.pathname === '/admin/hotel/reports' && !location.pathname.startsWith('/admin/hotel/reports/stays');
          } else {
            // For other routes, use standard matching
            isActive = location.pathname === item.to || (location.pathname.startsWith(item.to + '/') && item.to !== '/admin/hotel/reports');
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={isCollapsed ? item.label : undefined}
              onClick={isMobile ? toggleSidebar : undefined}
              className={`flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 min-h-[44px] ${
                isCollapsed ? 'px-0 py-3 justify-center' : 'px-4 py-3 ml-2'
              } ${
                isActive
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span
                className={`whitespace-nowrap transition-all duration-300 ${
                  isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'
                }`}
              >
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        className={`border-t border-slate-700/50 transition-all duration-300 overflow-hidden ${
          isCollapsed ? 'p-0 h-0' : 'p-3'
        }`}
      >
        <div className="px-3 py-2 rounded-xl bg-slate-800/50">
          <p className="text-xs text-slate-500">Version 1.0.0</p>
          <p className="text-xs text-slate-400 mt-0.5">© 2025 MiniMart</p>
        </div>
      </div>
    </aside>
    </>
  );
}

export default Sidebar;
