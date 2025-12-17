import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';
import { SidebarProvider } from '../hooks/useSidebar';

const pageTitles: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/categories': 'Category Manager',
  '/admin/items': 'Item Manager',
  '/admin/pos': 'Point of Sale',
  '/admin/bills': 'Bills',
  '/admin/reports': 'Reports',
  '/admin/staff': 'Staff Management',
  '/admin/hotel/customers': 'Hotel Customers',
  '/admin/hotel/rooms': 'Hotel Rooms',
  '/admin/hotel/checkin': 'Check-In',
  '/admin/hotel/checkout': 'Check-Out',
  '/admin/hotel/bookings': 'Bookings',
  '/admin/hotel/reports/stays': 'Stay Reports',
  '/admin/hotel/reports': 'Hotel Reports',
  '/admin/hotel/analytics-v2': 'Analytics Dashboard V2',
  '/admin/hotel/silent-checkin/requests': 'Silent Check-In Requests',
  '/admin/hotel/audit-logs': 'Audit Logs',
  '/admin/notifications': 'Notifications',
  '/admin/audit-trail': 'Audit Trail',
};

function AdminLayoutContent() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Dashboard';
  const isPOS = location.pathname === '/admin/pos';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <Sidebar />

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

export function AdminLayout() {
  return (
    <SidebarProvider>
      <AdminLayoutContent />
    </SidebarProvider>
  );
}

export default AdminLayout;
