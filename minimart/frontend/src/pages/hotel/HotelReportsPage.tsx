import { useState, useEffect } from 'react';
import { BarChart3, RefreshCw, TrendingUp, Users, Calendar, Clock } from 'lucide-react';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';

interface HotelReportSummary {
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  revenueToday: number;
  revenueThisMonth: number;
  occupancyRate: number;
  avgStayDuration: number;
  totalCheckinsToday: number;
  totalCheckoutsToday: number;
  topCustomers: Array<{
    name: string;
    stays: number;
    totalSpent: number;
  }>;
  roomPerformance: Array<{
    roomNumber: string;
    occupancyDays: number;
    revenue: number;
  }>;
}

export function HotelReportsPage() {
  const [summary, setSummary] = useState<HotelReportSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await hotel.reports.getSummary();
      setSummary(data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      showToast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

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
      ) : summary ? (
        <>
          {/* Dashboard Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-blue-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{summary.occupiedRooms}</p>
              <p className="text-sm text-slate-400">Rooms Occupied</p>
            </div>
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-emerald-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{summary.availableRooms}</p>
              <p className="text-sm text-slate-400">Rooms Available</p>
            </div>
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-amber-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{formatPrice(summary.revenueToday)}</p>
              <p className="text-sm text-slate-400">Revenue Today</p>
            </div>
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-purple-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{formatPrice(summary.revenueThisMonth)}</p>
              <p className="text-sm text-slate-400">Revenue This Month</p>
            </div>
          </div>

          {/* Additional Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-indigo-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{summary.avgStayDuration.toFixed(1)}</p>
              <p className="text-sm text-slate-400">Avg Stay Duration (nights)</p>
            </div>
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-cyan-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{summary.totalCheckinsToday}</p>
              <p className="text-sm text-slate-400">Check-ins Today</p>
            </div>
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-pink-500/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-pink-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{summary.totalCheckoutsToday}</p>
              <p className="text-sm text-slate-400">Check-outs Today</p>
            </div>
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-orange-400" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{summary.occupancyRate.toFixed(1)}%</p>
              <p className="text-sm text-slate-400">Occupancy Rate</p>
            </div>
          </div>

          {/* Top Customers */}
          {summary.topCustomers.length > 0 && (
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-400" />
                Top Customers
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Customer</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Stays</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {summary.topCustomers.map((customer, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-white">{customer.name}</td>
                        <td className="px-4 py-3 text-sm text-slate-300">{customer.stays}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-emerald-400 text-right">
                          {formatPrice(customer.totalSpent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Room Performance */}
          {summary.roomPerformance.length > 0 && (
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-400" />
                Room Performance
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Room</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Occupancy Days</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {summary.roomPerformance.map((room, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-white font-medium">Room {room.roomNumber}</td>
                        <td className="px-4 py-3 text-sm text-slate-300">{room.occupancyDays} days</td>
                        <td className="px-4 py-3 text-sm font-semibold text-emerald-400 text-right">
                          {formatPrice(room.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <BarChart3 className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No data available</p>
            <p className="text-sm">Reports will appear here once bookings are created</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default HotelReportsPage;

