import { useState, useEffect } from 'react';
import { RefreshCw, Calendar, Filter } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Booking } from '../../types/hotel';
import showToast from '../../lib/toast';

export function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    fetchBookings();
  }, [filter]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      let data: Booking[];
      if (filter === 'active') {
        data = await hotel.bookings.getActive();
      } else if (filter === 'completed') {
        data = await hotel.bookings.getHistory();
      } else {
        const [active, history] = await Promise.all([
          hotel.bookings.getActive(),
          hotel.bookings.getHistory(),
        ]);
        data = [...active, ...history];
      }
      setBookings(data);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      showToast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Bookings</h1>
          <p className="text-sm text-slate-400 mt-1">View all hotel bookings</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={fetchBookings}
            disabled={loading}
            className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Filter className="w-4 h-4 text-slate-400" />
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors min-h-[44px] ${
            filter === 'all'
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('active')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors min-h-[44px] ${
            filter === 'active'
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setFilter('completed')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors min-h-[44px] ${
            filter === 'completed'
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          Completed
        </button>
      </div>

      {/* Bookings Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400">Loading bookings...</p>
          </div>
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <Calendar className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No bookings found</p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Customer</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Room</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Check-In</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden md:table-cell">Check-Out</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Status</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Paid</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Amount</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => {
                  const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
                  const room = typeof booking.roomId === 'object' ? booking.roomId : null;
                  const isActive = !booking.checkOutDate;
                  
                  // Calculate totals
                  const checkInDate = new Date(booking.checkInDate);
                  const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
                  const diffTime = checkOutDate.getTime() - checkInDate.getTime();
                  const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                  const roomPricePerNight = room?.pricePerNight || 0;
                  const roomTotal = nights * roomPricePerNight;
                  const miniMartTotal = booking.miniMartTotal || 0;
                  const grandTotal = roomTotal + miniMartTotal;
                  
                  // Use calculated totals if available (from backend)
                  const calculatedTotals = (booking as any)._calculatedTotals;
                  const displayTotal = calculatedTotals?.grandTotal || grandTotal;
                  const displayRoomTotal = calculatedTotals?.roomTotal || roomTotal;
                  const displayMiniMartTotal = calculatedTotals?.miniMartTotal || miniMartTotal;
                  const totalPaid = calculatedTotals?.totalPaid || 0;

                  return (
                    <tr
                      key={booking._id}
                      className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <p className="font-medium text-white text-sm">{customer?.fullName || 'Unknown'}</p>
                        <p className="text-xs text-slate-500">{customer?.phone || ''}</p>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <span className="text-slate-300 text-sm">{room?.roomNumber || 'N/A'}</span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <span className="text-slate-300 text-sm">{formatDate(booking.checkInDate)}</span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 hidden md:table-cell">
                        <span className="text-slate-300 text-sm">
                          {booking.checkOutDate ? formatDate(booking.checkOutDate) : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <div className="flex flex-col gap-1">
                          {isActive ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 w-fit">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-500/20 text-slate-400 border border-slate-500/30 w-fit">
                              Completed
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium w-fit ${
                              booking.paymentStatus === 'paid'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : booking.paymentStatus === 'partial'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : 'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}
                          >
                            {booking.paymentStatus.toUpperCase()}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-right">
                        <div className="flex flex-col items-end">
                          {totalPaid > 0 ? (
                            <>
                              <span className="font-semibold text-blue-400 text-sm">
                                ₹{totalPaid.toLocaleString()}
                              </span>
                              {totalPaid >= displayTotal && (
                                <span className="text-xs text-emerald-400 mt-0.5">Fully Paid</span>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-500 text-sm">₹0</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-right">
                        <div className="flex flex-col items-end">
                          <span className="font-semibold text-emerald-400 text-sm">
                            ₹{displayTotal.toLocaleString()}
                          </span>
                          {(displayMiniMartTotal > 0 || displayRoomTotal > 0) && (
                            <span className="text-xs text-slate-500 mt-0.5">
                              Room: ₹{displayRoomTotal.toLocaleString()}
                              {displayMiniMartTotal > 0 && ` + MiniMart: ₹${displayMiniMartTotal.toLocaleString()}`}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingsPage;

