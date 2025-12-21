import { useState, useEffect, useMemo } from 'react';
import { 
  Bell, CheckCheck, Trash2, RefreshCw, Info,
  Hotel, Package, TrendingUp, Calendar, Clock, CheckCircle2, Bed, ShoppingCart
} from 'lucide-react';
import { notifications } from '../lib/api';
import { Notification, NotificationType, NotificationSeverity } from '../types/notification';
import showToast from '../lib/toast';
import { DatePickerComponent } from '../components/ui/DatePicker';
import { Loader } from '../components/ui/Loader';
import { useNavigate } from 'react-router-dom';
import { FilterSection, FilterField, ActiveFilters } from '../components/ui/FilterSection';

type NotificationCategory = 'all' | 'hotel' | 'inventory' | 'sales' | 'bookings';

interface CategoryInfo {
  label: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const [notificationList, setNotificationList] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory>('all');
  const [filters, setFilters] = useState({
    type: '',
    severity: '',
    isRead: '',
    startDate: '',
    endDate: '',
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (filters.type) params.type = filters.type;
      if (filters.severity) params.severity = filters.severity;
      if (filters.isRead !== '') params.isRead = filters.isRead === 'true';
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const data = await notifications.getFiltered(params);
      setNotificationList(data.notifications);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      showToast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [pagination.page]);

  const handleFilterChange = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyFilters = () => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    fetchNotifications();
  };

