import { useState, useEffect } from 'react';
import { LogOut, Search, Plus } from 'lucide-react';
import { hotel, notifications } from '../../lib/api';
import { Booking, CheckOutDTO, CreateHotelPaymentDTO, InvoiceData } from '../../types/hotel';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';
import StayRatingModal from '../../components/hotel/StayRatingModal';
import InvoiceModal from '../../components/hotel/InvoiceModal';
import { DateTimePicker } from '../../components/ui/DateTimePicker';
import EditBookingModal from '../../components/hotel/EditBookingModal';

export function CheckOutPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [payments, setPayments] = useState<CreateHotelPaymentDTO[]>([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showEarlyCheckoutModal, setShowEarlyCheckoutModal] = useState(false);
  const [processingEarlyCheckout, setProcessingEarlyCheckout] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [extendingCheckout, setExtendingCheckout] = useState(false);
  const [newCheckoutDate, setNewCheckoutDate] = useState('');
  const [showEditBookingModal, setShowEditBookingModal] = useState(false);
  const [bookingToEdit, setBookingToEdit] = useState<Booking | null>(null);

  useEffect(() => {
    fetchActiveBookings();
    // Check for overdue checkouts on page load
    notifications.checkOverdue().catch((err) => {
      // Silently fail - this is just a background check
      if (import.meta.env.DEV) {
        console.log('Overdue check failed (non-critical):', err);
      }
    });
  }, []);

  useEffect(() => {
    if (selectedBooking) {
      fetchPayments();
    }
  }, [selectedBooking]);

  const fetchActiveBookings = async () => {
    try {
      setLoading(true);
      // Fetch only ACTIVE bookings (backend filters out cancelled)
      const data = await hotel.bookings.getAll('ACTIVE');
      // Additional client-side guard: filter out any cancelled bookings (with fallback for old bookings)
      const activeOnly = data.filter((b) => {
        const status = b.status || (b.cancelledAt ? 'CANCELLED' : b.checkOutDate ? 'CHECKED_OUT' : 'ACTIVE');
        return status === 'ACTIVE' && !b.cancelledAt && !b.checkOutDate;
      });
      setBookings(activeOnly);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      showToast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = async () => {
    if (!selectedBooking) return;
    try {
      const data = await hotel.payments.getByBookingId(selectedBooking._id);
      setTotalPaid(data.totalPaid);
      // Note: We'll track new payments in state, not from API
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    }
  };

  const handleAddPayment = () => {
    setPayments([
      ...payments,
      {
        bookingId: selectedBooking!._id,
        method: 'cash',
        amount: 0,
      },
    ]);
  };

  const handlePaymentChange = (index: number, field: keyof CreateHotelPaymentDTO, value: any) => {
    const updated = [...payments];
    updated[index] = { ...updated[index], [field]: value };
    setPayments(updated);
  };

  const handleRemovePayment = (index: number) => {
    setPayments(payments.filter((_, i) => i !== index));
  };

  const calculateNights = (checkIn: string, checkOut?: string): number => {
    const checkInDate = new Date(checkIn);
    const checkOutDate = checkOut ? new Date(checkOut) : new Date();
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  };

  const handleCheckOut = async () => {
    if (!selectedBooking) {
      showToast.error('Please select a booking');
      return;
    }

    // Guard: Only allow checkout for ACTIVE bookings
    if (selectedBooking.status !== 'ACTIVE') {
      showToast.error('Only active bookings can be checked out');
      return;
    }

    try {
      setLoading(true);
      // First, add any new payments
      for (const payment of payments) {
        if (payment.amount > 0) {
          await hotel.payments.add(payment);
        }
      }

      // Complete checkout
      const checkOutData: CheckOutDTO = {
        bookingId: selectedBooking._id,
        checkOutDate: new Date().toISOString(),
      };
      await hotel.bookings.checkOut(checkOutData);
      
      showToast.success('Check-out successful!');
      
      // Show rating modal after successful checkout
      setShowRatingModal(true);
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to check out';
      showToast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleRatingComplete = async () => {
    // Refresh bookings list
    await fetchActiveBookings();
    const currentBooking = selectedBooking; // Store reference before clearing
    setSelectedBooking(null);
    setPayments([]);
    setTotalPaid(0);
    
    // Generate and show invoice
    if (currentBooking) {
      try {
        const invoice = await hotel.invoice.get(currentBooking._id);
        setInvoiceData(invoice);
        setShowInvoice(true);
      } catch (error) {
        console.error('Failed to generate invoice:', error);
      }
    }
  };

  const calculateActualNights = (): number => {
    if (!selectedBooking) return 0;
    const checkInDate = new Date(selectedBooking.checkInDate);
    const checkoutAt = new Date();
    const diffTime = checkoutAt.getTime() - checkInDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  };

  const handleEarlyCheckout = async () => {
    if (!selectedBooking) return;

    try {
      setProcessingEarlyCheckout(true);
      await hotel.bookings.earlyCheckout(selectedBooking._id);
      
      setShowEarlyCheckoutModal(false);
      showToast.success('Urgent checkout completed successfully! Booking marked as fully paid.');
      
      // Refresh bookings list (booking should no longer appear in active list)
      await fetchActiveBookings();
      
      // Navigate to bookings page to see the completed booking
      setTimeout(() => {
        navigate('/admin/hotel/bookings');
      }, 1000);
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to process urgent checkout';
      showToast.error(message);
    } finally {
      setProcessingEarlyCheckout(false);
    }
  };

  const handleExtendCheckout = async () => {
    if (!selectedBooking || !newCheckoutDate) return;

    try {
      setExtendingCheckout(true);
      const updatedBooking = await hotel.bookings.adjustStay({
        bookingId: selectedBooking._id,
        newCheckOutDate: new Date(newCheckoutDate).toISOString(),
      });

      // Refresh bookings list
      await fetchActiveBookings();
      
      // Update selected booking
      const refreshedBookings = await hotel.bookings.getAll('ACTIVE');
      const refreshedBooking = refreshedBookings.find(b => b._id === updatedBooking._id);
      if (refreshedBooking) {
        setSelectedBooking(refreshedBooking);
      } else {
        setSelectedBooking(updatedBooking);
      }

      // Refresh payments
      await fetchPayments();

      setShowExtendModal(false);
      setNewCheckoutDate('');
      showToast.success('Checkout date extended successfully! Room charges updated.');
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to extend checkout date';
      showToast.error(message);
    } finally {
      setExtendingCheckout(false);
    }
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

  const filteredBookings = bookings.filter((booking) => {
    const query = searchQuery.toLowerCase();
    const customerName =
      typeof booking.customerId === 'object' && booking.customerId !== null
      ? booking.customerId.fullName || '' 
      : '';

    // Support multi-room search by checking all populated room numbers if available
    const roomNumbers: string[] = [];
    if (typeof booking.roomId === 'object' && booking.roomId !== null && booking.roomId.roomNumber) {
      roomNumbers.push(booking.roomId.roomNumber.toLowerCase());
    }
    if (Array.isArray(booking.roomIds)) {
      booking.roomIds.forEach((r: any) => {
        if (r && typeof r === 'object' && r.roomNumber) {
          roomNumbers.push(r.roomNumber.toLowerCase());
        }
      });
    }

    const matchesRoom = roomNumbers.some((rn) => rn.includes(query));

    return customerName.toLowerCase().includes(query) || matchesRoom;
  });

  const selectedRoom =
    selectedBooking &&
    typeof selectedBooking.roomId === 'object' &&
    selectedBooking.roomId !== null
      ? selectedBooking.roomId
      : null;

  // Support multi-room bookings: derive all populated rooms and total nightly rate
  const selectedRooms =
    selectedBooking &&
    Array.isArray(selectedBooking.roomIds) &&
    selectedBooking.roomIds.length > 0
      ? (selectedBooking.roomIds.filter(
          (r: any) => r && typeof r === 'object'
        ) as any[])
      : selectedRoom
      ? [selectedRoom as any]
      : [];

  const totalNightlyRate = selectedRooms.reduce(
    (sum, room: any) => sum + (room.pricePerNight || 0),
    0
  );
  
  // Calculate totalAmount from components to ensure accuracy
  // Calculate room charges from actual prices and discount
  const numberOfNights = selectedBooking?.intendedNights || selectedBooking?.nightsCharged || 1;
  const originalRoomCharges = totalNightlyRate * numberOfNights;
  const numberOfRooms = selectedRooms.length || (Array.isArray(selectedBooking?.roomIds) && selectedBooking.roomIds.length > 0 ? selectedBooking.roomIds.length : 1);
  const totalDiscount = (selectedBooking?.discount || 0) * numberOfNights * numberOfRooms;
  const calculatedRoomCharges = originalRoomCharges - totalDiscount;
  
  // Use calculated room charges, or fallback to baseRoomCharge if calculation doesn't make sense
  const roomCharges = calculatedRoomCharges > 0 ? calculatedRoomCharges : (selectedBooking?.baseRoomCharge || 0);
  
  // Calculate total amount from components
  let totalAmount = roomCharges + (selectedBooking?.extraCharges || 0) + (selectedBooking?.posCharges || selectedBooking?.miniMartTotal || 0);
  
  // Fallback: If still 0, try stored totalAmount or calculate from room and nights (legacy bookings)
  if (totalAmount === 0 && selectedBooking) {
    totalAmount = selectedBooking.totalAmount || 0;
    
    if (totalAmount === 0 && selectedRoom && selectedBooking.checkInDate) {
      const nights = selectedBooking.intendedNights || calculateNights(selectedBooking.checkInDate);
      totalAmount = nights * selectedRoom.pricePerNight + (selectedBooking.posCharges || selectedBooking.miniMartTotal || 0);
    }
  }
  
  const amountPaid = selectedBooking?.amountPaid || 0;
  const newPaymentsTotal = payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBalance = totalAmount - amountPaid - newPaymentsTotal;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Check-Out</h1>
        <p className="text-sm text-slate-400 mt-1">Process guest check-out and payments</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bookings List */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer or room..."
              className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            />
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {filteredBookings.map((booking) => {
              const customer =
                typeof booking.customerId === 'object' && booking.customerId !== null
                  ? booking.customerId
                  : null;
              const room =
                typeof booking.roomId === 'object' && booking.roomId !== null
                  ? booking.roomId
                  : null;
              const extraRooms =
                Array.isArray(booking.roomIds) && booking.roomIds.length > 1
                  ? booking.roomIds
                      .slice(1)
                      .map((r: any) => (r && typeof r === 'object' ? r.roomNumber : null))
                      .filter(Boolean)
                  : [];
              const bookingIsOverdue = isOverdue(booking);
              
              return (
                <button
                  key={booking._id}
                  onClick={() => setSelectedBooking(booking)}
                  className={`w-full p-4 rounded-xl border transition-all text-left ${
                    selectedBooking?._id === booking._id
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : bookingIsOverdue
                      ? 'border-red-500/50 bg-red-500/5'
                      : 'border-slate-800 hover:border-slate-700 bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white">{customer?.fullName || 'Unknown'}</p>
                        {bookingIsOverdue && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">
                            Overdue
                          </span>
                        )}
                      </div>
                      {room ? (
                        <p className="text-sm text-slate-400">
                          Room {room.roomNumber}
                          {extraRooms.length > 0 && (
                            <span className="text-xs text-slate-400 ml-1">
                              {' '}
                              +{extraRooms.length} more
                            </span>
                          )}
                        </p>
                      ) : (
                        <p className="text-sm text-slate-400">Room N/A</p>
                      )}
                      {bookingIsOverdue && booking.expectedCheckOutAt && (
                        <p className="text-xs text-red-400 mt-1">
                          Expected: {new Date(booking.expectedCheckOutAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {new Date(booking.checkInDate).toLocaleDateString()}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Booking Details & Payment */}
        {selectedBooking && selectedRoom ? (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-6">
            {/* Overdue Warning Banner */}
            {isOverdue(selectedBooking) && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-red-400 text-xs">!</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-red-400 font-semibold text-sm mb-1">Overdue Checkout</p>
                    <p className="text-red-300 text-xs">
                      {selectedBooking.expectedCheckOutAt
                        ? `Expected checkout date (${new Date(selectedBooking.expectedCheckOutAt).toLocaleDateString()}) has passed. Please process checkout.`
                        : 'This booking has been active for more than 7 days. Please process checkout.'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs">
                      <button
                        type="button"
                        className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2"
                        onClick={async () => {
                          if (!selectedBooking) return;
                          try {
                            // Refresh booking data before extending
                            const latest = await hotel.bookings.getById(selectedBooking._id);
                            setSelectedBooking(latest);

                            const baseDate = latest.expectedCheckOutAt
                              ? new Date(latest.expectedCheckOutAt)
                              : new Date();
                            // Add exactly one more night
                            baseDate.setDate(baseDate.getDate() + 1);
                            setNewCheckoutDate(baseDate.toISOString());
                            setShowExtendModal(true);
                          } catch (error) {
                            console.error('Failed to prepare extension:', error);
                            showToast.error('Failed to prepare extension');
                          }
                        }}
                      >
                        Add one more night
                      </button>
                      <button
                        type="button"
                        className="text-amber-300 hover:text-amber-200 underline underline-offset-2"
                        onClick={async () => {
                          if (!selectedBooking) return;
                          try {
                            // Load full booking details for edit modal
                            const latest = await hotel.bookings.getById(selectedBooking._id);
                            setBookingToEdit(latest);
                            setShowEditBookingModal(true);
                          } catch (error) {
                            console.error('Failed to open edit booking modal:', error);
                            showToast.error('Failed to open edit booking');
                          }
                        }}
                      >
                        Charge extra
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Booking Details</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">Room{selectedRooms.length > 1 ? 's' : ''}:</span>
                  <span className="text-white font-medium">
                    {selectedRooms.length > 0
                      ? selectedRooms
                          .map((room: any) => room.roomNumber)
                          .join(', ')
                      : selectedRoom.roomNumber}
                  </span>
                </div>
                {selectedBooking && typeof selectedBooking.customerId === 'object' && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Occupied by:</span>
                    <span className="text-white font-medium">{selectedBooking.customerId.fullName}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Check-in:</span>
                  <span className="text-white">{new Date(selectedBooking.checkInDate).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Booked Nights:</span>
                  <span className="text-white font-medium">{selectedBooking.intendedNights || 1}</span>
                </div>
                {selectedBooking.actualNightsStayed !== null && selectedBooking.actualNightsStayed !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Actual Stayed Nights:</span>
                    <span className="text-emerald-400 font-medium">{selectedBooking.actualNightsStayed}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    Price per night{selectedRooms.length > 1 ? ' (all rooms)' : ''}:
                  </span>
                  <span className="text-white">
                    ₹{totalNightlyRate.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-800">
                  <span className="text-slate-300">Room Stay Total:</span>
                  <span className="text-white font-medium">
                    {(() => {
                      // Calculate from actual room prices and discount
                      const numberOfNights = selectedBooking.intendedNights || selectedBooking.nightsCharged || 1;
                      const originalRoomCharges = totalNightlyRate * numberOfNights;
                      const numberOfRooms = selectedRooms.length || (Array.isArray(selectedBooking.roomIds) && selectedBooking.roomIds.length > 0 ? selectedBooking.roomIds.length : 1);
                      const totalDiscount = (selectedBooking.discount || 0) * numberOfNights * numberOfRooms;
                      const discountedTotal = originalRoomCharges - totalDiscount;
                      // Use calculated value if it makes sense, otherwise fallback to baseRoomCharge
                      return discountedTotal > 0 ? discountedTotal : (selectedBooking.baseRoomCharge || 0);
                    })().toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Room Charges (POS Sales) */}
            {selectedBooking.roomCharges && selectedBooking.roomCharges.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Room Charges (MiniMart)</h3>
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {selectedBooking.roomCharges.map((charge: any, index: number) => (
                    <div key={index} className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium text-white">{charge.customerName}</p>
                          <p className="text-xs text-slate-400">
                            {new Date(charge.date).toLocaleString()}
                          </p>
                        </div>
                        <span className="text-emerald-400 font-semibold">₹{charge.total.toLocaleString()}</span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {charge.items.map((item: any, itemIndex: number) => (
                          <div key={itemIndex} className="flex justify-between text-sm text-slate-300">
                            <span>{item.name} x {item.qty}</span>
                            <span>₹{item.total.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 p-3 bg-slate-800 rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-slate-300">MiniMart Total:</span>
                    <span className="text-emerald-400 font-semibold">₹{(selectedBooking.miniMartTotal || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Charges Summary */}
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4">Charges Summary</h3>
              <div className="space-y-3">
                {(selectedBooking.discount || 0) > 0 && (
                  <div className="space-y-1 pb-2 border-b border-slate-700">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Original Room Charges:</span>
                      <span className="text-slate-300 line-through">
                        {(() => {
                          // Calculate original room charges from actual room prices
                          const numberOfNights = selectedBooking.intendedNights || selectedBooking.nightsCharged || 1;
                          const originalRoomCharges = totalNightlyRate * numberOfNights;
                          return `₹${originalRoomCharges.toLocaleString()}`;
                        })()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-orange-400">Discount ({selectedBooking.discount} × {selectedBooking.intendedNights || selectedBooking.nightsCharged || 1} nights × {selectedRooms.length || (Array.isArray(selectedBooking.roomIds) && selectedBooking.roomIds.length > 0 ? selectedBooking.roomIds.length : 1)} rooms):</span>
                      <span className="text-orange-400 font-medium">
                        {(() => {
                          const numberOfNights = selectedBooking.intendedNights || selectedBooking.nightsCharged || 1;
                          const numberOfRooms = selectedRooms.length || (Array.isArray(selectedBooking.roomIds) && selectedBooking.roomIds.length > 0 ? selectedBooking.roomIds.length : 1);
                          const totalDiscount = (selectedBooking.discount || 0) * numberOfNights * numberOfRooms;
                          return `-₹${totalDiscount.toLocaleString()}`;
                        })()}
                      </span>
                    </div>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Room Charges:</span>
                  <span className="text-white font-medium">
                    {(() => {
                      // Calculate from actual room prices and discount to ensure accuracy
                      const numberOfNights = selectedBooking.intendedNights || selectedBooking.nightsCharged || 1;
                      const originalRoomCharges = totalNightlyRate * numberOfNights;
                      const numberOfRooms = selectedRooms.length || (Array.isArray(selectedBooking.roomIds) && selectedBooking.roomIds.length > 0 ? selectedBooking.roomIds.length : 1);
                      const totalDiscount = (selectedBooking.discount || 0) * numberOfNights * numberOfRooms;
                      const discountedRoomCharges = originalRoomCharges - totalDiscount;
                      // Use calculated value if it makes sense, otherwise fallback to baseRoomCharge
                      return `₹${(discountedRoomCharges > 0 ? discountedRoomCharges : (selectedBooking.baseRoomCharge || 0)).toLocaleString()}`;
                    })()}
                  </span>
                </div>
                {(selectedBooking.extraCharges || 0) !== 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Extra Charges:</span>
                    <span className={`font-medium ${selectedBooking.extraCharges >= 0 ? 'text-orange-400' : 'text-emerald-400'}`}>
                      {selectedBooking.extraCharges >= 0 ? '+' : ''}₹{Math.abs(selectedBooking.extraCharges || 0).toLocaleString()}
                    </span>
                  </div>
                )}
                {(selectedBooking.posCharges || selectedBooking.miniMartTotal || 0) > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">POS Charges:</span>
                    <span className="text-white font-medium">₹{(selectedBooking.posCharges || selectedBooking.miniMartTotal || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-700">
                  <span className="text-slate-300">Total Payable:</span>
                  <span className="text-emerald-400">₹{totalAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Payments */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Payments</h3>
                {remainingBalance > 0 && (
                  <button
                    onClick={handleAddPayment}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Add Payment
                  </button>
                )}
              </div>
              
              {/* Show existing payments */}
              {totalPaid > 0 && (
                <div className="mb-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-300">Already Paid:</span>
                    <span className="text-emerald-400 font-semibold">₹{totalPaid.toLocaleString()}</span>
                  </div>
                  {remainingBalance <= 0 && (
                    <p className="text-xs text-emerald-400 mt-1">✓ Payment complete</p>
                  )}
                </div>
              )}
              
              <div className="space-y-3">
                {payments.map((payment, index) => (
                  <div key={index} className="flex items-center gap-2 p-3 bg-slate-800 rounded-lg">
                    <select
                      value={payment.method}
                      onChange={(e) => handlePaymentChange(index, 'method', e.target.value)}
                      className="px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm min-h-[44px]"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="card">Card</option>
                    </select>
                    <input
                      type="number"
                      value={payment.amount || ''}
                      onChange={(e) => handlePaymentChange(index, 'amount', parseFloat(e.target.value) || 0)}
                      placeholder="Amount"
                      min="0"
                      step="0.01"
                      className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 text-sm min-h-[44px]"
                    />
                    <button
                      onClick={() => handleRemovePayment(index)}
                      className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              {totalPaid > 0 && (
                <div className="mt-3 p-3 bg-slate-800 rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Previously paid:</span>
                    <span className="text-white">₹{totalPaid.toLocaleString()}</span>
                  </div>
                </div>
              )}
              <div className="mt-3 p-3 bg-slate-800 rounded-lg">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-medium">Remaining Balance:</span>
                  <span className={`text-lg font-bold ${remainingBalance > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    ₹{Math.abs(remainingBalance).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>


            {(() => {
              // Check if expected checkout date is NOT today
              const isEarlyCheckout = selectedBooking?.expectedCheckOutAt 
                ? (() => {
                    const expectedDate = new Date(selectedBooking.expectedCheckOutAt);
                    const today = new Date();
                    // Compare dates (ignore time)
                    const expectedDateOnly = new Date(expectedDate.getFullYear(), expectedDate.getMonth(), expectedDate.getDate());
                    const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                    return expectedDateOnly.getTime() !== todayOnly.getTime();
                  })()
                : false;

              // Show Early Checkout button only if:
              // 1. Checkout date is not today (early checkout scenario)
              // 2. Booking is not overdue
              // 3. Early checkout hasn't been applied
              const bookingIsOverdue = selectedBooking ? isOverdue(selectedBooking) : false;
              if (isEarlyCheckout && 
                  !bookingIsOverdue &&
                  selectedBooking?.status === 'ACTIVE' && 
                  (selectedBooking.actualNightsStayed === null || selectedBooking.actualNightsStayed === undefined)) {
                return (
                  <button
                    onClick={async () => {
                      // Refresh booking data before showing modal to ensure latest POS charges
                      try {
                        const refreshedBooking = await hotel.bookings.getById(selectedBooking._id);
                        setSelectedBooking(refreshedBooking);
                      } catch (error) {
                        console.error('Failed to refresh booking:', error);
                      }
                      setShowEarlyCheckoutModal(true);
                    }}
                    disabled={processingEarlyCheckout}
                    className="w-full px-4 py-3 bg-yellow-500 hover:bg-yellow-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-5 h-5" />
                    {processingEarlyCheckout ? 'Processing...' : 'Early Checkout'}
                  </button>
                );
              }

              // Show normal checkout button
              return (
                <button
                  onClick={handleCheckOut}
                  disabled={loading || remainingBalance > 0 || (selectedBooking?.status !== 'ACTIVE')}
                  className="w-full px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] flex items-center justify-center gap-2"
                >
                  <LogOut className="w-5 h-5" />
                  {loading ? 'Processing...' : 'Confirm Check-Out'}
                </button>
              );
            })()}
          </div>
        ) : (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12 flex items-center justify-center">
            <p className="text-slate-400">Select a booking to view details</p>
          </div>
        )}
      </div>

      {/* Stay Rating Modal */}
      {showRatingModal && selectedBooking && (
        <StayRatingModal
          open={showRatingModal}
          onClose={() => {
            setShowRatingModal(false);
            handleRatingComplete();
          }}
          bookingId={selectedBooking._id}
          guestName={typeof selectedBooking.customerId === 'object' ? selectedBooking.customerId.fullName : 'Guest'}
          onSuccess={handleRatingComplete}
        />
      )}

      {/* Invoice Modal */}
      {showInvoice && invoiceData && (
        <InvoiceModal
          invoiceData={invoiceData}
          customerPhone={typeof selectedBooking?.customerId === 'object' ? selectedBooking.customerId.phone : undefined}
          onClose={() => {
            setShowInvoice(false);
            navigate('/admin/hotel/bookings');
          }}
        />
      )}

      {/* Edit Booking Modal (for Charge extra from overdue warning) */}
      {showEditBookingModal && bookingToEdit && (
        <EditBookingModal
          booking={bookingToEdit}
          isOpen={showEditBookingModal}
          onClose={() => {
            setShowEditBookingModal(false);
            setBookingToEdit(null);
          }}
          onSuccess={async () => {
            setShowEditBookingModal(false);
            setBookingToEdit(null);
            // Refresh bookings and selected booking after edits
            await fetchActiveBookings();
            if (selectedBooking) {
              try {
                const refreshed = await hotel.bookings.getById(selectedBooking._id);
                setSelectedBooking(refreshed);
              } catch (error) {
                console.error('Failed to refresh selected booking after edit:', error);
              }
            }
            showToast.success('Booking updated successfully');
          }}
        />
      )}

      {/* Extend Checkout Date Modal */}
      {showExtendModal && selectedBooking && selectedRoom && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 max-w-md w-full space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Extend Checkout Date</h2>
              <p className="text-sm text-slate-400">Update expected checkout date and recalculate charges</p>
            </div>

            <div className="space-y-3 bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Current Expected Checkout:</span>
                <span className="text-white">
                  {selectedBooking.expectedCheckOutAt 
                    ? new Date(selectedBooking.expectedCheckOutAt).toLocaleString()
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Current Booked Nights:</span>
                <span className="text-white">{selectedBooking.intendedNights || 1}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Current Room Charges:</span>
                <span className="text-white">₹{(selectedBooking.baseRoomCharge || 0).toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2">
              <DateTimePicker
                label="New Checkout Date & Time"
                value={newCheckoutDate}
                onChange={(value) => setNewCheckoutDate(value)}
                min={selectedBooking.expectedCheckOutAt 
                  ? new Date(selectedBooking.expectedCheckOutAt).toISOString()
                  : new Date().toISOString()}
                showTime={true}
              />
              {newCheckoutDate && (() => {
                const newDate = new Date(newCheckoutDate);
                const checkInDate = new Date(selectedBooking.checkInDate);
                const diffTime = newDate.getTime() - checkInDate.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                const newNights = Math.max(1, diffDays);
                const newRoomCharge = newNights * selectedRoom.pricePerNight;
                const currentExtraCharges = selectedBooking.extraCharges || 0;
                const currentPosCharges = selectedBooking.posCharges || selectedBooking.miniMartTotal || 0;
                const newTotalAmount = newRoomCharge + currentExtraCharges + currentPosCharges;
                const currentAmountPaid = selectedBooking.amountPaid || 0;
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
                }}
                disabled={extendingCheckout}
                className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                onClick={handleExtendCheckout}
                disabled={extendingCheckout || !newCheckoutDate}
                className="flex-1 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 min-h-[44px] flex items-center justify-center gap-2"
              >
                {extendingCheckout ? 'Processing...' : 'Extend Checkout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Early Checkout Confirmation Modal */}
      {showEarlyCheckoutModal && selectedBooking && selectedRoom && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 max-w-md w-full space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Early Checkout</h2>
              <p className="text-sm text-slate-400">Adjust room charges based on actual stay duration</p>
            </div>

            <div className="space-y-3 bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">Booked Nights:</span>
                <span className="text-white font-medium">{selectedBooking.intendedNights || 1}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Actual Stayed Nights:</span>
                <span className="text-emerald-400 font-medium">{calculateActualNights()}</span>
              </div>
            </div>

            <div className="space-y-2 bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <p className="text-sm font-medium text-slate-300 mb-2">Room Charges will be updated:</p>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Old Room Charges:</span>
                <span className="text-white">₹{(selectedBooking.baseRoomCharge || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">
                  New Room Charges{selectedRooms.length > 1 ? ' (all rooms)' : ''}:
                </span>
                <span className="text-emerald-400 font-medium">
                  ₹{(calculateActualNights() * (totalNightlyRate || selectedRoom.pricePerNight)).toLocaleString()}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-700 mt-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">POS Charges:</span>
                  <span className="text-white">
                    ₹{(selectedBooking.posCharges || selectedBooking.miniMartTotal || 0).toLocaleString()}
                    <span className="text-slate-500 text-xs ml-2">(will be recalculated)</span>
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Extra Charges:</span>
                  <span className="text-white">
                    ₹{(selectedBooking.extraCharges || 0).toLocaleString()}
                    <span className="text-slate-500 text-xs ml-2">(unchanged)</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
              <p className="text-xs text-yellow-400">
                ⚠️ Remaining unused nights will not be charged.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowEarlyCheckoutModal(false)}
                disabled={processingEarlyCheckout}
                className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                onClick={handleEarlyCheckout}
                disabled={processingEarlyCheckout}
                className="flex-1 px-4 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 min-h-[44px] flex items-center justify-center gap-2"
              >
                {processingEarlyCheckout ? 'Processing...' : 'Confirm Early Checkout'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default CheckOutPage;

