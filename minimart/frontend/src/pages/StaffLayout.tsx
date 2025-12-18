import { Outlet, useLocation } from 'react-router-dom';
import StaffSidebar from '../components/Layout/StaffSidebar';
import Navbar from '../components/Layout/Navbar';
import { SidebarProvider } from '../hooks/useSidebar';

const pageTitles: Record<string, string> = {
  '/staff': 'Dashboard',
  '/staff/pos': 'Point of Sale',
  '/staff/hotel/checkin': 'Check-In',
  '/staff/hotel/checkout': 'Check-Out',
  '/staff/hotel/bookings': 'Bookings',
  '/staff/hotel/customers': 'Customers',
  '/staff/hotel/rooms': 'Rooms',
};

function StaffLayoutContent() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Dashboard';
  const isPOS = location.pathname === '/staff/pos';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <StaffSidebar />

      {/* Main Content - Responsive margin */}
      <div className="md:ml-[70px] min-h-screen transition-all duration-300 ease-in-out">
        <Navbar title={title} />
        <main className={isPOS ? 'p-0' : 'p-3 sm:p-4 lg:p-6'}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function StaffLayout() {
  return (
    <SidebarProvider>
      <StaffLayoutContent />
    </SidebarProvider>
  );
}

export default StaffLayout;
