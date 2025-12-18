import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  LogIn,
  LogOut,
  Calendar,
  Users,
  Bed,
} from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';
import { Store } from 'lucide-react';

interface SidebarItem {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

// Staff-only menu items
const staffItems: SidebarItem[] = [
  { to: '/staff/pos', icon: ShoppingCart, label: 'POS' },
  { to: '/staff/hotel/checkin', icon: LogIn, label: 'Check-In' },
  { to: '/staff/hotel/checkout', icon: LogOut, label: 'Check-Out' },
  { to: '/staff/hotel/bookings', icon: Calendar, label: 'Bookings' },
  { to: '/staff/hotel/customers', icon: Users, label: 'Customers' },
  { to: '/staff/hotel/rooms', icon: Bed, label: 'Rooms' },
];

export function StaffSidebar() {
  const { isCollapsed, setHovered, isMobileOpen, isMobile, toggleSidebar, openOnHover, sidebarRef } = useSidebar();
  const location = useLocation();

  // Check if item is active
  const isItemActive = (item: SidebarItem): boolean => {
    return location.pathname === item.to || location.pathname.startsWith(item.to + '/');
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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center flex-shrink-0">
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
              <p className="text-xs text-slate-400 whitespace-nowrap">Staff Panel</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-2 space-y-2 overflow-y-auto overflow-x-hidden no-scrollbar">
          {/* Dashboard */}
          <NavLink
            to="/staff"
            end
            title={isCollapsed ? 'Dashboard' : undefined}
            onClick={isMobile ? toggleSidebar : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 min-h-[44px] ${
                isCollapsed ? 'px-0 py-3 justify-center' : 'px-4 py-3'
              } ${
                isActive
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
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

          {/* Staff Menu Items */}
          {!isCollapsed && (
            <div className="px-4 py-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Menu</p>
            </div>
          )}
          {staffItems.map((item) => {
            const isActive = isItemActive(item);
            const Icon = item.icon;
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
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span
                  className={`whitespace-nowrap overflow-hidden transition-all duration-300 ${
                    isCollapsed ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100'
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

export default StaffSidebar;
