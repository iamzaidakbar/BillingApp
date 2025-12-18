import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Bell, X, Check, CheckCheck, Info,
  Hotel, Package, TrendingUp, Calendar, Clock, Bed, ShoppingCart, CheckCircle2
} from 'lucide-react';
import { notifications } from '../lib/api';
import { Notification, NotificationSeverity, NotificationType } from '../types/notification';
import showToast from '../lib/toast';
import { useNavigate } from 'react-router-dom';

type NotificationCategory = 'all' | 'hotel' | 'inventory' | 'sales' | 'bookings';

export function NotificationBell() {
  const [notificationList, setNotificationList] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      const data = await notifications.getAll(20);
      setNotificationList(data.notifications);
      setUnreadCount(data.unreadCount);

      // Show toast for new danger/warning notifications
      const newDangerWarnings = data.notifications.filter(
        (n) => !n.isRead && (n.severity === 'danger' || n.severity === 'warning')
      );
      newDangerWarnings.forEach((notification) => {
        if (notification.severity === 'danger') {
          showToast.error(notification.message);
        } else if (notification.severity === 'warning') {
          showToast.warning(notification.message);
        }
      });
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 20 seconds
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notifications.markAsRead(id);
      setNotificationList((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      showToast.error('Failed to mark notification as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notifications.markAllAsRead();
      setNotificationList((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast.success('All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      showToast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notifications.delete(id);
      setNotificationList((prev) => prev.filter((n) => n._id !== id));
      const deleted = notificationList.find((n) => n._id === id);
      if (deleted && !deleted.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Failed to delete notification:', error);
      showToast.error('Failed to delete notification');
    }
  };

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'checkout_overdue':
        return <Clock className="w-3.5 h-3.5 text-red-400" />;
      case 'cleaning_required':
        return <Bed className="w-3.5 h-3.5 text-amber-400" />;
      case 'room_occupied':
        return <Hotel className="w-3.5 h-3.5 text-blue-400" />;
      case 'low_stock':
        return <Package className="w-3.5 h-3.5 text-amber-400" />;
      case 'high_sale':
        return <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />;
      case 'payment_pending':
        return <ShoppingCart className="w-3.5 h-3.5 text-blue-400" />;
      case 'booking_created':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'booking_completed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />;
      default:
        return <Info className="w-3.5 h-3.5 text-slate-400" />;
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

  // Get notification category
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

  // Group notifications by category
  const groupedNotifications = useMemo(() => {
    const groups: { hotel: Notification[]; inventory: Notification[]; sales: Notification[]; bookings: Notification[] } = {
      hotel: [],
      inventory: [],
      sales: [],
      bookings: [],
    };

    notificationList.forEach((notification) => {
      const category = getNotificationCategory(notification.type);
      if (category !== 'all') {
        groups[category].push(notification);
      }
    });

    return groups;
  }, [notificationList]);

  // Category counts (including unread)
  const categoryCounts = useMemo(() => {
    const counts: Record<NotificationCategory, { total: number; unread: number }> = {
      all: { total: notificationList.length, unread: unreadCount },
      hotel: { total: 0, unread: 0 },
      inventory: { total: 0, unread: 0 },
      sales: { total: 0, unread: 0 },
      bookings: { total: 0, unread: 0 },
    };

    notificationList.forEach((notification) => {
      const category = getNotificationCategory(notification.type);
      if (category !== 'all') {
        counts[category].total++;
        if (!notification.isRead) {
          counts[category].unread++;
        }
      }
    });

    return counts;
  }, [notificationList, unreadCount]);

  // Filter notifications by selected category
  const filteredNotifications = useMemo(() => {
    if (selectedCategory === 'all') return notificationList;
    return notificationList.filter((n) => getNotificationCategory(n.type) === selectedCategory);
  }, [notificationList, selectedCategory]);

  const formatTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-[42rem] bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl z-50 max-h-[500px] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-700">
            <div>
              <h3 className="text-lg font-semibold text-white">Notifications</h3>
              {unreadCount > 0 && (
                <p className="text-xs text-slate-400 mt-0.5">{unreadCount} unread</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate('/admin/notifications');
                }}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
              >
                View All
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          {notificationList.length > 0 && (
            <div className="px-3 pt-3 pb-2 border-b border-slate-700">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(['all', 'hotel', 'inventory', 'sales', 'bookings'] as NotificationCategory[]).map((category) => {
                  const count = categoryCounts[category];
                  const isActive = selectedCategory === category;
                  const categoryIcons = {
                    all: <Bell className="w-3 h-3" />,
                    hotel: <Hotel className="w-3 h-3" />,
                    inventory: <Package className="w-3 h-3" />,
                    sales: <TrendingUp className="w-3 h-3" />,
                    bookings: <Calendar className="w-3 h-3" />,
                  };
                  const categoryColors = {
                    all: 'text-slate-300',
                    hotel: 'text-blue-400',
                    inventory: 'text-amber-400',
                    sales: 'text-emerald-400',
                    bookings: 'text-purple-400',
                  };

                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                        isActive
                          ? `${categoryColors[category]} bg-slate-800`
                          : 'text-slate-400 hover:text-slate-300 hover:bg-slate-800/50'
                      }`}
                    >
                      {categoryIcons[category]}
                      <span className="capitalize">{category === 'all' ? 'All' : category}</span>
                      {count.total > 0 && (
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                          isActive ? 'bg-slate-700 text-slate-200' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {count.total}
                        </span>
                      )}
                      {count.unread > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto">
            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4">
                <Bell className="w-12 h-12 text-slate-600 mb-3 opacity-50" />
                <p className="text-sm text-slate-400">
                  {selectedCategory === 'all' ? 'No notifications' : `No ${selectedCategory} notifications`}
                </p>
              </div>
            ) : (
              <div>
                {selectedCategory === 'all' ? (
                  // Show grouped by category when "all" is selected
                  <div>
                    {groupedNotifications.hotel.length > 0 && (
                      <CategorySection
                        title="Hotel"
                        icon={<Hotel className="w-3.5 h-3.5 text-blue-400" />}
                        color="text-blue-400"
                        notifications={groupedNotifications.hotel}
                        onMarkAsRead={handleMarkAsRead}
                        onDelete={handleDelete}
                        getTypeIcon={getTypeIcon}
                        getSeverityColor={getSeverityColor}
                        formatTime={formatTime}
                      />
                    )}
                    {groupedNotifications.inventory.length > 0 && (
                      <CategorySection
                        title="Inventory"
                        icon={<Package className="w-3.5 h-3.5 text-amber-400" />}
                        color="text-amber-400"
                        notifications={groupedNotifications.inventory}
                        onMarkAsRead={handleMarkAsRead}
                        onDelete={handleDelete}
                        getTypeIcon={getTypeIcon}
                        getSeverityColor={getSeverityColor}
                        formatTime={formatTime}
                      />
                    )}
                    {groupedNotifications.sales.length > 0 && (
                      <CategorySection
                        title="Sales"
                        icon={<TrendingUp className="w-3.5 h-3.5 text-emerald-400" />}
                        color="text-emerald-400"
                        notifications={groupedNotifications.sales}
                        onMarkAsRead={handleMarkAsRead}
                        onDelete={handleDelete}
                        getTypeIcon={getTypeIcon}
                        getSeverityColor={getSeverityColor}
                        formatTime={formatTime}
                      />
                    )}
                    {groupedNotifications.bookings.length > 0 && (
                      <CategorySection
                        title="Bookings"
                        icon={<Calendar className="w-3.5 h-3.5 text-purple-400" />}
                        color="text-purple-400"
                        notifications={groupedNotifications.bookings}
                        onMarkAsRead={handleMarkAsRead}
                        onDelete={handleDelete}
                        getTypeIcon={getTypeIcon}
                        getSeverityColor={getSeverityColor}
                        formatTime={formatTime}
                      />
                    )}
              </div>
            ) : (
                  // Show filtered list when a specific category is selected
              <div className="divide-y divide-slate-800">
                    {filteredNotifications.map((notification) => (
                      <NotificationItem
                    key={notification._id}
                        notification={notification}
                        onMarkAsRead={handleMarkAsRead}
                        onDelete={handleDelete}
                        getTypeIcon={getTypeIcon}
                        getSeverityColor={getSeverityColor}
                        formatTime={formatTime}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Notification Item Component
interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  getTypeIcon: (type: NotificationType) => React.ReactNode;
  getSeverityColor: (severity: NotificationSeverity) => string;
  formatTime: (dateString: string) => string;
}

function NotificationItem({
  notification,
  onMarkAsRead,
  onDelete,
  getTypeIcon,
  getSeverityColor,
  formatTime,
}: NotificationItemProps) {
  return (
    <div
                    className={`p-4 hover:bg-slate-800/50 transition-colors ${
        !notification.isRead ? 'bg-slate-800/20' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg border flex-shrink-0 ${getSeverityColor(notification.severity)}`}>
          {getTypeIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className={`text-sm ${!notification.isRead ? 'text-white font-medium' : 'text-slate-300'}`}>
                {notification.message}
              </p>
                        <p className="text-xs text-slate-400 mt-1">{formatTime(notification.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        {!notification.isRead && (
                          <button
                  onClick={(e) => onMarkAsRead(notification._id, e)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-700 hover:text-emerald-400 transition-colors"
                            title="Mark as read"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                onClick={(e) => onDelete(notification._id, e)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-700 hover:text-red-400 transition-colors"
                          title="Delete"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
      </div>
    </div>
  );
}

// Category Section Component
interface CategorySectionProps {
  title: string;
  icon: React.ReactNode;
  color: string;
  notifications: Notification[];
  onMarkAsRead: (id: string, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  getTypeIcon: (type: NotificationType) => React.ReactNode;
  getSeverityColor: (severity: NotificationSeverity) => string;
  formatTime: (dateString: string) => string;
}

function CategorySection({
  title,
  icon,
  color,
  notifications,
  onMarkAsRead,
  onDelete,
  getTypeIcon,
  getSeverityColor,
  formatTime,
}: CategorySectionProps) {
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="border-b border-slate-800 last:border-b-0">
      <div className="px-4 py-2 bg-slate-800/20 border-b border-slate-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <span className={`text-xs font-semibold ${color}`}>
              {title} ({notifications.length})
            </span>
              </div>
          {unreadCount > 0 && (
            <span className="text-xs text-emerald-400 font-medium">{unreadCount} unread</span>
            )}
          </div>
        </div>
      <div className="divide-y divide-slate-800/50">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification._id}
            notification={notification}
            onMarkAsRead={onMarkAsRead}
            onDelete={onDelete}
            getTypeIcon={getTypeIcon}
            getSeverityColor={getSeverityColor}
            formatTime={formatTime}
          />
        ))}
      </div>
    </div>
  );
}

export default NotificationBell;

