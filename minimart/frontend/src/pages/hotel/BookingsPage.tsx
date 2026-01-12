import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search, Eye, X, Edit, Calendar } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Booking } from '../../types/hotel';
import showToast from '../../lib/toast';
import { BookingDetailModal } from '../../components/hotel/BookingDetailModal';
import CancelBookingModal from '../../components/hotel/CancelBookingModal';
import EditBookingModal from '../../components/hotel/EditBookingModal';
import { DateTimePicker } from '../../components/ui/DateTimePicker';
import { useRole } from '../../hooks/useRole';
import { ActiveFilters } from '../../components/ui/FilterSection';
import { DataTable, Column } from '../../components/ui/DataTable';

type FilterType = 'all' | 'active' | 'checked-out' | 'cancelled';

export function BookingsPage() {
  const { isAdmin } = useRole();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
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

  // Helper function to get populated rooms
  const getPopulatedRooms = (booking: Booking): any[] => {
    return Array.isArray(booking.roomIds) && booking.roomIds.length > 0
      ? booking.roomIds.filter((r: any) => r && typeof r === 'object')
      : (() => {
          const room = typeof booking.roomId === 'object' ? booking.roomId : null;
          return room ? [room] : [];
        })();
  };

  // Helper function to calculate room charges
  const getRoomCharges = (booking: Booking): number => {
    const populatedRooms = getPopulatedRooms(booking);
    const numberOfNights = booking.intendedNights || booking.nightsCharged || 1;
    const totalNightlyRate = populatedRooms.reduce((sum, r: any) => sum + (r.pricePerNight || 0), 0);
    const originalRoomCharges = totalNightlyRate * numberOfNights;
    
    if (originalRoomCharges > 0) return originalRoomCharges;
    
    const numberOfRooms = populatedRooms.length > 0 ? populatedRooms.length : 1;
    const totalDiscount = booking.discount && booking.discount > 0
      ? booking.discount * numberOfNights * numberOfRooms
      : 0;
    return (booking.baseRoomCharge || 0) + totalDiscount;
  };

  // Define columns
  const columns: Column<Booking>[] = [
    {
      key: 'bookingId',
      header: 'Booking ID',
      accessor: (booking) => booking._id.slice(-8),
      render: (booking) => (
        <span className="font-mono text-xs text-slate-400">{booking._id.slice(-8)}</span>
      ),
    },
    {
      key: 'guestName',
      header: 'Guest Name',
      accessor: (booking) => {
        const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
        return customer?.fullName || 'Unknown';
      },
      render: (booking) => {
        const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
        return (
          <>
            <p className="font-medium text-white text-sm">{customer?.fullName || 'Unknown'}</p>
            <p className="text-xs text-slate-500">{customer?.phone || ''}</p>
          </>
        );
      },
    },
    {
      key: 'room',
      header: 'Room',
      accessor: (booking) => {
        const rooms = getPopulatedRooms(booking);
        return rooms.map((r: any) => r.roomNumber).join(', ');
      },
      render: (booking) => {
        const populatedRooms = getPopulatedRooms(booking);
        if (populatedRooms.length > 0) {
          return (
            <div className="flex flex-col">
              <span className="text-slate-300 text-sm">
                {populatedRooms.map((r: any) => r.roomNumber).join(', ')}
              </span>
              {populatedRooms.length > 1 && (
                <span className="text-xs text-slate-500">{populatedRooms.length} rooms</span>
              )}
            </div>
          );
        }
        return <span className="text-slate-400 text-sm">N/A</span>;
      },
    },
    {
      key: 'checkInDate',
      header: 'Check-In',
      accessor: (booking) => new Date(booking.checkInDate).getTime(),
      render: (booking) => (
        <span className="text-slate-300 text-sm">{formatDateTime(booking.checkInDate)}</span>
      ),
    },
    {
      key: 'expectedCheckOutAt',
      header: 'Expected Check-Out',
      accessor: (booking) => booking.expectedCheckOutAt ? new Date(booking.expectedCheckOutAt).getTime() : 0,
      render: (booking) => (
        <span className="text-slate-300 text-sm">
          {booking.expectedCheckOutAt ? formatDateTime(booking.expectedCheckOutAt) : '—'}
        </span>
      ),
      hideOn: 'lg',
    },
    {
      key: 'checkOutDate',
      header: 'Actual Check-Out',
      accessor: (booking) => booking.checkOutDate ? new Date(booking.checkOutDate).getTime() : 0,
      render: (booking) => (
        <span className="text-slate-300 text-sm">
          {booking.checkOutDate ? formatDateTime(booking.checkOutDate) : '—'}
        </span>
      ),
      hideOn: 'xl',
    },
    {
      key: 'roomCharges',
      header: 'Room Charges',
      align: 'right',
      accessor: (booking) => getRoomCharges(booking),
      render: (booking) => (
        <span className="text-white text-sm">₹{getRoomCharges(booking).toLocaleString()}</span>
      ),
    },
    {
      key: 'discount',
      header: 'Discount',
      align: 'right',
      accessor: (booking) => {
        if (!booking.discount || booking.discount <= 0) return 0;
        const numberOfRooms = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
          ? booking.roomIds.length
          : 1;
        const numberOfNights = booking.intendedNights || booking.nightsCharged || 1;
        return booking.discount * numberOfNights * numberOfRooms;
      },
      render: (booking) => {
        if (booking.discount && booking.discount > 0) {
          const numberOfRooms = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
            ? booking.roomIds.length
            : 1;
          const numberOfNights = booking.intendedNights || booking.nightsCharged || 1;
          const totalDiscount = booking.discount * numberOfNights * numberOfRooms;
          return (
            <span className="text-orange-400 text-sm">₹{totalDiscount.toLocaleString()}</span>
          );
        }
        return <span className="text-slate-500 text-sm">₹0</span>;
      },
      hideOn: 'lg',
    },
    {
      key: 'totalAmount',
      header: 'Total Amount',
      align: 'right',
      accessor: (booking) => calculateTotalPayable(booking),
      render: (booking) => (
        <span className="font-semibold text-emerald-400 text-sm">
          ₹{calculateTotalPayable(booking).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'balance',
      header: 'Balance',
      align: 'right',
      accessor: (booking) => calculateBalanceDue(booking),
      render: (booking) => {
        const balanceDue = calculateBalanceDue(booking);
        return balanceDue > 0 ? (
          <span className="text-red-400 text-sm font-medium">₹{balanceDue.toLocaleString()}</span>
        ) : (
          <span className="text-slate-500 text-sm">₹0</span>
        );
      },
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      accessor: (booking) => booking.paymentStatus,
      render: (booking) => (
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
      ),
    },
    {
      key: 'bookingStatus',
      header: 'Booking Status',
      accessor: (booking) => {
        const status = getBookingStatus(booking);
        return status.label;
      },
      render: (booking) => {
        const status = getBookingStatus(booking);
        return (
          <span className={`inline-flex items-start px-2 py-0.5 rounded text-xs font-medium border ${status.bg} ${status.color}`}>
            {status.label}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      sortable: false,
      render: (booking) => {
        const derivedStatus = booking.status || (booking.cancelledAt ? 'CANCELLED' : booking.checkOutDate ? 'CHECKED_OUT' : 'ACTIVE');
        const isCancellable = derivedStatus === 'ACTIVE' && !booking.cancelledAt && !booking.checkOutDate;
        const isEditable = derivedStatus === 'ACTIVE' && !booking.cancelledAt && !booking.checkOutDate;
        const isExtendable = derivedStatus === 'ACTIVE' && 
                             !booking.cancelledAt && 
                             !booking.checkOutDate && 
                             (booking.actualNightsStayed === null || booking.actualNightsStayed === undefined);

        return (
          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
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
        );
      },
    },
  ];

  const clearFilters = () => {
    setSearchParams({});
    setSearchQuery('');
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


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row pt-4 items-center justify-between">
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
      <DataTable
        data={filteredBookings}
        columns={columns}
        keyExtractor={(booking) => booking._id}
        loading={loading}
        emptyMessage={searchQuery || customerIdFilter || bookingIdFilter ? 'No bookings found. Try adjusting your search or filters.' : 'No bookings found'}
        emptyIcon={<Calendar className="w-12 h-12 mb-4 opacity-50" />}
        defaultSort={{ key: 'checkInDate', direction: 'desc' }}
        pagination={
          !customerIdFilter
            ? {
                page,
                limit,
                total: bookingIdFilter ? filteredBookings.length : totalCount,
                onPageChange: setPage,
                onLimitChange: (newLimit) => {
                  setLimit(newLimit);
                  setPage(1);
                },
              }
            : undefined
        }
        maxHeight="calc(100vh - 435px)"
      />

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
        
        // Get number of rooms and discount
        const numberOfRooms = populatedRooms.length;
        const discountPerRoomPerNight = bookingToExtend.discount || 0;

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-2xl border border-slate-800 w-full max-w-6xl flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
                <div>
                  <h2 className="text-xl font-bold text-white mb-1">Extend Checkout Date</h2>
                  <p className="text-sm text-slate-400">Update expected checkout date and recalculate charges</p>
                </div>
                <button
                  onClick={() => {
                    setShowExtendModal(false);
                    setNewCheckoutDate('');
                    setBookingToExtend(null);
                  }}
                  className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-5">
                  <div className="grid grid-cols-2 gap-6">
                    {/* Left Column - Form */}
                    <div className="space-y-4">
                      <div className="space-y-3 bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                        <h3 className="text-sm font-semibold text-slate-300 mb-3">Booking Information</h3>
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
                      </div>
                    </div>

                    {/* Right Column - Preview */}
                    <div className="space-y-4">
                      {newCheckoutDate && (() => {
                        const newDate = new Date(newCheckoutDate);
                        const checkInDate = new Date(bookingToExtend.checkInDate);
                        const diffTime = newDate.getTime() - checkInDate.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        const newNights = Math.max(1, diffDays);
                        
                        // Calculate total room charge for all rooms with discount
                        const totalNightlyRate = populatedRooms.reduce(
                          (sum, r: any) => sum + (r.pricePerNight || 0),
                          0
                        );
                        
                        // Apply discount (per room per night)
                        const totalDiscountPerNight = discountPerRoomPerNight * numberOfRooms;
                        const effectiveNightlyRate = totalNightlyRate - totalDiscountPerNight;
                        const newRoomCharge = Math.max(0, newNights * effectiveNightlyRate);
                        
                        const currentExtraCharges = bookingToExtend.extraCharges || 0;
                        const currentPosCharges = bookingToExtend.posCharges || bookingToExtend.miniMartTotal || 0;
                        const newTotalAmount = newRoomCharge + currentExtraCharges + currentPosCharges;
                        const currentAmountPaid = bookingToExtend.amountPaid || 0;
                        const newBalanceDue = newTotalAmount - currentAmountPaid;

                        return (
                          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 space-y-3 sticky top-0">
                            <h3 className="text-sm font-semibold text-slate-300 mb-3">New Charges Preview</h3>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-slate-400">New Booked Nights:</span>
                                <span className="text-emerald-400 font-medium">{newNights}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Room Charge (before discount):</span>
                                <span className="text-white font-medium">₹{(newNights * totalNightlyRate).toLocaleString()}</span>
                              </div>
                              {discountPerRoomPerNight > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-slate-400">Discount ({discountPerRoomPerNight} × {numberOfRooms} rooms × {newNights} nights):</span>
                                  <span className="text-emerald-400 font-medium">-₹{(totalDiscountPerNight * newNights).toLocaleString()}</span>
                                </div>
                              )}
                              <div className="flex justify-between">
                                <span className="text-slate-400">New Room Charges (after discount):</span>
                                <span className="text-emerald-400 font-medium">₹{newRoomCharge.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Extra Charges:</span>
                                <span className="text-white font-medium">₹{currentExtraCharges.toLocaleString()}</span>
                              </div>
                              {currentPosCharges > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-slate-400">POS Charges:</span>
                                  <span className="text-white font-medium">₹{currentPosCharges.toLocaleString()}</span>
                                </div>
                              )}
                              <div className="flex justify-between pt-2 border-t border-slate-700">
                                <span className="text-slate-300 font-semibold">New Total Amount:</span>
                                <span className="text-emerald-400 font-bold text-lg">₹{newTotalAmount.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Amount Paid:</span>
                                <span className="text-blue-400 font-medium">₹{currentAmountPaid.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between pt-2 border-t border-slate-700">
                                <span className="text-slate-300 font-semibold">New Balance Due:</span>
                                <span className={`font-bold text-lg ${newBalanceDue > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                                  ₹{newBalanceDue.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                      {!newCheckoutDate && (
                        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                          <p className="text-sm text-slate-400 text-center py-4">
                            Select a new checkout date to see preview
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions - Fixed at bottom */}
              <div className="flex gap-3 p-5 border-t border-slate-700 flex-shrink-0">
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
