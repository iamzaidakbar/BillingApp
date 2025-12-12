import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Package,
  FolderTree,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  RefreshCw,
  User,
  Calendar,
  IndianRupee,
  History,
  Bed,
  QrCode,
} from 'lucide-react';
import api, { hotel, notifications } from '../lib/api';
import { Category, Item } from '../types';
import { SaleResponse } from '../types/pos';
import { Room, Booking, HotelStats } from '../types/hotel';
import { Notification } from '../types/notification';
import SilentCheckinQRModal from '../components/hotel/SilentCheckinQRModal';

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

interface TopItemData {
  itemId: string;
  name: string;
  qtySold: number;
  revenue: number;
}

interface DashboardStats {
  totalCategories: number;
  activeCategories: number;
  totalItems: number;
  activeItems: number;
  todaySalesCount: number;
  todayRevenue: number;
  allTimeSalesCount: number;
  allTimeRevenue: number;
  lowStockItems: Item[];
  recentSales: SaleResponse[];
  topItems: TopItemData[];
  hotelStats: HotelStats;
  occupiedRoomsWithGuests: Array<{ roomNumber: string; guestName: string }>;
}

export function DashboardPage() {
  const [showQRModal, setShowQRModal] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalCategories: 0,
    activeCategories: 0,
    totalItems: 0,
    activeItems: 0,
    todaySalesCount: 0,
    todayRevenue: 0,
    allTimeSalesCount: 0,
    allTimeRevenue: 0,
    lowStockItems: [],
    recentSales: [],
    topItems: [],
    hotelStats: {
      totalRooms: 0,
      availableRooms: 0,
      occupiedRooms: 0,
      cleaningRooms: 0,
      maintenanceRooms: 0,
      guestsCheckedInToday: 0,
      hotelRevenueToday: 0,
      activeBookingsCount: 0,
    },
    occupiedRoomsWithGuests: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<Notification[]>([]);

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
      // Fetch all data in parallel
      const [categoriesRes, itemsRes, allSalesRes, roomsRes, bookingsRes] = await Promise.all([
        api.get<{ success: boolean; data: Category[] }>('/categories'),
        api.get<{ success: boolean; data: Item[] }>('/items'),
        api.get<SalesListResponse>('/sales?limit=100'),
        hotel.rooms.list().catch(() => [] as Room[]),
        hotel.bookings.getActive().catch(() => [] as Booking[]),
      ]);

      const categories = categoriesRes.data.data || [];
      const items = itemsRes.data.data || [];
      const allSales = allSalesRes.data.data || [];
      const rooms = roomsRes || [];
      const activeBookings = bookingsRes || [];

      // Calculate today's sales using LOCAL date (fixes timezone issues)
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      const todaySales = allSales.filter((sale) => {
        const saleDate = new Date(sale.createdAt);
        return saleDate >= todayStart && saleDate <= todayEnd;
      });

      const todaySalesCount = todaySales.length;
      const todayRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);

      // Calculate top items sold today
      const itemSalesMap = new Map<string, { name: string; qtySold: number; revenue: number }>();
      todaySales.forEach((sale) => {
        sale.items.forEach((item) => {
          const existing = itemSalesMap.get(item.itemId);
          if (existing) {
            existing.qtySold += item.qty;
            existing.revenue += item.lineTotal;
          } else {
            itemSalesMap.set(item.itemId, {
              name: item.name,
              qtySold: item.qty,
              revenue: item.lineTotal,
            });
          }
        });
      });

      const topItems = Array.from(itemSalesMap.entries())
        .map(([itemId, data]) => ({ itemId, ...data }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      // Calculate all-time stats from sales
      const allTimeRevenue = allSales.reduce((sum, sale) => sum + sale.total, 0);
      const allTimeSalesCount = allSalesRes.data.pagination?.total || allSales.length;

      // Calculate stats
      const activeCategories = categories.filter((c) => c.isActive).length;
      const activeItems = items.filter((i) => i.isActive).length;
      const lowStockItems = items
        .filter((i) => i.isActive && i.stockLevel <= 5)
        .sort((a, b) => a.stockLevel - b.stockLevel)
        .slice(0, 5);

      // Calculate hotel stats
      const totalRooms = rooms.length;
      const availableRooms = rooms.filter((r) => r.status === 'available').length;
      const occupiedRooms = rooms.filter((r) => r.status === 'occupied').length;
      const cleaningRooms = rooms.filter((r) => r.status === 'cleaning').length;
      const maintenanceRooms = rooms.filter((r) => r.status === 'maintenance').length;

      // Calculate guests checked in today
      const hotelTodayStart = new Date();
      hotelTodayStart.setHours(0, 0, 0, 0);
      const hotelTodayEnd = new Date();
      hotelTodayEnd.setHours(23, 59, 59, 999);

      const guestsCheckedInToday = activeBookings.filter((booking) => {
        const checkInDate = new Date(booking.checkInDate);
        return checkInDate >= hotelTodayStart && checkInDate <= hotelTodayEnd;
      }).length;

      // Calculate hotel revenue today (from completed bookings checked out today)
      let hotelRevenueToday = 0;
      try {
        const historyBookings = await hotel.bookings.getHistory();
        const todayCheckouts = historyBookings.filter((booking) => {
          if (!booking.checkOutDate) return false;
          const checkoutDate = new Date(booking.checkOutDate);
          return checkoutDate >= hotelTodayStart && checkoutDate <= hotelTodayEnd;
        });
        hotelRevenueToday = todayCheckouts.reduce((sum, booking) => sum + booking.totalAmount, 0);
      } catch (err) {
        console.error('Failed to fetch booking history:', err);
      }

      // Fetch rooms with occupants for dashboard
      let occupiedRoomsWithGuests: Array<{ roomNumber: string; guestName: string }> = [];
      try {
        const roomsWithOccupants = await hotel.rooms.listWithOccupants();
        occupiedRoomsWithGuests = roomsWithOccupants
          .filter((room) => room.status === 'occupied' && room.occupant)
          .map((room) => ({
            roomNumber: room.roomNumber,
            guestName: room.occupant!.fullName,
          }));
      } catch (err) {
        console.error('Failed to fetch rooms with occupants:', err);
      }

      const hotelStats: HotelStats = {
        totalRooms,
        availableRooms,
        occupiedRooms,
        cleaningRooms,
        maintenanceRooms,
        guestsCheckedInToday,
        hotelRevenueToday,
        activeBookingsCount: activeBookings.length,
      };

      setStats({
        totalCategories: categories.length,
        activeCategories,
        totalItems: items.length,
        activeItems,
        todaySalesCount,
        todayRevenue: Math.round(todayRevenue * 100) / 100,
        allTimeSalesCount,
        allTimeRevenue,
        lowStockItems,
        recentSales: allSales.slice(0, 5),
        topItems,
        hotelStats,
        occupiedRoomsWithGuests,
      });

      // Fetch top 3 unread notifications for alerts section
      try {
        const notificationsData = await notifications.getAll(3);
        setActiveAlerts(notificationsData.notifications.filter((n) => !n.isRead).slice(0, 3));
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
      }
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

  const statCards = [
    {
      label: 'Categories',
      value: stats.activeCategories,
      subtext: `${stats.totalCategories} total`,
      icon: FolderTree,
      color: 'from-blue-500 to-cyan-500',
      link: '/admin/categories',
    },
    {
      label: 'Items',
      value: stats.activeItems,
      subtext: `${stats.totalItems} total`,
      icon: Package,
      color: 'from-emerald-500 to-teal-500',
      link: '/admin/items',
    },
    {
      label: "Today's Sales",
      value: stats.todaySalesCount,
      subtext: stats.todaySalesCount === 0 ? `${stats.allTimeSalesCount} all-time` : 'transactions today',
      icon: ShoppingCart,
      color: 'from-violet-500 to-purple-500',
      link: '/admin/bills',
    },
    {
      label: "Today's Revenue",
      value: stats.todayRevenue > 0 ? formatPrice(stats.todayRevenue) : formatPrice(stats.allTimeRevenue),
      subtext: stats.todayRevenue > 0 ? 'gross revenue today' : 'total all-time',
      icon: TrendingUp,
      color: 'from-amber-500 to-orange-500',
      link: '/admin/reports',
      isAllTime: stats.todayRevenue === 0 && stats.allTimeRevenue > 0,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Overview of your store's performance</p>
        </div>
        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Stats Grid - MiniMart */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">MiniMart</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {statCards.map((stat) => (
          <Link
            key={stat.label}
            to={stat.link}
            className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 hover:border-slate-700 transition-all group relative"
          >
            {'isAllTime' in stat && stat.isAllTime && (
              <span className="absolute top-3 right-3 px-2 py-0.5 bg-amber-500/15 text-amber-400 text-[10px] font-medium rounded-md flex items-center gap-1">
                <History className="w-3 h-3" />
                All-time
              </span>
            )}
            <div className="flex items-center justify-between mb-4">
              <div
                className={`w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}
              >
                <stat.icon className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
              <ArrowUpRight className="w-5 h-5 text-slate-600 group-hover:text-emerald-400 transition-colors" />
            </div>
            <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{stat.value}</p>
            <p className="text-sm text-slate-400">{stat.label}</p>
            <p className="text-xs text-slate-500 mt-1">{stat.subtext}</p>
          </Link>
        ))}
        </div>
      </div>

      {/* Stats Grid - Hotel */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Hotel</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          <div className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Bed className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
            </div>
            <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{stats.hotelStats.totalRooms}</p>
            <p className="text-sm text-slate-400">Total Rooms</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                <Bed className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
            </div>
            <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{stats.hotelStats.availableRooms}</p>
            <p className="text-sm text-slate-400">Available Rooms</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center">
                <Bed className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
            </div>
            <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{stats.hotelStats.occupiedRooms}</p>
            <p className="text-sm text-slate-400">Occupied Rooms</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center">
                <User className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
            </div>
            <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{stats.hotelStats.guestsCheckedInToday}</p>
            <p className="text-sm text-slate-400">Guests Checked In Today</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                <IndianRupee className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
            </div>
            <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{formatPrice(stats.hotelStats.hotelRevenueToday)}</p>
            <p className="text-sm text-slate-400">Hotel Revenue Today</p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-500 flex items-center justify-center">
                <Calendar className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
            </div>
            <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{stats.hotelStats.activeBookingsCount}</p>
            <p className="text-sm text-slate-400">Active Bookings</p>
          </div>
        </div>

        {/* Occupied Rooms List */}
        {stats.occupiedRoomsWithGuests.length > 0 && (
          <div className="bg-slate-900 rounded-2xl p-5 lg:p-6 border border-slate-800 mt-4">
            <h3 className="text-lg font-semibold text-white mb-4">Currently Occupied Rooms</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.occupiedRoomsWithGuests.map((room, index) => (
                <div
                  key={index}
                  className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                      <Bed className="w-5 h-5 text-red-400" />
                    </div>
                    <div>
                      <p className="font-medium text-white">Room {room.roomNumber}</p>
                      <p className="text-sm text-slate-400">Occupied by: {room.guestName}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Active Alerts Section */}
      {activeAlerts.length > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Active Alerts</h3>
            <Link
              to="/admin/notifications"
              className="text-sm text-emerald-400 hover:text-emerald-300 font-medium"
            >
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {activeAlerts.map((alert) => (
              <div
                key={alert._id}
                className={`p-4 rounded-xl border ${
                  alert.severity === 'danger'
                    ? 'border-red-500/30 bg-red-500/10'
                    : alert.severity === 'warning'
                    ? 'border-amber-500/30 bg-amber-500/10'
                    : 'border-blue-500/30 bg-blue-500/10'
                }`}
              >
                <p className="text-sm text-white">{alert.message}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(alert.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All-Time Summary (shown if today has no sales) */}
      {stats.todaySalesCount === 0 && stats.allTimeSalesCount > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <History className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">All-Time Statistics</h3>
              <p className="text-xs text-slate-400">No sales today yet — showing all-time totals</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-800/50 rounded-xl p-4">
              <p className="text-2xl font-bold text-white">{stats.allTimeSalesCount}</p>
              <p className="text-xs text-slate-400 mt-1">Total Sales</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4">
              <p className="text-2xl font-bold text-emerald-400">{formatPrice(stats.allTimeRevenue)}</p>
              <p className="text-xs text-slate-400 mt-1">Total Revenue</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4">
              <p className="text-2xl font-bold text-white">{stats.activeCategories}</p>
              <p className="text-xs text-slate-400 mt-1">Active Categories</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4">
              <p className="text-2xl font-bold text-white">{stats.activeItems}</p>
              <p className="text-xs text-slate-400 mt-1">Active Items</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-violet-500/15 flex items-center justify-center">
                <Clock className="w-4 h-4 text-violet-400" />
              </div>
              <h3 className="font-semibold text-white">Recent Sales</h3>
            </div>
            <Link
              to="/admin/bills"
              className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-800">
            {stats.recentSales.length === 0 ? (
              <div className="p-8 text-center">
                <ShoppingCart className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">No sales yet</p>
                <Link
                  to="/admin/pos"
                  className="text-emerald-400 hover:text-emerald-300 text-sm mt-2 inline-block"
                >
                  Make your first sale →
                </Link>
              </div>
            ) : (
              stats.recentSales.map((sale) => (
                <div key={sale._id} className="px-5 py-3 hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                        {sale.customerName ? (
                          <User className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ShoppingCart className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">
                          {sale.customerName || 'Walk-in Customer'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {sale.items.length} item{sale.items.length !== 1 ? 's' : ''} •{' '}
                          {formatDate(sale.createdAt)} {formatTime(sale.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-emerald-400">
                        {formatPrice(sale.total)}
                      </p>
                      <p className="text-xs text-slate-500">{sale.paymentMethod}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Selling Items */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Top Selling</h3>
                <p className="text-xs text-slate-500">{stats.topItems.length > 0 ? 'Today' : 'No data today'}</p>
              </div>
            </div>
            <Link
              to="/admin/reports"
              className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              View report →
            </Link>
          </div>
          <div className="divide-y divide-slate-800">
            {stats.topItems.length === 0 ? (
              <div className="p-8 text-center">
                <Package className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">No sales data today</p>
                <p className="text-slate-500 text-sm mt-1">Make sales to see top items</p>
              </div>
            ) : (
              stats.topItems.map((item, index) => (
                <div
                  key={item.itemId}
                  className="px-5 py-3 hover:bg-slate-800/50 transition-colors flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        index === 0
                          ? 'bg-amber-500/20 text-amber-400'
                          : index === 1
                          ? 'bg-slate-400/20 text-slate-300'
                          : index === 2
                          ? 'bg-orange-500/20 text-orange-400'
                          : 'bg-slate-700 text-slate-400'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-white">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.qtySold} sold • {formatPrice(item.revenue)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-400">
                    <IndianRupee className="w-3 h-3" />
                    <span className="text-sm font-semibold">{item.revenue.toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Warning */}
      {stats.lowStockItems.length > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-amber-500/30 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 bg-amber-500/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Low Stock Alert</h3>
                <p className="text-xs text-slate-400">
                  {stats.lowStockItems.length} item{stats.lowStockItems.length !== 1 ? 's' : ''}{' '}
                  running low
                </p>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Item
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    SKU
                  </th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Stock Level
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {stats.lowStockItems.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-5 py-3">
                      <span className="text-sm font-medium text-white">{item.name}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-sm text-slate-400 font-mono">{item.sku || '—'}</span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          item.stockLevel === 0
                            ? 'bg-red-500/15 text-red-400'
                            : item.stockLevel <= 3
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-yellow-500/15 text-yellow-400'
                        }`}
                      >
                        {item.stockLevel} left
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to="/admin/items"
                        className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
                      >
                        Update →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-gradient-to-br from-emerald-500/10 to-teal-500/10 rounded-2xl p-6 lg:p-8 border border-emerald-500/20">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
            <Calendar className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-white mb-2">Quick Actions</h3>
            <p className="text-slate-300 mb-5">
              Start selling, manage inventory, or view detailed reports.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/admin/pos"
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors inline-flex items-center gap-2"
              >
                <ShoppingCart className="w-4 h-4" />
                Open POS
              </Link>
              <Link
                to="/admin/items"
                className="px-5 py-2.5 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors inline-flex items-center gap-2"
              >
                <Package className="w-4 h-4" />
                Manage Items
              </Link>
              <Link
                to="/admin/reports"
                className="px-5 py-2.5 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors inline-flex items-center gap-2"
              >
                <TrendingUp className="w-4 h-4" />
                View Reports
              </Link>
              <button
                onClick={() => setShowQRModal(true)}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors inline-flex items-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                Silent Check-In
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* QR Modal - Rendered via Portal to escape container constraints */}
      {typeof window !== 'undefined' && createPortal(
        <SilentCheckinQRModal isOpen={showQRModal} onClose={() => setShowQRModal(false)} />,
        document.body
      )}
    </div>
  );
}

export default DashboardPage;
