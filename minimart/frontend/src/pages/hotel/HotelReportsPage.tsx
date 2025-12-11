import { useState, useEffect } from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Booking } from '../../types/hotel';
import showToast from '../../lib/toast';

export function HotelReportsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [active, history] = await Promise.all([
        hotel.bookings.getActive(),
        hotel.bookings.getHistory(),
      ]);
      setBookings([...active, ...history]);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      showToast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const totalRevenue = bookings
    .filter((b) => b.checkOutDate)
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const todayRevenue = bookings
    .filter((b) => {
      if (!b.checkOutDate) return false;
      const today = new Date();
      const checkout = new Date(b.checkOutDate);
      return checkout.toDateString() === today.toDateString();
    })
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const activeBookings = bookings.filter((b) => !b.checkOutDate).length;
  const completedBookings = bookings.filter((b) => b.checkOutDate).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Hotel Reports</h1>
          <p className="text-sm text-slate-400 mt-1">View hotel analytics and statistics</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
          title="Refresh"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400">Loading reports...</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-white mb-1">₹{totalRevenue.toLocaleString()}</p>
            <p className="text-sm text-slate-400">Total Revenue</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-blue-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-white mb-1">₹{todayRevenue.toLocaleString()}</p>
            <p className="text-sm text-slate-400">Today's Revenue</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-white mb-1">{activeBookings}</p>
            <p className="text-sm text-slate-400">Active Bookings</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-white mb-1">{completedBookings}</p>
            <p className="text-sm text-slate-400">Completed Bookings</p>
          </div>
        </div>
      )}

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        <p className="text-slate-400 text-sm">
          Detailed reports and charts will be available in future updates.
        </p>
      </div>
    </div>
  );
}

export default HotelReportsPage;

