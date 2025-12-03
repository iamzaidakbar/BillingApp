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
};

function AdminLayoutContent() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Dashboard';
  const isPOS = location.pathname === '/admin/pos';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content - Fixed margin since sidebar expands as overlay */}
      <div className="ml-[70px] min-h-screen transition-all duration-300 ease-in-out">
        <Navbar title={title} />
        <main className={isPOS ? 'p-0' : 'p-4 lg:p-6'}>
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
