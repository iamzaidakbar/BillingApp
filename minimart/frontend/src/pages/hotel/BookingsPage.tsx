import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search, Eye, X, Edit, ArrowUpDown, ArrowUp, ArrowDown, Calendar } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Booking } from '../../types/hotel';
import showToast from '../../lib/toast';
import { BookingDetailModal } from '../../components/hotel/BookingDetailModal';
import CancelBookingModal from '../../components/hotel/CancelBookingModal';
import EditBookingModal from '../../components/hotel/EditBookingModal';
import { DateTimePicker } from '../../components/ui/DateTimePicker';
import { Loader } from '../../components/ui/Loader';
import { useRole } from '../../hooks/useRole';
import { ActiveFilters } from '../../components/ui/FilterSection';

type FilterType = 'all' | 'active' | 'checked-out' | 'cancelled';
type SortField = 'checkInDate' | 'totalAmount' | 'balanceDue';
type SortDirection = 'asc' | 'desc';

export function BookingsPage() {
  const { isAdmin } = useRole();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('checkInDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [bookingToEdit, setBookingToEdit] = useState<Booking | null>(null);
  const [bookingToExtend, setBookingToExtend] = useState<Booking | null>(null);
  const [newCheckoutDate, setNewCheckoutDate] = useState('');
  const [extendingCheckout, setExtendingCheckout] = useState(false);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Get URL params for filtering
  const customerIdFilter = searchParams.get('customerId');
  const bookingIdFilter = searchParams.get('bookingId');

  // Initialize search query from URL params (optional - for better UX)
  useEffect(() => {
    if (bookingIdFilter && !searchQuery) {
      // Set search query to show the booking ID being filtered
      setSearchQuery(bookingIdFilter);
    }
  }, [bookingIdFilter]);

  useEffect(() => {
    fetchBookings();
    // Check for overdue checkouts on page load
    if (filter === 'active') {
      // Only check when viewing active bookings
      import('../../lib/api').then(({ notifications }) => {
        notifications.checkOverdue().catch((err) => {
          // Silently fail - this is just a background check
          if (import.meta.env.DEV) {
            console.log('Overdue check failed (non-critical):', err);
          }
        });
      });
    }
  }, [filter, page, limit, searchQuery, customerIdFilter, bookingIdFilter]);

  // Reset to page 1 when filter or search changes
  useEffect(() => {
    setPage(1);
  }, [filter, searchQuery]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      
      const statusMap: Record<FilterType, 'ACTIVE' | 'CHECKED_OUT' | 'CANCELLED' | undefined> = {
        'all': undefined,
        'active': 'ACTIVE',
        'checked-out': 'CHECKED_OUT',
        'cancelled': 'CANCELLED',
      };

      // If filtering by customerId, fetch all bookings (not paginated)
      // to ensure we get all matching results for client-side filtering
      // For bookingId, we can use the search query which the backend supports
      if (customerIdFilter) {
        const allBookings = await hotel.bookings.getAll(statusMap[filter]);
        setBookings(allBookings);
        // We'll calculate the count after filtering
        setTotalCount(allBookings.length);
        setTotalPages(1);
      } else {
        // Normal paginated fetch
        // Use bookingIdFilter in search if provided, otherwise use searchQuery
        const searchTerm = bookingIdFilter || searchQuery.trim() || undefined;
        const result = await hotel.bookings.getAllPaginated({
          status: statusMap[filter],
          search: searchTerm,
          page,
          limit,
        });
        
        setBookings(result.data);
        setTotalCount(result.totalCount);
        setTotalPages(result.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      showToast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  // Filter bookings by customerId and/or bookingId from URL params
  // Note: bookingId filtering can also be handled via search query in fetchBookings,
  // but we also filter client-side to ensure accuracy
  const filteredBookings = useMemo(() => {
    let filtered = [...bookings];

    // Filter by customerId if provided in URL
    if (customerIdFilter) {
      filtered = filtered.filter((booking) => {
        const customerId = typeof booking.customerId === 'object' 
          ? booking.customerId._id 
          : booking.customerId;
        return customerId === customerIdFilter;
      });
    }

    // Filter by bookingId if provided in URL (in addition to customerId filter if both are set)
    if (bookingIdFilter) {
      filtered = filtered.filter((booking) => 
        booking._id === bookingIdFilter || booking._id.includes(bookingIdFilter)
      );
    }

    return filtered;
  }, [bookings, customerIdFilter, bookingIdFilter]);

  // Client-side sorting (since backend doesn't support sort params yet)
  const sortedBookings = useMemo(() => {
    return [...filteredBookings].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      if (sortField === 'checkInDate') {
        aValue = new Date(a.checkInDate).getTime();
        bValue = new Date(b.checkInDate).getTime();
      } else if (sortField === 'totalAmount') {
        aValue = calculateTotalPayable(a);
        bValue = calculateTotalPayable(b);
      } else if (sortField === 'balanceDue') {
        aValue = calculateBalanceDue(a);
        bValue = calculateBalanceDue(b);
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });
  }, [filteredBookings, sortField, sortDirection]);

  const clearFilters = () => {
    setSearchParams({});
    setSearchQuery('');
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleViewDetails = async (booking: Booking) => {
    try {
      // Fetch full booking details
      const fullBooking = await hotel.bookings.getById(booking._id);
      setSelectedBooking(fullBooking);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Failed to fetch booking details:', error);
      showToast.error('Failed to load booking details');
    }
  };

  const handleCancelClick = (booking: Booking) => {
    setBookingToCancel(booking);
    setShowCancelModal(true);
  };

  const handleEditClick = async (booking: Booking) => {
    try {
      // Fetch full booking details
      const fullBooking = await hotel.bookings.getById(booking._id);
      setBookingToEdit(fullBooking);
      setShowEditModal(true);
    } catch (error) {
      console.error('Failed to fetch booking details:', error);
      showToast.error('Failed to load booking details');
    }
  };

  const handleExtendClick = async (booking: Booking) => {
    try {
      // Fetch full booking details
      const fullBooking = await hotel.bookings.getById(booking._id);
      setBookingToExtend(fullBooking);
      // Set default to current expected checkout date or tomorrow
      const defaultDate = fullBooking.expectedCheckOutAt 
        ? new Date(fullBooking.expectedCheckOutAt).toISOString().slice(0, 16)
        : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
      setNewCheckoutDate(defaultDate);
      setShowExtendModal(true);
    } catch (error) {
      console.error('Failed to fetch booking details:', error);
      showToast.error('Failed to load booking details');
    }
  };

  const handleExtendCheckout = async () => {
    if (!bookingToExtend || !newCheckoutDate) return;

    try {
      setExtendingCheckout(true);
      await hotel.bookings.adjustStay({
        bookingId: bookingToExtend._id,
        newCheckOutDate: new Date(newCheckoutDate).toISOString(),
      });

      setShowExtendModal(false);
      setNewCheckoutDate('');
      setBookingToExtend(null);
      fetchBookings();
      showToast.success('Checkout date extended successfully! Room charges updated.');
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to extend checkout date';
      showToast.error(message);
    } finally {
      setExtendingCheckout(false);
    }
  };

  const handleCancelSuccess = () => {
    setShowCancelModal(false);
    setBookingToCancel(null);
    fetchBookings();
    showToast.success('Booking cancelled successfully');
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isOverdue = (booking: Booking): boolean => {
    if (booking.checkOutDate || booking.cancelledAt) return false;
    
    const now = new Date();
    
    // Primary check: expectedCheckOutAt has passed
    if (booking.expectedCheckOutAt) {
      const expectedCheckOut = new Date(booking.expectedCheckOutAt);
      return expectedCheckOut < now;
    }
    
    // Fallback: check if checked in more than 7 days ago
    const checkInDate = new Date(booking.checkInDate);
    const daysSinceCheckIn = Math.floor((now.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysSinceCheckIn > 7;
  };

  const getBookingStatus = (booking: Booking): { label: string; color: string; bg: string } => {
    // Fallback for old bookings: derive status from cancelledAt and checkOutDate
    const derivedStatus = booking.status || (booking.cancelledAt ? 'CANCELLED' : booking.checkOutDate ? 'CHECKED_OUT' : 'ACTIVE');
    
    if (derivedStatus === 'CANCELLED' || booking.cancelledAt) {
      return { label: 'Cancelled', color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/30' };
    }
    if (derivedStatus === 'CHECKED_OUT' || booking.checkOutDate) {
      // Check if it was an urgent checkout
      if (booking.isUrgentCheckout) {
        return { label: 'Urgent Checkout', color: 'text-yellow-400', bg: 'bg-yellow-500/20 border-yellow-500/30' };
      }
      return { label: 'Checked Out', color: 'text-slate-400', bg: 'bg-slate-500/20 border-slate-500/30' };
    }
    
    // Check if overdue
    if (isOverdue(booking)) {
      return { label: 'Overdue', color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/30' };
    }
    
    return { label: 'Active', color: 'text-emerald-400', bg: 'bg-emerald-500/20 border-emerald-500/30' };
  };

  const calculateTotalPayable = (booking: Booking): number => {
    // Always calculate from components: baseRoomCharge (already has discount) + extraCharges + posCharges
    // This ensures accuracy even if totalAmount field is stale
    const calculated = (booking.baseRoomCharge || 0) + (booking.extraCharges || 0) + (booking.posCharges || 0);
    
    // If calculated is 0, try to calculate from room and nights (for old bookings)
    if (calculated === 0) {
      const room = typeof booking.roomId === 'object' ? booking.roomId : null;
      if (room && booking.checkInDate) {
        const checkInDate = new Date(booking.checkInDate);
        const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
        const diffTime = checkOutDate.getTime() - checkInDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const nights = Math.max(1, diffDays);
        const roomStayTotal = nights * (room.pricePerNight || 0);
        // For old bookings, use miniMartTotal as fallback for posCharges
        return roomStayTotal + (booking.posCharges || booking.miniMartTotal || 0);
      }
    }
    
    return calculated;
  };

  const calculateBalanceDue = (booking: Booking): number => {
    // Always calculate from components to ensure accuracy
    const totalPayable = calculateTotalPayable(booking);
    return Math.max(0, totalPayable - (booking.amountPaid || 0));
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 ml-1 text-slate-500" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 ml-1 text-emerald-400" />
    ) : (
      <ArrowDown className="w-3 h-3 ml-1 text-emerald-400" />
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Bookings</h1>
          <p className="text-sm text-slate-400 mt-1">Manage all hotel bookings</p>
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

      {/* Search and Filters */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-4">
        {/* Active Filters */}
        {(customerIdFilter || bookingIdFilter) && (
          <ActiveFilters
            filters={[
              customerIdFilter && {
                label: 'Customer ID',
                value: customerIdFilter.slice(-8),
                onRemove: () => {
                    searchParams.delete('customerId');
                    setSearchParams(searchParams);
                },
                color: 'emerald' as const,
              },
              bookingIdFilter && {
                label: 'Booking ID',
                value: bookingIdFilter.slice(-8),
                onRemove: () => {
                    searchParams.delete('bookingId');
                    setSearchParams(searchParams);
                    setSearchQuery('');
                },
                color: 'purple' as const,
              },
            ].filter(Boolean) as any}
            onClearAll={clearFilters}
          />
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by guest name, room number, or booking ID..."
            className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">Status:</span>
          {(['all', 'active', 'checked-out', 'cancelled'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg font-medium transition-all min-h-[44px] capitalize ${
                filter === f
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {f === 'checked-out' ? 'Checked Out' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader text="Loading bookings..." />
        </div>
      ) : sortedBookings.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <Calendar className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No bookings found</p>
            {(searchQuery || customerIdFilter || bookingIdFilter) && (
              <p className="text-sm">Try adjusting your search or filters</p>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">
                    <button
                      onClick={() => handleSort('checkInDate')}
                      className="flex items-center hover:text-slate-300 transition-colors"
                    >
                      Booking ID
                      <SortIcon field="checkInDate" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Guest Name</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Room</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Check-In</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden lg:table-cell whitespace-nowrap">Expected Check-Out</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden xl:table-cell whitespace-nowrap">Actual Check-Out</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Room Charges</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap hidden lg:table-cell">Discount</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Total Amount</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Balance</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Payment Status</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Booking Status</th>
                  <th className="text-center px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedBookings.map((booking) => {
                  const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
                  
                  // Use roomIds array (preferred) or fallback to roomId for legacy bookings
                  const populatedRooms: any[] = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
                    ? booking.roomIds.filter((r: any) => r && typeof r === 'object')
                    : (() => {
                        const room = typeof booking.roomId === 'object' ? booking.roomId : null;
                        return room ? [room] : [];
                      })();
                  
                  const status = getBookingStatus(booking);
                  const balanceDue = calculateBalanceDue(booking);
                  // Fallback for old bookings
                  const derivedStatus = booking.status || (booking.cancelledAt ? 'CANCELLED' : booking.checkOutDate ? 'CHECKED_OUT' : 'ACTIVE');
                  const isCancellable = derivedStatus === 'ACTIVE' && !booking.cancelledAt && !booking.checkOutDate;
                  const isEditable = derivedStatus === 'ACTIVE' && !booking.cancelledAt && !booking.checkOutDate;
                  const isExtendable = derivedStatus === 'ACTIVE' && 
                                       !booking.cancelledAt && 
                                       !booking.checkOutDate && 
                                       (booking.actualNightsStayed === null || booking.actualNightsStayed === undefined);

                  return (
                    <tr
                      key={booking._id}
                      className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-400">{booking._id.slice(-8)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        <p className="font-medium text-white text-sm">{customer?.fullName || 'Unknown'}</p>
                        <p className="text-xs text-slate-500">{customer?.phone || ''}</p>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        {populatedRooms.length > 0 ? (
                          <div className="flex flex-col">
                            <span className="text-slate-300 text-sm">
                              {populatedRooms.map((r: any) => r.roomNumber).join(', ')}
                            </span>
                            {populatedRooms.length > 1 && (
                              <span className="text-xs text-slate-500">
                                {populatedRooms.length} rooms
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-sm">N/A</span>
                        )}
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        <span className="text-slate-300 text-sm">{formatDateTime(booking.checkInDate)}</span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 hidden lg:table-cell whitespace-nowrap">
                        <span className="text-slate-300 text-sm">
                          {booking.expectedCheckOutAt ? formatDateTime(booking.expectedCheckOutAt) : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 hidden xl:table-cell whitespace-nowrap">
                        <span className="text-slate-300 text-sm">
                          {booking.checkOutDate ? formatDateTime(booking.checkOutDate) : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-right whitespace-nowrap">
                        {(() => {
                          // Calculate original room charges from actual room prices
                          // Use roomIds array (preferred) or fallback to roomId for legacy bookings
                          const populatedRooms: any[] = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
                            ? booking.roomIds.filter((r: any) => r && typeof r === 'object')
                            : (() => {
                                const room = typeof booking.roomId === 'object' ? booking.roomId : null;
                                return room ? [room] : [];
                              })();
                          
                          const numberOfNights = booking.intendedNights || booking.nightsCharged || 1;
                          
                          // Calculate original total from room prices
                          const totalNightlyRate = populatedRooms.reduce(
                            (sum, r: any) => sum + (r.pricePerNight || 0),
                            0
                          );
                          const originalRoomCharges = totalNightlyRate * numberOfNights;
                          
                          // If we can't get room prices, fallback to baseRoomCharge + discount
                          const finalRoomCharges = originalRoomCharges > 0
                            ? originalRoomCharges
                            : (() => {
                                const numberOfRooms = populatedRooms.length > 0
                                  ? populatedRooms.length
                                  : 1;
                                const totalDiscount = booking.discount && booking.discount > 0
                                  ? booking.discount * numberOfNights * numberOfRooms
                                  : 0;
                                return (booking.baseRoomCharge || 0) + totalDiscount;
                              })();
                          
                          return (
                            <span className="text-white text-sm">
                              ₹{finalRoomCharges.toLocaleString()}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-right whitespace-nowrap hidden lg:table-cell">
                        {booking.discount && booking.discount > 0 ? (() => {
                          const numberOfRooms = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
                            ? booking.roomIds.length
                            : 1;
                          const numberOfNights = booking.intendedNights || booking.nightsCharged || 1;
                          const totalDiscount = booking.discount * numberOfNights * numberOfRooms;
                          return (
                            <span className="text-orange-400 text-sm">
                              ₹{totalDiscount.toLocaleString()}
                            </span>
                          );
                        })() : (
                          <span className="text-slate-500 text-sm">₹0</span>
                        )}
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-right whitespace-nowrap">
                        <span className="font-semibold text-emerald-400 text-sm">
                          ₹{calculateTotalPayable(booking).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-right whitespace-nowrap">
                        {balanceDue > 0 ? (
                          <span className="text-red-400 text-sm font-medium">₹{balanceDue.toLocaleString()}</span>
                        ) : (
                          <span className="text-slate-500 text-sm">₹0</span>
                        )}
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-start px-2 py-0.5 rounded text-xs font-medium ${
                            booking.paymentStatus === 'paid'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : booking.paymentStatus === 'partial'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-red-500/20 text-red-400 border border-red-500/30'
                          }`}
                        >
                          {booking.paymentStatus.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        <span className={`inline-flex items-start px-2 py-0.5 rounded text-xs font-medium border ${status.bg} ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleViewDetails(booking)}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isAdmin && isEditable && (
                            <button
                              onClick={() => handleEditClick(booking)}
                              className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-blue-300 transition-colors"
                              title="Edit Booking"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && isExtendable && (
                            <button
                              onClick={() => handleExtendClick(booking)}
                              className="p-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 hover:text-purple-300 transition-colors"
                              title="Extend Checkout Date"
                            >
                              <Calendar className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && isCancellable && (
                            <button
                              onClick={() => handleCancelClick(booking)}
                              className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 transition-colors"
                              title="Cancel Booking"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Footer */}
          {totalCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-slate-800 bg-slate-900/50">
              <div className="text-sm text-slate-400">
                {customerIdFilter ? (
                  // When filtering by customer, show filtered count
                  <>
                    Showing <span className="font-medium text-white">{sortedBookings.length}</span> booking{sortedBookings.length !== 1 ? 's' : ''}
                    <span className="ml-2 text-xs text-slate-500">(filtered by customer)</span>
                  </>
                ) : (
                  // Normal pagination display
                  <>
                    Showing <span className="font-medium text-white">{(page - 1) * limit + 1}</span> to{' '}
                    <span className="font-medium text-white">{Math.min(page * limit, bookingIdFilter ? sortedBookings.length : totalCount)}</span> of{' '}
                    <span className="font-medium text-white">{bookingIdFilter ? sortedBookings.length : totalCount}</span> bookings
                    {bookingIdFilter && (
                      <span className="ml-2 text-xs text-slate-500">(filtered)</span>
                    )}
                  </>
                )}
              </div>
              <div className="flex items-center gap-3">
                {!customerIdFilter && (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-400">Rows per page:</span>
                      <select
                        value={limit}
                        onChange={(e) => {
                          setLimit(Number(e.target.value));
                          setPage(1);
                        }}
                        className="px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <span className="text-sm text-slate-400 min-w-[80px] text-center">
                        Page {page} of {totalPages}
                      </span>
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Booking Details Modal */}
      {showDetailsModal && selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedBooking(null);
          }}
          onUpdate={fetchBookings}
        />
      )}

      {/* Cancel Booking Modal */}
      {showCancelModal && bookingToCancel && (
        <CancelBookingModal
          booking={bookingToCancel}
          isOpen={showCancelModal}
          onClose={() => {
            setShowCancelModal(false);
            setBookingToCancel(null);
          }}
          onSuccess={handleCancelSuccess}
        />
      )}

      {/* Edit Booking Modal */}
      {showEditModal && bookingToEdit && (
        <EditBookingModal
          booking={bookingToEdit}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setBookingToEdit(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setBookingToEdit(null);
            fetchBookings();
            showToast.success('Booking updated successfully');
          }}
        />
      )}

      {/* Extend Checkout Date Modal */}
      {showExtendModal && bookingToExtend && (() => {
        // Use roomIds array (preferred) or fallback to roomId for legacy bookings
        const populatedRooms: any[] = Array.isArray(bookingToExtend.roomIds) && bookingToExtend.roomIds.length > 0
          ? bookingToExtend.roomIds.filter((r: any) => r && typeof r === 'object')
          : (() => {
              const room = typeof bookingToExtend.roomId === 'object' ? bookingToExtend.roomId : null;
              return room ? [room] : [];
            })();
        
        if (populatedRooms.length === 0) return null;
        
        // Use first room for price calculation
        const room = populatedRooms[0];

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 max-w-md w-full space-y-4">
              <div>
                <h2 className="text-xl font-bold text-white mb-2">Extend Checkout Date</h2>
                <p className="text-sm text-slate-400">Update expected checkout date and recalculate charges</p>
              </div>

              <div className="space-y-3 bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Room{populatedRooms.length > 1 ? 's' : ''}:</span>
                  <span className="text-white">
                    {populatedRooms.map((r: any) => r.roomNumber).join(', ')}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Guest:</span>
                  <span className="text-white">
                    {typeof bookingToExtend.customerId === 'object' ? bookingToExtend.customerId.fullName : 'Unknown'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Current Expected Checkout:</span>
                  <span className="text-white">
                    {bookingToExtend.expectedCheckOutAt 
                      ? new Date(bookingToExtend.expectedCheckOutAt).toLocaleString()
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Current Booked Nights:</span>
                  <span className="text-white">{bookingToExtend.intendedNights || 1}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Current Room Charges:</span>
                  <span className="text-white">₹{(bookingToExtend.baseRoomCharge || 0).toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-2">
                <DateTimePicker
                  label="New Checkout Date & Time"
                  value={newCheckoutDate}
                  onChange={(value) => setNewCheckoutDate(value)}
                  min={bookingToExtend.expectedCheckOutAt 
                    ? new Date(bookingToExtend.expectedCheckOutAt).toISOString()
                    : new Date().toISOString()}
                  showTime={true}
                />
                {newCheckoutDate && (() => {
                  const newDate = new Date(newCheckoutDate);
                  const checkInDate = new Date(bookingToExtend.checkInDate);
                  const diffTime = newDate.getTime() - checkInDate.getTime();
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  const newNights = Math.max(1, diffDays);
                  // Calculate total room charge for all rooms
                  const totalNightlyRate = populatedRooms.reduce(
                    (sum, r: any) => sum + (r.pricePerNight || 0),
                    0
                  );
                  const newRoomCharge = newNights * totalNightlyRate;
                  const currentExtraCharges = bookingToExtend.extraCharges || 0;
                  const currentPosCharges = bookingToExtend.posCharges || bookingToExtend.miniMartTotal || 0;
                  const newTotalAmount = newRoomCharge + currentExtraCharges + currentPosCharges;
                  const currentAmountPaid = bookingToExtend.amountPaid || 0;
                  const newBalanceDue = newTotalAmount - currentAmountPaid;

                  return (
                    <div className="mt-3 space-y-2 bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                      <p className="text-sm font-medium text-slate-300 mb-2">New Charges Preview:</p>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">New Booked Nights:</span>
                        <span className="text-emerald-400 font-medium">{newNights}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">New Room Charges:</span>
                        <span className="text-emerald-400 font-medium">₹{newRoomCharge.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">New Total Amount:</span>
                        <span className="text-white font-medium">₹{newTotalAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm pt-2 border-t border-slate-700">
                        <span className="text-slate-400">New Balance Due:</span>
                        <span className={`font-medium ${newBalanceDue > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                          ₹{newBalanceDue.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowExtendModal(false);
                    setNewCheckoutDate('');
                    setBookingToExtend(null);
                  }}
                  disabled={extendingCheckout}
                  className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExtendCheckout}
                  disabled={extendingCheckout || !newCheckoutDate}
                  className="flex-1 px-4 py-2.5 bg-purple-500 hover:bg-purple-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 min-h-[44px] flex items-center justify-center gap-2"
                >
                  {extendingCheckout ? 'Processing...' : 'Extend Checkout'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default BookingsPage;
