import { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar, RefreshCw, Maximize2, Plus, Bed } from 'lucide-react';
import { hotel } from '../../lib/api';
import { TimelineRoom, TimelineBooking, Booking } from '../../types/hotel';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';
import BookingDetailModal from '../../components/hotel/BookingDetailModal';

type ZoomMode = 'day' | 'week' | 'month' | 'fit';

const DAY_WIDTH = 60; // Fixed width per day column

// Status color mapping with opacity
const STATUS_COLORS: Record<string, { bg: string; border: string }> = {
  active: { bg: 'rgba(59, 130, 246, 0.85)', border: 'rgba(59, 130, 246, 0.5)' }, // blue
  upcoming: { bg: 'rgba(34, 197, 94, 0.85)', border: 'rgba(34, 197, 94, 0.5)' }, // green
  overdue: { bg: 'rgba(249, 115, 22, 0.85)', border: 'rgba(249, 115, 22, 0.5)' }, // orange
  completed: { bg: 'rgba(156, 163, 175, 0.85)', border: 'rgba(156, 163, 175, 0.5)' }, // gray
  maintenance: { bg: 'rgba(220, 38, 38, 0.7)', border: 'rgba(220, 38, 38, 0.4)' }, // red
};

interface TooltipState {
  booking: TimelineBooking;
  room: TimelineRoom;
  x: number;
  y: number;
  miniMartTotal?: number;
}

