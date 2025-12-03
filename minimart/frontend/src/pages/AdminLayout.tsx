import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Layout/Sidebar';
import Navbar from '../components/Layout/Navbar';

const pageTitles: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/categories': 'Category Manager',
  '/admin/items': 'Item Manager',
  '/admin/pos': 'Point of Sale',
  '/admin/reports': 'Reports',
};

export function AdminLayout() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="ml-64 min-h-screen">
        <Navbar title={title} />
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;

