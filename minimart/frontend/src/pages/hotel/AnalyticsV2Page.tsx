import React, { useEffect, useState } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { hotel } from '../../lib/api';
import { Loader2 } from 'lucide-react';
import showToast from '../../lib/toast';

interface AnalyticsData {
  occupancyTrend: Array<{ date: string; occupancy: number }>;
  revenueTrend: Array<{ date: string; revenue: number }>;
  roomPerformance: Array<{ roomNumber: string; occupancyDays: number; revenue: number }>;
  topGuests: Array<{ name: string; stays: number; totalSpent: number }>;
  avgStayDuration: number;
  activeBookingsCount: number;
  checkoutToday: number;
  checkinToday: number;
  pendingPaymentsCount: number;
  miniMartVsRoomRevenue: {
    roomRevenueTotal: number;
    miniMartRevenueTotal: number;
  };
  ratingSummary?: {
    averageRatingThisMonth: number;
    topRatedGuests?: Array<{ name: string; avgRating: number }>;
    worstGuests?: Array<{ name: string; avgRating: number }>;
  };
}

const COLORS = ['#22c55e', '#3b82f6', '#f97316', '#ef4444', '#8b5cf6'];

const AnalyticsV2Page: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const analyticsData = await hotel.analytics.getV2();
        setData(analyticsData);
        setError(null);
      } catch (err: any) {
        const message = err?.response?.data?.message || 'Failed to load analytics';
        setError(message);
        showToast.error(message);
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 max-w-md">
          <h2 className="text-xl font-bold text-red-400 mb-2">Error</h2>
          <p className="text-slate-300">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const pieData = [
    { name: 'Room Revenue', value: data.miniMartVsRoomRevenue.roomRevenueTotal },
    { name: 'MiniMart Revenue', value: data.miniMartVsRoomRevenue.miniMartRevenueTotal },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Analytics Dashboard V2</h1>
        <p className="text-sm text-slate-400 mt-1">
          Deep-dive visual analytics for occupancy, revenue, guests and rooms
        </p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Occupancy Trend */}
        <div className="xl:col-span-2 bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800/80 p-6 shadow-lg shadow-emerald-500/5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-lg font-semibold text-white">30-Day Occupancy Trend</h3>
              <p className="text-xs text-slate-400 mt-0.5">Daily occupancy percentage over the last 30 days</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={data.occupancyTrend}>
              <defs>
                <linearGradient id="occupancyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.9} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
              <XAxis dataKey="date" stroke="#9ca3af" tickMargin={8} />
              <YAxis stroke="#9ca3af" tickMargin={8} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #22c55e55',
                  borderRadius: 12,
                  padding: '10px 12px',
                  color: '#e5e7eb',
                }}
                labelStyle={{ color: '#e5e7eb', fontWeight: 600 }}
                formatter={(value: number) => [`${value.toFixed(1)}%`, 'Occupancy']}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="occupancy"
                stroke="#22c55e"
                name="Occupancy %"
                strokeWidth={2.3}
                dot={{ r: 0 }}
                activeDot={{ r: 5, strokeWidth: 0 }}
                fill="url(#occupancyGradient)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue Breakdown */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800/80 p-6 shadow-lg shadow-blue-500/5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Revenue Breakdown</h3>
              <p className="text-xs text-slate-400 mt-0.5">Room vs MiniMart revenue (last 30 days)</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={4}
                labelLine={false}
                label={(props: any) => {
                  const { name, percent } = props;
                  if (!name || percent === undefined) return '';
                  return `${name}: ${(percent * 100).toFixed(0)}%`;
                }}
                dataKey="value"
              >
                {pieData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #000000',
                  borderRadius: 12,
                  padding: '10px 12px',
                  color: '#000000',
                }}
                formatter={(value: number, name: string) => [formatPrice(value), name]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-300">
            <div className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2 border border-emerald-500/20">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                Room Revenue
              </span>
              <span className="font-semibold text-emerald-400">
                {formatPrice(data.miniMartVsRoomRevenue.roomRevenueTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2 border border-blue-500/20">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-blue-500" />
                MiniMart Revenue
              </span>
              <span className="font-semibold text-blue-400">
                {formatPrice(data.miniMartVsRoomRevenue.miniMartRevenueTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Trend */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800/80 p-6 shadow-lg shadow-sky-500/5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-lg font-semibold text-white">30-Day Revenue Trend</h3>
            <p className="text-xs text-slate-400 mt-0.5">Daily combined room + MiniMart revenue</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={data.revenueTrend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis dataKey="date" stroke="#9ca3af" tickMargin={8} />
            <YAxis stroke="#9ca3af" tickMargin={8} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid #3b82f655',
                borderRadius: 12,
                padding: '10px 12px',
                color: '#e5e7eb',
              }}
              labelStyle={{ color: '#e5e7eb', fontWeight: 600 }}
              formatter={(value: number) => [formatPrice(value), 'Revenue']}
            />
            <Legend />
            <Bar
              dataKey="revenue"
              fill="url(#revenueGradient)"
              name="Revenue"
              radius={[8, 8, 0, 0]}
              maxBarSize={24}
            />
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.95} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.2} />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Guests */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800/80 p-6 shadow-lg shadow-emerald-500/5">
          <h3 className="text-lg font-semibold text-white mb-2">Top Guests</h3>
          <p className="text-sm text-slate-400 mb-4">Guests ranked by total spending</p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left p-2 text-slate-300 text-sm font-medium">Rank</th>
                  <th className="text-left p-2 text-slate-300 text-sm font-medium">Name</th>
                  <th className="text-right p-2 text-slate-300 text-sm font-medium">Stays</th>
                  <th className="text-right p-2 text-slate-300 text-sm font-medium">Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {data.topGuests.map((guest, index) => (
                  <tr key={index} className="border-b border-slate-800/70 hover:bg-slate-800/40 transition-colors">
                    <td className="p-2 text-slate-300">{index + 1}</td>
                    <td className="p-2 text-white font-medium truncate max-w-[160px]">{guest.name}</td>
                    <td className="p-2 text-slate-300 text-right">{guest.stays}</td>
                    <td className="p-2 text-emerald-400 text-right font-semibold">
                      {formatPrice(guest.totalSpent)}
                    </td>
                  </tr>
                ))}
                {data.topGuests.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-slate-500">
                      No guest data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Room Performance */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800/80 p-6 shadow-lg shadow-blue-500/5">
          <h3 className="text-lg font-semibold text-white mb-2">Room Performance</h3>
          <p className="text-sm text-slate-400 mb-4">Best performing rooms</p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left p-2 text-slate-300 text-sm font-medium">Room</th>
                  <th className="text-right p-2 text-slate-300 text-sm font-medium">Occupancy Days</th>
                  <th className="text-right p-2 text-slate-300 text-sm font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.roomPerformance.map((room, index) => (
                  <tr key={index} className="border-b border-slate-800/70 hover:bg-slate-800/40 transition-colors">
                    <td className="p-2 text-white font-medium">Room {room.roomNumber}</td>
                    <td className="p-2 text-slate-300 text-right">{room.occupancyDays}</td>
                    <td className="p-2 text-blue-400 text-right font-semibold">
                      {formatPrice(room.revenue)}
                    </td>
                  </tr>
                ))}
                {data.roomPerformance.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-500">
                      No room data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Rating Summary */}
      {data.ratingSummary && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800/80 p-6 shadow-lg shadow-violet-500/5">
          <h3 className="text-lg font-semibold text-white mb-2">Guest Rating Summary</h3>
          <p className="text-sm text-slate-400 mb-4">Average ratings and top/worst rated guests</p>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-slate-400">Average Rating This Month</p>
              <p className="text-2xl font-bold text-white">
                {data.ratingSummary.averageRatingThisMonth.toFixed(1)} / 5.0
              </p>
            </div>
            {data.ratingSummary.topRatedGuests && data.ratingSummary.topRatedGuests.length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-300 mb-2">Top Rated Guests</p>
                <div className="space-y-1">
                  {data.ratingSummary.topRatedGuests.map((guest, index) => (
                    <div key={index} className="flex justify-between text-slate-300">
                      <span>{guest.name}</span>
                      <span className="font-medium text-white">{guest.avgRating.toFixed(1)} ⭐</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {data.ratingSummary.worstGuests && data.ratingSummary.worstGuests.length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-300 mb-2">Lowest Rated Guests</p>
                <div className="space-y-1">
                  {data.ratingSummary.worstGuests.map((guest, index) => (
                    <div key={index} className="flex justify-between text-slate-300">
                      <span>{guest.name}</span>
                      <span className="font-medium text-white">{guest.avgRating.toFixed(1)} ⭐</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsV2Page;
