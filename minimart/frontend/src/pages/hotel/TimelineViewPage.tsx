import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Calendar, RefreshCw, Maximize2, Plus, Bed } from 'lucide-react';
import { hotel } from '../../lib/api';
import { TimelineRoom, TimelineBooking, Booking } from '../../types/hotel';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';
import BookingDetailModal from '../../components/hotel/BookingDetailModal';

type ZoomMode = 'day' | 'week' | 'month' | 'fit';

interface DragState {
  isDragging: boolean;
  bookingId: string | null;
  startX: number;
  startLeft: number;
  isResizing: 'left' | 'right' | null;
}

export function TimelineViewPage() {
  const navigate = useNavigate();
  const [timeline, setTimeline] = useState<TimelineRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [selectedBookingForModal, setSelectedBookingForModal] = useState<TimelineBooking | null>(null);
  const [zoomMode, setZoomMode] = useState<ZoomMode>('week');
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | null>(null);
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    bookingId: null,
    startX: 0,
    startLeft: 0,
    isResizing: null,
  });
  const [hoveredBooking, setHoveredBooking] = useState<string | null>(null);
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

      // Calculate date range based on zoom mode
      calculateDateRange(data, zoomMode);
    } catch (error) {
      console.error('Failed to fetch timeline:', error);
      showToast.error('Failed to load timeline');
    } finally {
      setLoading(false);
    }
  };

  const calculateDateRange = (data: TimelineRoom[], mode: ZoomMode) => {
    if (data.length === 0) {
      const today = new Date();
      setDateRange({ start: new Date(today), end: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000) });
      return;
    }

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
      const today = new Date();
      setDateRange({ start: new Date(today), end: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000) });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let start: Date;
    let end: Date;

    if (mode === 'fit') {
      const minDate = new Date(Math.min(...allDates.map((d) => d.getTime())));
      const maxDate = new Date(Math.max(...allDates.map((d) => d.getTime())));
      minDate.setDate(minDate.getDate() - 1);
      maxDate.setDate(maxDate.getDate() + 1);
      start = minDate;
      end = maxDate;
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

  const getDaysBetween = (start: Date | string | null, end: Date | string | null): number => {
    const startDate = ensureDate(start);
    const endDate = ensureDate(end);
    if (!startDate || !endDate) return 0;
    return Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getDatePosition = (date: Date | string | null): number => {
    if (!dateRange) return 0;
    const dateObj = ensureDate(date);
    if (!dateObj) return 0;
    const totalDays = getDaysBetween(dateRange.start, dateRange.end);
    if (totalDays === 0) return 0;
    const daysFromStart = getDaysBetween(dateRange.start, dateObj);
    return Math.max(0, Math.min(100, (daysFromStart / totalDays) * 100));
  };

  const getBookingWidth = (checkIn: Date | string | null, checkOut: Date | string | null): number => {
    if (!dateRange) return 0;
    const checkInDate = ensureDate(checkIn);
    const endDate = ensureDate(checkOut) || new Date();
    if (!checkInDate || !endDate) return 0;
    const totalDays = getDaysBetween(dateRange.start, dateRange.end);
    if (totalDays === 0) return 0;
    const bookingDays = getDaysBetween(checkInDate, endDate);
    return Math.max((bookingDays / totalDays) * 100, 2);
  };

  const getTodayPosition = (): number => {
    if (!dateRange) return 0;
    return getDatePosition(new Date());
  };

  const formatDate = (date: Date | string): string => {
    const d = ensureDate(date);
    if (!d) return '';
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };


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

  const handleEmptySlotClick = (room: TimelineRoom, date: Date) => {
    navigate(`/admin/hotel/checkin?room=${room.roomNumber}&date=${date.toISOString().split('T')[0]}`);
  };

  const handleDragStart = (e: React.MouseEvent, booking: TimelineBooking) => {
    e.preventDefault();
    e.stopPropagation();
    const checkIn = ensureDate(booking.checkInDate);
    if (!checkIn || !dateRange) return;

    const startLeft = getDatePosition(checkIn);
    setDragState({
      isDragging: true,
      bookingId: booking.bookingId,
      startX: e.clientX,
      startLeft,
      isResizing: null,
    });
  };

  const handleResizeStart = (e: React.MouseEvent, booking: TimelineBooking, side: 'left' | 'right') => {
    e.preventDefault();
    e.stopPropagation();
    const checkIn = ensureDate(booking.checkInDate);
    if (!checkIn || !dateRange) return;

    const startLeft = getDatePosition(checkIn);
    setDragState({
      isDragging: false,
      bookingId: booking.bookingId,
      startX: e.clientX,
      startLeft,
      isResizing: side,
    });
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!dragState.bookingId || !dateRange) return;

      const timelineRect = timelineRef.current?.getBoundingClientRect();
      if (!timelineRect) return;

      const deltaX = e.clientX - dragState.startX;
      const timelineWidth = timelineRect.width;
      const deltaPercent = (deltaX / timelineWidth) * 100;
      const totalDays = getDaysBetween(dateRange.start, dateRange.end);

      if (dragState.isDragging) {
        // Moving booking
        const newLeft = Math.max(0, Math.min(100, dragState.startLeft + deltaPercent));
        const newDaysFromStart = (newLeft / 100) * totalDays;
        const newCheckIn = new Date(dateRange.start);
        newCheckIn.setDate(newCheckIn.getDate() + Math.round(newDaysFromStart));
        // Update UI optimistically
      } else if (dragState.isResizing) {
        // Resizing booking
        // Update UI optimistically
      }
    },
    [dragState, dateRange]
  );

  const handleMouseUp = useCallback(async () => {
    if (!dragState.bookingId || !dateRange) {
      setDragState({ isDragging: false, bookingId: null, startX: 0, startLeft: 0, isResizing: null });
      return;
    }

    const booking = timeline
      .flatMap((r) => r.bookings)
      .find((b) => b.bookingId === dragState.bookingId);

    if (!booking) {
      setDragState({ isDragging: false, bookingId: null, startX: 0, startLeft: 0, isResizing: null });
      return;
    }

    const percent = (window as any).__dragPercent;
    const daysFromStart = (window as any).__dragDays;

    if (percent === undefined || daysFromStart === undefined) {
      setDragState({ isDragging: false, bookingId: null, startX: 0, startLeft: 0, isResizing: null });
      return;
    }

    try {
      if (dragState.isResizing === 'right') {
        // Extend/reduce checkout
        const newCheckOut = new Date(dateRange.start);
        newCheckOut.setDate(newCheckOut.getDate() + Math.round(daysFromStart));
        newCheckOut.setHours(23, 59, 59, 999);

        await hotel.adjustStay({
          bookingId: booking.bookingId,
          newCheckOutDate: newCheckOut.toISOString(),
        });
        showToast.success('Stay adjusted successfully');
      } else if (dragState.isDragging) {
        // Reschedule booking
        const checkIn = ensureDate(booking.checkInDate);
        const checkOut = ensureDate(booking.checkOutDate) || new Date();
        if (!checkIn) return;

        const nights = getDaysBetween(checkIn, checkOut);
        const newCheckIn = new Date(dateRange.start);
        newCheckIn.setDate(newCheckIn.getDate() + Math.round(daysFromStart));
        newCheckIn.setHours(12, 0, 0, 0);

        const newCheckOutDate = new Date(newCheckIn);
        newCheckOutDate.setDate(newCheckOutDate.getDate() + nights);
        newCheckOutDate.setHours(11, 0, 0, 0);

        await hotel.reschedule({
          bookingId: booking.bookingId,
          newCheckInDate: newCheckIn.toISOString(),
          newCheckOutDate: newCheckOutDate.toISOString(),
        });
        showToast.success('Booking rescheduled successfully');
      }

      await fetchTimeline();
    } catch (error: any) {
      showToast.error(error.response?.data?.message || 'Failed to update booking');
    } finally {
      setDragState({ isDragging: false, bookingId: null, startX: 0, startLeft: 0, isResizing: null });
      delete (window as any).__dragPercent;
      delete (window as any).__dragDays;
    }
  }, [dragState, timeline, dateRange]);

  useEffect(() => {
    if (dragState.bookingId) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [dragState.bookingId, handleMouseMove, handleMouseUp]);

  const generateDateColumns = useMemo(() => {
    if (!dateRange) return [];
    const columns: Date[] = [];
    const current = new Date(dateRange.start);
    const end = new Date(dateRange.end);

    while (current <= end) {
      columns.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return columns;
  }, [dateRange]);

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
          {/* Date Header */}
          {dateRange && (
            <div className="border-b border-slate-800 bg-slate-800/50">
              <div className="flex">
                <div className="w-48 sm:w-64 flex-shrink-0 p-4 border-r border-slate-800">
                  <p className="text-xs font-semibold text-slate-400 uppercase">Rooms</p>
                </div>
                <div className="flex-1 overflow-x-auto">
                  <div className="flex min-w-full" style={{ minWidth: `${generateDateColumns.length * 60}px` }}>
                    {generateDateColumns.map((date, idx) => {
                      const isToday =
                        date.toDateString() === new Date().toDateString();
                      return (
                        <div
                          key={idx}
                          className={`flex-shrink-0 p-2 text-center border-r border-slate-800 min-w-[60px] ${
                            isToday ? 'bg-emerald-500/10' : ''
                          }`}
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
            </div>
          )}

          {/* Scrollable Timeline */}
          <div
            ref={scrollContainerRef}
            className="overflow-x-auto overflow-y-auto max-h-[600px]"
            style={{ scrollbarWidth: 'thin' }}
          >
            <div ref={timelineRef} className="min-w-full">
              {timeline.map((room) => {
                return (
                  <div
                    key={room.roomId}
                    className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/20 transition-colors"
                  >
                    <div className="flex min-h-[100px] relative">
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

                      {/* Timeline Bar Container */}
                      <div className="flex-1 relative p-4 min-h-[100px]">
                        {/* Today Indicator */}
                        {dateRange && (
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-emerald-500 z-0"
                            style={{ left: `${getTodayPosition()}%` }}
                          >
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded">
                              Today
                            </div>
                          </div>
                        )}

                        {/* Date Grid Lines */}
                        <div className="absolute inset-0 flex">
                          {generateDateColumns.map((_, idx) => (
                            <div
                              key={idx}
                              className="flex-shrink-0 border-r border-slate-800/50"
                              style={{ width: `${100 / generateDateColumns.length}%` }}
                            />
                          ))}
                        </div>

                        {/* Bookings */}
                        {room.bookings.length === 0 ? (
                          <div
                            className="absolute inset-0 flex items-center justify-center cursor-pointer hover:bg-slate-800/30 transition-colors rounded"
                            onClick={() => {
                              const today = new Date();
                              handleEmptySlotClick(room, today);
                            }}
                          >
                            <div className="text-center">
                              <Plus className="w-6 h-6 text-slate-500 mx-auto mb-1" />
                              <p className="text-xs text-slate-500">Click to check-in</p>
                            </div>
                          </div>
                        ) : (
                          <div className="relative h-full">
                            {room.bookings.map((booking) => {
                              const checkIn = ensureDate(booking.checkInDate);
                              const checkOut = ensureDate(booking.checkOutDate) || new Date();
                              if (!checkIn) return null;

                              const left = getDatePosition(checkIn);
                              const width = getBookingWidth(checkIn, booking.checkOutDate);
                              const nights = booking.nights || getDaysBetween(checkIn, checkOut);
                              const isDragging = dragState.bookingId === booking.bookingId;

                              return (
                                <div
                                  key={booking.bookingId}
                                  className="absolute top-1/2 -translate-y-1/2 group"
                                  style={{
                                    left: `${left}%`,
                                    width: `${width}%`,
                                    minWidth: '80px',
                                    zIndex: isDragging ? 50 : hoveredBooking === booking.bookingId ? 20 : 10,
                                  }}
                                  onMouseEnter={() => setHoveredBooking(booking.bookingId)}
                                  onMouseLeave={() => setHoveredBooking(null)}
                                >
                                  {/* Booking Bar */}
                                  <div
                                    className={`h-10 rounded-lg shadow-lg cursor-move transition-all ${
                                      isDragging ? 'opacity-50 scale-105' : 'hover:scale-105'
                                    }`}
                                    style={{
                                      backgroundColor: booking.color,
                                    }}
                                    onClick={() => {
                                      if (!dragState.isDragging && !dragState.isResizing) {
                                        handleBookingClick(booking);
                                      }
                                    }}
                                    onMouseDown={(e) => {
                                      if (e.target === e.currentTarget || (e.target as HTMLElement).closest('.booking-bar')) {
                                        handleDragStart(e, booking);
                                      }
                                    }}
                                  >
                                    <div className="h-full flex items-center justify-center px-2">
                                      <span className="text-xs font-medium text-white truncate">
                                        {booking.customerName}
                                      </span>
                                    </div>

                                    {/* Resize Handles */}
                                    {!booking.checkOutDate && (
                                      <>
                                        <div
                                          className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/30 rounded-l-lg"
                                          onMouseDown={(e) => {
                                            e.stopPropagation();
                                            handleResizeStart(e, booking, 'left');
                                          }}
                                        />
                                        <div
                                          className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/30 rounded-r-lg"
                                          onMouseDown={(e) => {
                                            e.stopPropagation();
                                            handleResizeStart(e, booking, 'right');
                                          }}
                                        />
                                      </>
                                    )}
                                  </div>

                                  {/* Enhanced Tooltip */}
                                  {hoveredBooking === booking.bookingId && !isDragging && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 w-64">
                                      <div className="bg-slate-800 text-white rounded-xl p-4 shadow-2xl border border-slate-700">
                                        <div className="space-y-2">
                                          <div>
                                            <p className="text-xs text-slate-400 mb-1">Guest</p>
                                            <p className="font-semibold text-white">{booking.customerName}</p>
                                          </div>
                                          <div>
                                            <p className="text-xs text-slate-400 mb-1">Room</p>
                                            <p className="text-white">{room.roomNumber}</p>
                                          </div>
                                          <div>
                                            <p className="text-xs text-slate-400 mb-1">Stay</p>
                                            <p className="text-white">
                                              {formatDate(checkIn)} → {formatDate(checkOut)}
                                            </p>
                                          </div>
                                          <div>
                                            <p className="text-xs text-slate-400 mb-1">Nights</p>
                                            <p className="text-white">{nights}</p>
                                          </div>
                                          {booking.reasonForVisit && (
                                            <div>
                                              <p className="text-xs text-slate-400 mb-1">Reason</p>
                                              <p className="text-white">{booking.reasonForVisit}</p>
                                            </div>
                                          )}
                                        </div>
                                        <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-slate-700">
                                          <button
                                            onClick={() => {
                                              handleBookingClick(booking);
                                            }}
                                            className="w-full px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-medium rounded-lg transition-colors"
                                          >
                                            View Booking
                                          </button>
                                          {!booking.checkOutDate && (
                                            <>
                                              <button
                                                onClick={() => {
                                                  navigate(`/admin/hotel/checkout?bookingId=${booking.bookingId}`);
                                                }}
                                                className="w-full px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium rounded-lg transition-colors"
                                              >
                                                Checkout
                                              </button>
                                              <button
                                                onClick={() => {
                                                  navigate(`/admin/pos?bookingId=${booking.bookingId}`);
                                                }}
                                                className="w-full px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium rounded-lg transition-colors"
                                              >
                                                Add Charge
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Booking Detail Modal */}
      {selectedBooking && selectedBookingForModal && (
        <BookingDetailModal
          booking={selectedBooking}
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
