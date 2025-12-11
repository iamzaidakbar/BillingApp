import { useState, useEffect, useRef } from 'react';
import { Calendar, RefreshCw, Info } from 'lucide-react';
import { hotel } from '../../lib/api';
import { TimelineRoom, TimelineBooking } from '../../types/hotel';
import showToast from '../../lib/toast';

export function TimelineViewPage() {
  const [timeline, setTimeline] = useState<TimelineRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<TimelineBooking | null>(null);
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | null>(null);
  
  // Helper to ensure we have a valid Date object
  const ensureDate = (date: Date | string | null | undefined): Date | null => {
    if (!date) return null;
    if (date instanceof Date) {
      return isNaN(date.getTime()) ? null : date;
    }
    const parsed = new Date(date);
    return isNaN(parsed.getTime()) ? null : parsed;
  };
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const fetchTimeline = async () => {
    try {
      setLoading(true);
      const data = await hotel.timeline.get();
      setTimeline(data);

      // Calculate date range from all bookings
      if (data.length > 0) {
        const allDates: Date[] = [];
        data.forEach((room) => {
          room.bookings.forEach((booking) => {
            const checkIn = new Date(booking.checkInDate);
            if (!isNaN(checkIn.getTime())) {
              allDates.push(checkIn);
            }
            if (booking.checkOutDate) {
              const checkOut = new Date(booking.checkOutDate);
              if (!isNaN(checkOut.getTime())) {
                allDates.push(checkOut);
              }
            } else {
              allDates.push(new Date()); // Use today for active bookings
            }
          });
        });

        if (allDates.length > 0) {
          const validDates = allDates.filter((d) => !isNaN(d.getTime()));
          if (validDates.length > 0) {
            const minDate = new Date(Math.min(...validDates.map((d) => d.getTime())));
            const maxDate = new Date(Math.max(...validDates.map((d) => d.getTime())));
            // Add padding
            minDate.setDate(minDate.getDate() - 1);
            maxDate.setDate(maxDate.getDate() + 1);
            setDateRange({ start: minDate, end: maxDate });
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch timeline:', error);
      showToast.error('Failed to load timeline');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, []);

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  const getDaysBetween = (start: Date | string | null, end: Date | string | null): number => {
    const startDate = ensureDate(start);
    const endDate = ensureDate(end);
    
    if (!startDate || !endDate) {
      return 0;
    }
    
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
    
    if (!checkInDate || !endDate) {
      return 0;
    }
    
    const totalDays = getDaysBetween(dateRange.start, dateRange.end);
    if (totalDays === 0) return 0;
    
    const bookingDays = getDaysBetween(checkInDate, endDate);
    return Math.max((bookingDays / totalDays) * 100, 2); // Minimum 2% width
  };

  const getBookingLeft = (checkIn: Date | string | null): number => {
    return getDatePosition(checkIn);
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
          <p className="text-sm text-slate-400 mt-1">Room occupancy Gantt chart</p>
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
            <div className="p-4 border-b border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-slate-400">
                  {formatDate(dateRange.start)} - {formatDate(dateRange.end)}
                </p>
                <p className="text-xs text-slate-500">
                  {getDaysBetween(dateRange.start, dateRange.end)} days
                </p>
              </div>
            </div>
          )}

          {/* Scrollable Timeline */}
          <div
            ref={scrollContainerRef}
            className="overflow-x-auto overflow-y-auto max-h-[600px]"
            style={{ scrollbarWidth: 'thin' }}
          >
            <div className="min-w-full">
              {timeline.map((room) => (
                <div
                  key={room.roomId}
                  className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex min-h-[80px]">
                    {/* Room Info */}
                    <div className="w-48 sm:w-64 flex-shrink-0 p-4 border-r border-slate-800 bg-slate-800/30">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                          <Calendar className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">Room {room.roomNumber}</p>
                          <p className="text-xs text-slate-400 capitalize">{room.type}</p>
                          <p className="text-xs text-slate-500 mt-1 capitalize">{room.status}</p>
                        </div>
                      </div>
                    </div>

                    {/* Timeline Bar Container */}
                    <div className="flex-1 relative p-4 min-h-[80px]">
                      {room.bookings.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                          No bookings
                        </div>
                      ) : (
                        <div className="relative h-full">
                          {room.bookings.map((booking, index) => {
                            const checkIn = ensureDate(booking.checkInDate);
                            const checkOut = ensureDate(booking.checkOutDate) || new Date();
                            
                            // Validate dates
                            if (!checkIn) {
                              return null;
                            }
                            
                            const left = getBookingLeft(checkIn);
                            const width = getBookingWidth(checkIn, booking.checkOutDate);
                            const nights = getDaysBetween(checkIn, checkOut);

                            return (
                              <div
                                key={index}
                                className="absolute top-1/2 -translate-y-1/2 h-8 rounded-lg cursor-pointer transition-all hover:scale-105 hover:z-10 group"
                                style={{
                                  left: `${left}%`,
                                  width: `${width}%`,
                                  minWidth: '60px',
                                }}
                                onClick={() => setSelectedBooking(booking)}
                                title={`${booking.customerName} - ${checkIn ? formatDate(checkIn) : 'N/A'} to ${checkOut ? formatDate(checkOut) : 'Active'} (${nights} nights)`}
                              >
                                <div
                                  className={`h-full rounded-lg flex items-center justify-center text-xs font-medium text-white px-2 shadow-lg ${
                                    booking.status === 'active'
                                      ? 'bg-blue-500 hover:bg-blue-600'
                                      : 'bg-slate-600 hover:bg-slate-500'
                                  }`}
                                >
                                  <span className="truncate">{booking.customerName}</span>
                                </div>
                                {/* Tooltip on hover */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20">
                                  <div className="bg-slate-800 text-white text-xs rounded-lg p-2 shadow-xl border border-slate-700 whitespace-nowrap">
                                    <p className="font-semibold">{booking.customerName}</p>
                                    <p className="text-slate-300">
                                      {formatDate(checkIn)} - {formatDate(checkOut)}
                                    </p>
                                    <p className="text-slate-400">{nights} nights</p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-700">
              <h3 className="text-lg font-semibold text-white">Booking Details</h3>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                ×
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <p className="text-xs text-slate-400 mb-1">Customer</p>
                <p className="text-white font-medium">{selectedBooking.customerName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">Check-In</p>
                <p className="text-white">{formatDate(new Date(selectedBooking.checkInDate))}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">Check-Out</p>
                <p className="text-white">
                  {selectedBooking.checkOutDate
                    ? formatDate(new Date(selectedBooking.checkOutDate))
                    : 'Active (No checkout date)'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">Status</p>
                <span
                  className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    selectedBooking.status === 'active'
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'bg-slate-500/20 text-slate-400'
                  }`}
                >
                  {selectedBooking.status === 'active' ? 'Active' : 'Completed'}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-700">
                <button
                  onClick={() => {
                    // Navigate to booking details
                    showToast.info('Navigate to booking details');
                    setSelectedBooking(null);
                  }}
                  className="w-full px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px] flex items-center justify-center gap-2"
                >
                  <Info className="w-4 h-4" />
                  View Full Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TimelineViewPage;

