import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  LogIn,
  LogOut,
  Calendar,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import api, { hotel } from '../lib/api';
import { SaleResponse } from '../types/pos';
import { Booking } from '../types/hotel';
import { Loader } from '../components/ui/Loader';

interface SalesListResponse {
  success: boolean;
  data: SaleResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function StaffDashboardPage() {
  const [stats, setStats] = useState({
    todayCheckIns: 0,
    todayCheckOuts: 0,
    activeBookingsCount: 0,
    todaySalesCount: 0,
    todayRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [recentSales, setRecentSales] = useState<SaleResponse[]>([]);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const formatTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Calculate today's date range (LOCAL timezone)
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      // Fetch data in parallel
      const [salesRes, activeBookingsRes, historyBookingsRes] = await Promise.all([
        api.get<SalesListResponse>('/sales?limit=100').catch(() => ({ data: { data: [] } })),
        hotel.bookings.getActive().catch(() => [] as Booking[]),
        hotel.bookings.getHistory().catch(() => [] as Booking[]),
      ]);

      const allSales = salesRes.data.data || [];
      const activeBookings = activeBookingsRes || [];
      const historyBookings = historyBookingsRes || [];

      // Calculate today's check-ins
      const todayCheckIns = activeBookings.filter((booking) => {
        const checkInDate = new Date(booking.checkInDate);
        return checkInDate >= todayStart && checkInDate <= todayEnd;
      }).length;

      // Calculate today's check-outs
      const todayCheckOuts = historyBookings.filter((booking) => {
        if (!booking.checkOutDate) return false;
        const checkOutDate = new Date(booking.checkOutDate);
        return checkOutDate >= todayStart && checkOutDate <= todayEnd;
      }).length;

      // Calculate today's sales
      const todaySales = allSales.filter((sale) => {
        const saleDate = new Date(sale.createdAt);
        return saleDate >= todayStart && saleDate <= todayEnd;
      });

      const todaySalesCount = todaySales.length;
      const todayRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);

      // Get recent sales (last 5)
      const recentSalesList = allSales.slice(0, 5);

      setStats({
        todayCheckIns,
        todayCheckOuts,
        activeBookingsCount: activeBookings.length,
        todaySalesCount,
        todayRevenue: Math.round(todayRevenue * 100) / 100,
      });

      setActiveBookings(activeBookings.slice(0, 10)); // Show top 10 active bookings
      setRecentSales(recentSalesList);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader text="Loading dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4 inline-block mr-2" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Today\'s Check-Ins',
      value: stats.todayCheckIns,
      icon: LogIn,
      color: 'from-emerald-500 to-teal-500',
      link: '/staff/hotel/checkin',
    },
    {
      label: 'Today\'s Check-Outs',
      value: stats.todayCheckOuts,
      icon: LogOut,
      color: 'from-orange-500 to-red-500',
      link: '/staff/hotel/checkout',
    },
    {
      label: 'Active Bookings',
      value: stats.activeBookingsCount,
      icon: Calendar,
      color: 'from-blue-500 to-cyan-500',
      link: '/staff/hotel/bookings',
    },
    {
      label: 'Today\'s Sales',
      value: stats.todaySalesCount,
      subtext: formatPrice(stats.todayRevenue),
      icon: ShoppingCart,
      color: 'from-purple-500 to-pink-500',
      link: '/staff/pos',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Staff Dashboard</h1>
          <p className="text-slate-400 mt-1">Welcome! Here's what's happening today.</p>
        </div>
        <button
          onClick={fetchDashboardData}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.link}
              className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 hover:bg-slate-800 transition-all hover:border-blue-500/50 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-slate-400 mb-2">{card.label}</p>
                  <p className="text-2xl font-bold text-white mb-1">{card.value}</p>
                  {card.subtext && (
                    <p className="text-sm text-slate-400">{card.subtext}</p>
                  )}
                </div>
                <div className={`p-3 rounded-lg bg-gradient-to-br ${card.color} opacity-80 group-hover:opacity-100 transition-opacity`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-sm text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View details</span>
                <ArrowUpRight className="w-4 h-4 ml-1" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Bookings */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Active Bookings</h2>
            <Link
              to="/staff/hotel/bookings"
              className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              View all
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          {activeBookings.length === 0 ? (
            <p className="text-slate-400 text-center py-8">No active bookings</p>
          ) : (
            <div className="space-y-3">
              {activeBookings.map((booking) => {
                const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
                const room = typeof booking.roomId === 'object' ? booking.roomId : null;
                return (
                  <Link
                    key={booking._id}
                    to={`/staff/hotel/bookings/${booking._id}`}
                    className="block p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors border border-transparent hover:border-blue-500/30"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-white font-medium">{customer?.fullName || 'Unknown Customer'}</p>
                        <p className="text-sm text-slate-400 mt-1">
                          Room {room?.roomNumber || 'N/A'} • Check-in: {formatDate(booking.checkInDate)}
                        </p>
                        {booking.checkOutDate && (
                          <p className="text-sm text-slate-400">
                            Check-out: {formatDate(booking.checkOutDate)}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-white">
                          {formatPrice(booking.totalAmount)}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {booking.status}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Sales */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Recent Sales</h2>
            <Link
              to="/staff/pos"
              className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              View all
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          {recentSales.length === 0 ? (
            <p className="text-slate-400 text-center py-8">No recent sales</p>
          ) : (
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div
                  key={sale._id}
                  className="p-3 bg-slate-700/30 rounded-lg border border-slate-700/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="w-4 h-4 text-slate-400" />
                        <p className="text-white font-medium">Sale #{sale.invoiceNumber}</p>
                      </div>
                      <p className="text-sm text-slate-400 mt-1">
                        {formatDate(sale.createdAt)} at {formatTime(sale.createdAt)}
                      </p>
                      <p className="text-sm text-slate-400">
                        {sale.items.length} item{sale.items.length !== 1 ? 's' : ''} • {sale.paymentMethod}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-white">
                        {formatPrice(sale.total)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StaffDashboardPage;
