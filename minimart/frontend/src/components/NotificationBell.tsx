import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Bell, X, Check, CheckCheck, AlertCircle, Info, AlertTriangle,
  Hotel, Package, TrendingUp, Calendar, Clock, Bed, ShoppingCart, CheckCircle2
} from 'lucide-react';
import { notifications } from '../lib/api';
import { Notification, NotificationSeverity, NotificationType } from '../types/notification';
import showToast from '../lib/toast';
import { useNavigate } from 'react-router-dom';

export function NotificationBell() {
  const [notificationList, setNotificationList] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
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

  // Group notifications by category
  const groupedNotifications = useMemo(() => {
    const groups: { hotel: Notification[]; inventory: Notification[]; sales: Notification[]; bookings: Notification[] } = {
      hotel: [],
      inventory: [],
      sales: [],
      bookings: [],
    };

    notificationList.forEach((notification) => {
      const hotelTypes: NotificationType[] = ['checkout_overdue', 'cleaning_required', 'room_occupied'];
      const inventoryTypes: NotificationType[] = ['low_stock'];
      const salesTypes: NotificationType[] = ['high_sale', 'payment_pending'];
      const bookingTypes: NotificationType[] = ['booking_created', 'booking_completed'];

      if (hotelTypes.includes(notification.type)) {
        groups.hotel.push(notification);
      } else if (inventoryTypes.includes(notification.type)) {
        groups.inventory.push(notification);
      } else if (salesTypes.includes(notification.type)) {
        groups.sales.push(notification);
      } else if (bookingTypes.includes(notification.type)) {
        groups.bookings.push(notification);
      }
    });

    return groups;
  }, [notificationList]);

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
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl z-50 max-h-[500px] flex flex-col">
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

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto">
            {notificationList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4">
                <Bell className="w-12 h-12 text-slate-600 mb-3 opacity-50" />
                <p className="text-sm text-slate-400">No notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {/* Hotel Notifications */}
                {groupedNotifications.hotel.length > 0 && (
                  <>
                    <div className="px-4 py-2 bg-slate-800/30 border-b border-slate-700">
                      <div className="flex items-center gap-2">
                        <Hotel className="w-3.5 h-3.5 text-blue-400" />
                        <span className="text-xs font-semibold text-blue-400">Hotel ({groupedNotifications.hotel.length})</span>
                      </div>
                    </div>
                    {groupedNotifications.hotel.map((notification) => (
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
                  </>
                )}

                {/* Inventory Notifications */}
                {groupedNotifications.inventory.length > 0 && (
                  <>
                    <div className="px-4 py-2 bg-slate-800/30 border-b border-slate-700">
                      <div className="flex items-center gap-2">
                        <Package className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-xs font-semibold text-amber-400">Inventory ({groupedNotifications.inventory.length})</span>
                      </div>
                    </div>
                    {groupedNotifications.inventory.map((notification) => (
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
                  </>
                )}

                {/* Sales Notifications */}
                {groupedNotifications.sales.length > 0 && (
                  <>
                    <div className="px-4 py-2 bg-slate-800/30 border-b border-slate-700">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-xs font-semibold text-emerald-400">Sales ({groupedNotifications.sales.length})</span>
                      </div>
                    </div>
                    {groupedNotifications.sales.map((notification) => (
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
                  </>
                )}

                {/* Bookings Notifications */}
                {groupedNotifications.bookings.length > 0 && (
                  <>
                    <div className="px-4 py-2 bg-slate-800/30 border-b border-slate-700">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-purple-400" />
                        <span className="text-xs font-semibold text-purple-400">Bookings ({groupedNotifications.bookings.length})</span>
                      </div>
                    </div>
                    {groupedNotifications.bookings.map((notification) => (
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
                  </>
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

export default NotificationBell;

