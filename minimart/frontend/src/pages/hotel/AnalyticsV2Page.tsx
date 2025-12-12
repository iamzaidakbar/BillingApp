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

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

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

  const currentOccupancy = data.occupancyTrend.length > 0
    ? data.occupancyTrend[data.occupancyTrend.length - 1]?.occupancy
    : 0;
  const todayRevenue = data.revenueTrend.length > 0
    ? data.revenueTrend[data.revenueTrend.length - 1]?.revenue
    : 0;
  const monthlyRevenue = data.revenueTrend.reduce((sum, day) => sum + day.revenue, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Analytics Dashboard V2</h1>
        <p className="text-sm text-slate-400 mt-1">Advanced hotel and POS analytics</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Occupancy %</p>
          <p className="text-2xl font-bold text-white">{currentOccupancy.toFixed(1)}%</p>
          <p className="text-xs text-slate-500 mt-1">Current occupancy rate</p>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Revenue (Today)</p>
          <p className="text-2xl font-bold text-white">{formatPrice(todayRevenue)}</p>
          <p className="text-xs text-slate-500 mt-1">Today's total revenue</p>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Revenue (This Month)</p>
          <p className="text-2xl font-bold text-white">{formatPrice(monthlyRevenue)}</p>
          <p className="text-xs text-slate-500 mt-1">Monthly total</p>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Pending Payments</p>
          <p className="text-2xl font-bold text-red-400">{data.pendingPaymentsCount}</p>
          <p className="text-xs text-slate-500 mt-1">Active bookings with pending payments</p>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Total Active Guests</p>
          <p className="text-2xl font-bold text-white">{data.activeBookingsCount}</p>
          <p className="text-xs text-slate-500 mt-1">Currently checked in</p>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Average Stay Duration</p>
          <p className="text-2xl font-bold text-white">{data.avgStayDuration.toFixed(1)} days</p>
          <p className="text-xs text-slate-500 mt-1">Average guest stay length</p>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Check-ins Today</p>
          <p className="text-2xl font-bold text-emerald-400">{data.checkinToday}</p>
          <p className="text-xs text-slate-500 mt-1">Guests checked in today</p>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-sm text-slate-400 mb-1">Check-outs Today</p>
          <p className="text-2xl font-bold text-blue-400">{data.checkoutToday}</p>
          <p className="text-xs text-slate-500 mt-1">Guests checked out today</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupancy Trend */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
          <h3 className="text-lg font-semibold text-white mb-2">30-Day Occupancy Trend</h3>
          <p className="text-sm text-slate-400 mb-4">Daily occupancy percentage over the last 30 days</p>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.occupancyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                labelStyle={{ color: '#e2e8f0' }}
              />
              <Legend />
              <Line type="monotone" dataKey="occupancy" stroke="#10b981" name="Occupancy %" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue Trend */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
          <h3 className="text-lg font-semibold text-white mb-2">30-Day Revenue Trend</h3>
          <p className="text-sm text-slate-400 mb-4">Daily revenue over the last 30 days</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                labelStyle={{ color: '#e2e8f0' }}
                formatter={(value: number) => formatPrice(value)}
              />
              <Legend />
              <Bar dataKey="revenue" fill="#3b82f6" name="Revenue" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* MiniMart vs Room Revenue */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
          <h3 className="text-lg font-semibold text-white mb-2">Revenue Breakdown</h3>
          <p className="text-sm text-slate-400 mb-4">MiniMart vs Room Revenue</p>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(props: any) => {
                  const { name, percent } = props;
                  if (!name || percent === undefined) return '';
                  return `${name}: ${(percent * 100).toFixed(0)}%`;
                }}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                formatter={(value: number) => formatPrice(value)}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Guests */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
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
                  <tr key={index} className="border-b border-slate-800">
                    <td className="p-2 text-slate-300">{index + 1}</td>
                    <td className="p-2 text-white font-medium">{guest.name}</td>
                    <td className="p-2 text-slate-300 text-right">{guest.stays}</td>
                    <td className="p-2 text-white text-right font-medium">{formatPrice(guest.totalSpent)}</td>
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
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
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
                  <tr key={index} className="border-b border-slate-800">
                    <td className="p-2 text-white font-medium">{room.roomNumber}</td>
                    <td className="p-2 text-slate-300 text-right">{room.occupancyDays}</td>
                    <td className="p-2 text-white text-right font-medium">{formatPrice(room.revenue)}</td>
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
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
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