export function TimelineViewPage() {
  const navigate = useNavigate();
  const [timeline, setTimeline] = useState<TimelineRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [selectedBookingForModal, setSelectedBookingForModal] = useState<TimelineBooking | null>(null);
  const [zoomMode, setZoomMode] = useState<ZoomMode>('month');
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const ensureDate = (date: Date | string | null | undefined): Date | null => {
    if (!date) return null;
    if (date instanceof Date) {
      return isNaN(date.getTime()) ? null : date;
    }
    const parsed = new Date(date);
    return isNaN(parsed.getTime()) ? null : parsed;
  };

  const fetchTimeline = async () => {
    try {
      setLoading(true);
      const data = await hotel.timeline.get();
      setTimeline(data);
      calculateDateRange(data, zoomMode);
    } catch (error) {
      console.error('Failed to fetch timeline:', error);
      showToast.error('Failed to load timeline');
    } finally {
      setLoading(false);
    }
  };

  const calculateDateRange = (data: TimelineRoom[], mode: ZoomMode) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let start: Date;
    let end: Date;

    if (mode === 'fit') {
      const allDates: Date[] = [];
      data.forEach((room) => {
        room.bookings.forEach((booking) => {
          const checkIn = ensureDate(booking.checkInDate);
          if (checkIn) allDates.push(checkIn);
          const checkOut = booking.checkOutDate ? ensureDate(booking.checkOutDate) : new Date();
          if (checkOut) allDates.push(checkOut);
        });
      });

      if (allDates.length === 0) {
        start = new Date(today);
        end = new Date(today);
        end.setDate(end.getDate() + 7);
      } else {
        const minDate = new Date(Math.min(...allDates.map((d) => d.getTime())));
        const maxDate = new Date(Math.max(...allDates.map((d) => d.getTime())));
        minDate.setDate(minDate.getDate() - 1);
        maxDate.setDate(maxDate.getDate() + 1);
        start = minDate;
        end = maxDate;
      }
    } else if (mode === 'day') {
      start = new Date(today);
      end = new Date(today);
      end.setDate(end.getDate() + 1);
    } else if (mode === 'week') {
      start = new Date(today);
      const dayOfWeek = start.getDay();
      start.setDate(start.getDate() - dayOfWeek);
      end = new Date(start);
      end.setDate(end.getDate() + 7);
    } else {
      // month
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    }

    setDateRange({ start, end });
  };

  useEffect(() => {
    fetchTimeline();
  }, []);

  useEffect(() => {
    if (timeline.length > 0) {
      calculateDateRange(timeline, zoomMode);
    }
  }, [zoomMode]);

  // Generate date array for grid
  const timelineDates = useMemo(() => {
    if (!dateRange) return [];
    const dates: Date[] = [];
    const current = new Date(dateRange.start);
    const end = new Date(dateRange.end);

    while (current < end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }, [dateRange]);

  // Get date index in timeline
  const getDateIndex = (date: Date | string | null): number => {
    if (!dateRange || timelineDates.length === 0) return 0;
    const dateObj = ensureDate(date);
    if (!dateObj) return 0;

    const dateStr = dateObj.toDateString();
    return timelineDates.findIndex((d) => d.toDateString() === dateStr);
  };

  // Get today index
  const todayIndex = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return getDateIndex(today);
  }, [timelineDates]);

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'occupied':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'cleaning':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'maintenance':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    }
  };

  // Get booking color
  const getBookingColor = (status: string): { bg: string; border: string } => {
    return STATUS_COLORS[status] || STATUS_COLORS.active;
  };

  // Format customer name (first name + last initial)
  const formatCustomerName = (fullName: string): string => {
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1][0]}.`;
  };

  const handleBookingClick = async (booking: TimelineBooking) => {
    try {
      const fullBooking = await hotel.bookings.getById(booking.bookingId);
      setSelectedBooking(fullBooking);
      setSelectedBookingForModal(booking);
    } catch (error) {
      console.error('Failed to fetch booking details:', error);
      showToast.error('Failed to load booking details');
    }
  };

  const handleEmptySlotClick = (room: TimelineRoom, dateIndex: number, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    if (dateIndex < 0 || dateIndex >= timelineDates.length) return;
    const date = timelineDates[dateIndex];
    navigate(`/admin/hotel/checkin?room=${room.roomNumber}&date=${date.toISOString().split('T')[0]}`);
  };

  const handleBookingHover = async (e: React.MouseEvent, booking: TimelineBooking, room: TimelineRoom) => {
    // Try to fetch mini-mart total for tooltip
    let miniMartTotal: number | undefined;
    try {
      const invoiceData = await hotel.bookings.getInvoice(booking.bookingId).catch(() => null);
      if (invoiceData) {
        miniMartTotal = invoiceData.totals?.miniMartTotal || 0;
      }
    } catch (error) {
      // Ignore errors, tooltip will work without mini-mart info
    }

    setTooltip({
      booking,
      room,
      x: e.clientX,
      y: e.clientY,
      miniMartTotal,
    });
  };

  const handleBookingLeave = () => {
    setTooltip(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400">Loading timeline...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Timeline View</h1>
          <p className="text-sm text-slate-400 mt-1">Interactive Gantt chart for room bookings</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1">
            <button
              onClick={() => setZoomMode('day')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors min-h-[44px] ${
                zoomMode === 'day'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setZoomMode('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors min-h-[44px] ${
                zoomMode === 'week'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setZoomMode('month')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors min-h-[44px] ${
                zoomMode === 'month'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setZoomMode('fit')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors min-h-[44px] ${
                zoomMode === 'fit'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
              title="Fit to content"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
          <button
            onClick={fetchTimeline}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors disabled:opacity-50 min-h-[44px]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Timeline */}
      {timeline.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <Calendar className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No bookings found</p>
            <p className="text-sm">Bookings will appear here</p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div ref={scrollContainerRef} className="overflow-x-auto overflow-y-auto max-h-[80vh]">
            <div ref={timelineRef} className="inline-block min-w-full" style={{ width: `${timelineDates.length * DAY_WIDTH}px` }}>
              {/* Date Header - Sticky */}
              <div className="sticky top-0 z-20 bg-slate-800/95 backdrop-blur-sm border-b border-slate-700">
                <div className="flex">
                  {/* Room Header Cell */}
                  <div className="w-48 sm:w-64 flex-shrink-0 p-4 border-r border-slate-700">
                    <p className="text-xs font-semibold text-slate-400 uppercase">Rooms</p>
                  </div>
                  {/* Date Columns */}
                  <div className="flex" style={{ minWidth: `${timelineDates.length * DAY_WIDTH}px` }}>
                    {timelineDates.map((date, idx) => {
                      const isToday = idx === todayIndex && todayIndex >= 0;
                      return (
                        <div
                          key={idx}
                          className="flex-shrink-0 border-r border-slate-700 p-2 text-center"
                          style={{ width: `${DAY_WIDTH}px`, minWidth: `${DAY_WIDTH}px` }}
                        >
                          <p className={`text-xs ${isToday ? 'text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                            {date.toLocaleDateString('en-IN', { day: 'numeric' })}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {date.toLocaleDateString('en-IN', { month: 'short' })}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Room Rows */}
              {timeline.map((room) => (
                <div key={room.roomId} className="border-b border-slate-800 last:border-b-0">
                  <div className="flex relative min-h-[100px]">
                    {/* Room Info - Sticky */}
                    <div className="w-48 sm:w-64 flex-shrink-0 p-4 border-r border-slate-800 bg-slate-800/30 sticky left-0 z-10">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Bed className="w-4 h-4 text-emerald-400" />
                          <p className="font-semibold text-white">Room {room.roomNumber}</p>
                        </div>
                        <p className="text-xs text-slate-400 capitalize">{room.type}</p>
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-medium border ${getStatusBadgeColor(
                            room.status
                          )}`}
                        >
                          {room.status}
                        </span>
                        {room.occupantName && (
                          <p className="text-xs text-blue-400 mt-1">Occupied by: {room.occupantName}</p>
                        )}
                      </div>
                    </div>

                    {/* Timeline Grid Container */}
                    <div
                      className="flex-1 relative"
                      style={{ minWidth: `${timelineDates.length * DAY_WIDTH}px` }}
                    >
                      {/* Today Indicator */}
                      {todayIndex >= 0 && (
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-emerald-500 z-0 pointer-events-none"
                          style={{ left: `${todayIndex * DAY_WIDTH}px` }}
                        >
                          <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded">
                            Today
                          </div>
                        </div>
                      )}

                      {/* Date Grid Cells - Clickable (z-index: 1) */}
                      <div className="absolute inset-0 flex" style={{ zIndex: 1 }}>
                        {timelineDates.map((date, idx) => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const dateObj = new Date(date);
                          dateObj.setHours(0, 0, 0, 0);
                          const isFuture = dateObj >= today;
                          const hasBooking = room.bookings.some((b) => {
                            const checkIn = ensureDate(b.checkInDate);
                            if (!checkIn) return false;
                            const checkInIndex = getDateIndex(checkIn);
                            const checkOutIndex = b.checkOutDate ? getDateIndex(b.checkOutDate) : timelineDates.length - 1;
                            return idx >= checkInIndex && idx <= checkOutIndex;
                          });

                          return (
                            <div
                              key={idx}
                              className="flex-shrink-0 relative border-r border-slate-800/50"
                              style={{ width: `${DAY_WIDTH}px`, minWidth: `${DAY_WIDTH}px`, zIndex: 1, pointerEvents: 'auto' }}
                            >
                              {/* Clickable area for future dates */}
                              {isFuture && !hasBooking && (
                                <div
                                  className="absolute inset-0 cursor-pointer hover:bg-slate-800/20 transition-colors"
                                  onClick={(e) => handleEmptySlotClick(room, idx, e)}
                                  style={{ pointerEvents: 'auto', zIndex: 1 }}
                                >
                                  <div className="h-full flex items-center justify-center">
                                    <Plus className="w-4 h-4 text-slate-600 opacity-0 hover:opacity-100 transition-opacity" />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Booking Bars - Static (z-index: 2) */}
                      {room.bookings.map((booking) => {
                        const checkIn = ensureDate(booking.checkInDate);
                        if (!checkIn) return null;

                        const checkInIndex = getDateIndex(checkIn);
                        const checkOutIndex = booking.checkOutDate ? getDateIndex(booking.checkOutDate) : timelineDates.length - 1;
                        const nights = booking.nights || Math.max(1, checkOutIndex - checkInIndex + 1);

                        // Calculate position and width - PERFECT SNAP TO GRID
                        const left = checkInIndex * DAY_WIDTH;
                        const width = nights * DAY_WIDTH;

                        // Clamp to timeline bounds
                        const clampedLeft = Math.max(0, left);
                        const maxWidth = timelineDates.length * DAY_WIDTH - clampedLeft;
                        const clampedWidth = Math.min(width, maxWidth);

                        if (clampedWidth <= 0) return null;

                        const colors = getBookingColor(booking.status);
                        const customerShortName = formatCustomerName(booking.customerName);

                        return (
                          <div
                            key={booking.bookingId}
                            className="absolute top-1/2 -translate-y-1/2"
                            style={{
                              left: `${clampedLeft}px`,
                              width: `${clampedWidth}px`,
                              pointerEvents: 'auto',
                              zIndex: 2,
                            }}
                            onMouseEnter={(e) => handleBookingHover(e, booking, room)}
                            onMouseLeave={handleBookingLeave}
                            onMouseMove={(e) => {
                              if (tooltip?.booking.bookingId === booking.bookingId) {
                                setTooltip({
                                  ...tooltip,
                                  x: e.clientX,
                                  y: e.clientY,
                                });
                              }
                            }}
                          >
                            {/* Booking Tile */}
                            <div
                              className="booking-tile h-10 rounded-lg shadow-lg cursor-pointer relative flex flex-col justify-center px-2"
                              style={{
                                backgroundColor: colors.bg,
                                border: `1px solid ${colors.border}`,
                                opacity: 0.88,
                                backdropFilter: 'blur(2px)',
                                boxShadow: '0 6px 18px rgba(2,6,23,0.08)',
                                transition: 'transform 0.12s ease, box-shadow 0.12s ease, opacity 0.12s ease',
                              }}
                              onClick={() => handleBookingClick(booking)}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.opacity = '1';
                                e.currentTarget.style.boxShadow = '0 10px 26px rgba(2,6,23,0.12)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.opacity = '0.88';
                                e.currentTarget.style.boxShadow = '0 6px 18px rgba(2,6,23,0.08)';
                              }}
                            >
                              {/* Top line: Room Number + Type badge */}
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold text-white truncate">
                                  {room.roomNumber}
                                </span>
                                <span className="text-[10px] px-1 py-0.5 rounded bg-white/20 text-white whitespace-nowrap">
                                  {room.type}
                                </span>
                              </div>
                              {/* Second line: Customer name + nights */}
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] text-white/90 truncate">
                                  {customerShortName}
                                </span>
                                <span className="text-[10px] text-white/80 whitespace-nowrap">
                                  {nights} {nights === 1 ? 'night' : 'nights'}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Hover Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 bg-slate-800 text-white rounded-lg p-3 shadow-2xl border border-slate-700 pointer-events-none"
          style={{
            left: `${tooltip.x + 10}px`,
            top: `${tooltip.y + 10}px`,
            maxWidth: '280px',
          }}
        >
          <div className="space-y-1.5 text-sm">
            <div>
              <p className="font-semibold text-white">{tooltip.booking.customerName}</p>
            </div>
            <div>
              <p className="text-slate-300 text-xs">
                {new Date(tooltip.booking.checkInDate).toLocaleDateString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                })}{' '}
                →{' '}
                {tooltip.booking.checkOutDate
                  ? new Date(tooltip.booking.checkOutDate).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'Active'}
              </p>
            </div>
            <div>
              <p className="text-slate-300 text-xs">
                {tooltip.booking.nights || 1} {tooltip.booking.nights === 1 ? 'night' : 'nights'}
              </p>
            </div>
            {tooltip.miniMartTotal !== undefined && tooltip.miniMartTotal > 0 && (
              <div>
                <p className="text-slate-300 text-xs">
                  Desi Zaika charges: {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(tooltip.miniMartTotal)}
                </p>
              </div>
            )}
            <div className="pt-1 border-t border-slate-700">
              <p className="text-xs text-slate-400">Click to view details</p>
            </div>
          </div>
        </div>
      )}

      {/* Booking Detail Modal */}
      {selectedBooking && selectedBookingForModal && (
        <BookingDetailModal
          booking={selectedBooking}
          timelineBooking={selectedBookingForModal}
          onClose={() => {
            setSelectedBooking(null);
            setSelectedBookingForModal(null);
          }}
          onUpdate={fetchTimeline}
        />
      )}
    </div>
  );
}

export default TimelineViewPage;