  const handleResetFilters = () => {
    setFilters({
      type: '',
      severity: '',
      isRead: '',
      startDate: '',
      endDate: '',
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notifications.markAsRead(id);
      setNotificationList((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      showToast.success('Notification marked as read');
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      showToast.error('Failed to mark notification as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notifications.markAllAsRead();
      setNotificationList((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast.success('All notifications marked as read');
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      showToast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notifications.delete(id);
      setNotificationList((prev) => prev.filter((n) => n._id !== id));
      showToast.success('Notification deleted');
    } catch (error) {
      console.error('Failed to delete notification:', error);
      showToast.error('Failed to delete notification');
    }
  };

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'checkout_overdue':
        return <Clock className="w-4 h-4 text-red-400" />;
      case 'cleaning_required':
        return <Bed className="w-4 h-4 text-amber-400" />;
      case 'room_occupied':
        return <Hotel className="w-4 h-4 text-blue-400" />;
      case 'low_stock':
        return <Package className="w-4 h-4 text-amber-400" />;
      case 'high_sale':
        return <TrendingUp className="w-4 h-4 text-emerald-400" />;
      case 'payment_pending':
        return <ShoppingCart className="w-4 h-4 text-blue-400" />;
      case 'booking_created':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'booking_completed':
        return <CheckCircle2 className="w-4 h-4 text-blue-400" />;
      default:
        return <Info className="w-4 h-4 text-slate-400" />;
    }
  };

  const getSeverityColor = (severity: NotificationSeverity) => {
    switch (severity) {
      case 'danger':
        return 'border-red-500/30 bg-red-500/10';
      case 'warning':
        return 'border-amber-500/30 bg-amber-500/10';
      case 'info':
        return 'border-blue-500/30 bg-blue-500/10';
      default:
        return 'border-slate-500/30 bg-slate-500/10';
    }
  };

  const getTypeLabel = (type: NotificationType): string => {
    const labels: Record<NotificationType, string> = {
      low_stock: 'Low Stock',
      checkout_overdue: 'Overdue Checkout',
      cleaning_required: 'Cleaning Required',
      room_occupied: 'Room Occupied',
      payment_pending: 'Payment Pending',
      high_sale: 'High Sale',
      booking_created: 'Booking Created',
      booking_completed: 'Booking Completed',
    };
    return labels[type] || type;
  };

  const handleNotificationClick = (notification: Notification) => {
    // Navigate based on notification type and data
    if (notification.data?.bookingId) {
      navigate(`/admin/hotel/bookings?bookingId=${notification.data.bookingId}`);
    } else if (notification.data?.roomId) {
      navigate(`/admin/hotel/rooms`);
    } else if (notification.type === 'low_stock' && notification.data?.itemId) {
      navigate(`/admin/items`);
    }
  };

  const formatDateTime = (dateString: string): string => {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Category mapping for notifications
  const getNotificationCategory = (type: NotificationType): NotificationCategory => {
    const hotelTypes: NotificationType[] = ['checkout_overdue', 'cleaning_required', 'room_occupied'];
    const inventoryTypes: NotificationType[] = ['low_stock'];
    const salesTypes: NotificationType[] = ['high_sale', 'payment_pending'];
    const bookingTypes: NotificationType[] = ['booking_created', 'booking_completed'];
    
    if (hotelTypes.includes(type)) return 'hotel';
    if (inventoryTypes.includes(type)) return 'inventory';
    if (salesTypes.includes(type)) return 'sales';
    if (bookingTypes.includes(type)) return 'bookings';
    return 'all';
  };

  const categories: Record<NotificationCategory, CategoryInfo> = {
    all: {
      label: 'All',
      icon: <Bell className="w-4 h-4" />,
      color: 'text-slate-300',
      bgColor: 'bg-slate-800',
      borderColor: 'border-slate-700',
    },
    hotel: {
      label: 'Hotel',
      icon: <Hotel className="w-4 h-4" />,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
    },
    inventory: {
      label: 'Inventory',
      icon: <Package className="w-4 h-4" />,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/30',
    },
    sales: {
      label: 'Sales',
      icon: <TrendingUp className="w-4 h-4" />,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
    },
    bookings: {
      label: 'Bookings',
      icon: <Calendar className="w-4 h-4" />,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
    },
  };

  // Filter notifications by selected category
  const filteredNotifications = useMemo(() => {
    if (selectedCategory === 'all') return notificationList;
    return notificationList.filter((n) => getNotificationCategory(n.type) === selectedCategory);
  }, [notificationList, selectedCategory]);

  // Group notifications by category for better organization
  const groupedNotifications = useMemo(() => {
    const groups: Record<NotificationCategory, Notification[]> = {
      all: [],
      hotel: [],
      inventory: [],
      sales: [],
      bookings: [],
    };

    filteredNotifications.forEach((notification) => {
      const category = getNotificationCategory(notification.type);
      groups[category].push(notification);
    });

    return groups;
  }, [filteredNotifications]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<NotificationCategory, number> = {
      all: notificationList.length,
      hotel: 0,
      inventory: 0,
      sales: 0,
      bookings: 0,
    };

    notificationList.forEach((n) => {
      const category = getNotificationCategory(n.type);
      counts[category]++;
    });

    return counts;
  }, [notificationList]);

  const notificationTypes: NotificationType[] = [
    'low_stock',
    'checkout_overdue',
    'cleaning_required',
    'room_occupied',
    'payment_pending',
    'high_sale',
    'booking_created',
    'booking_completed',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Notifications</h1>
          <p className="text-sm text-slate-400 mt-1">Manage alerts and notifications</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleMarkAllAsRead}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors min-h-[44px]"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors disabled:opacity-50 min-h-[44px]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <FilterSection
        title="Filters"
        activeFilterCount={
          (filters.type ? 1 : 0) +
          (filters.severity ? 1 : 0) +
          (filters.isRead !== '' ? 1 : 0) +
          (filters.startDate ? 1 : 0) +
          (filters.endDate ? 1 : 0)
        }
        onClear={handleResetFilters}
      >
        <ActiveFilters
          filters={[
            filters.type && {
              label: 'Type',
              value: filters.type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
              onRemove: () => handleFilterChange('type', ''),
            },
            filters.severity && {
              label: 'Severity',
              value: filters.severity.charAt(0).toUpperCase() + filters.severity.slice(1),
              onRemove: () => handleFilterChange('severity', ''),
            },
            filters.isRead !== '' && {
              label: 'Status',
              value: filters.isRead === 'true' ? 'Read' : 'Unread',
              onRemove: () => handleFilterChange('isRead', ''),
            },
            filters.startDate && {
              label: 'Start Date',
              value: new Date(filters.startDate).toLocaleDateString(),
              onRemove: () => handleFilterChange('startDate', ''),
            },
            filters.endDate && {
              label: 'End Date',
              value: new Date(filters.endDate).toLocaleDateString(),
              onRemove: () => handleFilterChange('endDate', ''),
            },
          ].filter(Boolean) as any}
          onClearAll={handleResetFilters}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <FilterField label="Type">
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            >
              <option value="">All Types</option>
              {notificationTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </option>
              ))}
            </select>
          </FilterField>
          <FilterField label="Severity">
            <select
              value={filters.severity}
              onChange={(e) => handleFilterChange('severity', e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            >
              <option value="">All Severities</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="danger">Danger</option>
            </select>
          </FilterField>
          <FilterField label="Status">
            <select
              value={filters.isRead}
              onChange={(e) => handleFilterChange('isRead', e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            >
              <option value="">All</option>
              <option value="false">Unread</option>
              <option value="true">Read</option>
            </select>
          </FilterField>
          <FilterField label="Start Date">
            <DatePickerComponent
              value={filters.startDate}
              onChange={(value) => handleFilterChange('startDate', value)}
              max={filters.endDate || undefined}
            />
          </FilterField>
          <FilterField label="End Date">
            <DatePickerComponent
              value={filters.endDate}
              onChange={(value) => handleFilterChange('endDate', value)}
              min={filters.startDate || undefined}
            />
          </FilterField>
          </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-800">
          <button
            onClick={handleApplyFilters}
            className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
          >
            Apply Filters
          </button>
          <button
            onClick={handleResetFilters}
            className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors min-h-[44px]"
          >
            Reset
          </button>
        </div>
      </FilterSection>

      {/* Category Tabs */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          {(Object.keys(categories) as NotificationCategory[]).map((category) => {
            const categoryInfo = categories[category];
            const count = categoryCounts[category];
            const isActive = selectedCategory === category;
            
            return (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all whitespace-nowrap min-h-[44px] ${
                  isActive
                    ? `${categoryInfo.bgColor} ${categoryInfo.borderColor} border ${categoryInfo.color}`
                    : 'text-slate-400 hover:text-slate-300 hover:bg-slate-800/50'
                }`}
              >
                {categoryInfo.icon}
                <span>{categoryInfo.label}</span>
                {count > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      isActive
                        ? 'bg-slate-800 text-slate-200'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader text="Loading notifications..." />
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <Bell className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">
              {selectedCategory === 'all' ? 'No notifications found' : `No ${categories[selectedCategory].label.toLowerCase()} notifications`}
            </p>
            <p className="text-sm">Notifications will appear here</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Show grouped by category if "all" is selected, otherwise show filtered */}
          {selectedCategory === 'all' ? (
            (Object.keys(groupedNotifications) as NotificationCategory[]).map((category) => {
              const categoryNotifications = groupedNotifications[category];
              if (categoryNotifications.length === 0 || category === 'all') return null;
              
              const categoryInfo = categories[category];
              
              return (
                <div key={category} className="space-y-3">
                  <div className="flex items-center gap-3 px-2">
                    <div className={`p-2 rounded-lg ${categoryInfo.bgColor} ${categoryInfo.borderColor} border`}>
                      {categoryInfo.icon}
                </div>
                    <h3 className={`text-sm font-semibold ${categoryInfo.color}`}>
                      {categoryInfo.label} ({categoryNotifications.length})
                    </h3>
                      </div>
                  <div className="space-y-2">
                    {categoryNotifications.map((notification) => (
                      <NotificationCard
                        key={notification._id}
                        notification={notification}
                        onMarkAsRead={handleMarkAsRead}
                        onDelete={handleDelete}
                        onClick={handleNotificationClick}
                        getTypeIcon={getTypeIcon}
                        getSeverityColor={getSeverityColor}
                        getTypeLabel={getTypeLabel}
                        formatDateTime={formatDateTime}
                      />
                    ))}
                    </div>
                  </div>
              );
            })
          ) : (
            <div className="space-y-2">
              {filteredNotifications.map((notification) => (
                <NotificationCard
                  key={notification._id}
                  notification={notification}
                  onMarkAsRead={handleMarkAsRead}
                  onDelete={handleDelete}
                  onClick={handleNotificationClick}
                  getTypeIcon={getTypeIcon}
                  getSeverityColor={getSeverityColor}
                  getTypeLabel={getTypeLabel}
                  formatDateTime={formatDateTime}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
          <p className="text-sm text-slate-400">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} notifications
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
            >
              Previous
            </button>
            <span className="text-sm text-slate-400">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Notification Card Component
interface NotificationCardProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
  onClick: (notification: Notification) => void;
  getTypeIcon: (type: NotificationType) => React.ReactNode;
  getSeverityColor: (severity: NotificationSeverity) => string;
  getTypeLabel: (type: NotificationType) => string;
  formatDateTime: (dateString: string) => string;
}

function NotificationCard({
  notification,
  onMarkAsRead,
  onDelete,
  onClick,
  getTypeIcon,
  getSeverityColor,
  getTypeLabel,
  formatDateTime,
}: NotificationCardProps) {
  const isClickable = notification.data?.bookingId || notification.data?.roomId || notification.data?.itemId;

  return (
    <div
      className={`group relative bg-slate-900 rounded-xl border transition-all ${
        !notification.isRead
          ? 'border-slate-700 bg-slate-800/30 shadow-lg shadow-slate-900/50'
          : 'border-slate-800 hover:border-slate-700'
      } ${isClickable ? 'cursor-pointer' : ''}`}
      onClick={() => isClickable && onClick(notification)}
    >
      <div className="p-4">
        <div className="flex items-start gap-4">
          {/* Icon Container */}
          <div className={`p-3 rounded-xl border flex-shrink-0 ${getSeverityColor(notification.severity)}`}>
            <div className="flex items-center gap-2">
              {getTypeIcon(notification.type)}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-semibold text-white">{notification.message}</p>
                  {!notification.isRead && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-slate-800 text-slate-300">
                    {getTypeIcon(notification.type)}
                    {getTypeLabel(notification.type)}
                  </span>
                  <span className="text-xs text-slate-500">•</span>
                  <span className="text-xs text-slate-400">{formatDateTime(notification.createdAt)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!notification.isRead && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkAsRead(notification._id);
                    }}
                    className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors"
                    title="Mark as read"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(notification._id);
                  }}
                  className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotificationsPage;

