import { useState, useMemo, useEffect } from 'react';
import { X, CreditCard, Banknote, Smartphone, DollarSign, User, Plus, Trash2, AlertCircle, Bed, Search } from 'lucide-react';
import { Basket, Payment } from '../types/pos';
import { hotel } from '../lib/api';
import { Booking } from '../types/hotel';
import showToast from '../lib/toast';

type PaymentMethod = 'CASH' | 'CARD' | 'UPI' | 'OTHER';

interface PaymentRow {
  id: string;
  method: PaymentMethod;
  amount: string;
  reference: string;
}

interface PaymentModalProps {
  basket: Basket;
  onConfirm: (payments: Payment[], customerName: string) => void;
  onChargeToRoom: (customerName: string, bookingId: string) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const paymentMethodOptions: { id: PaymentMethod; label: string; icon: React.ElementType }[] = [
  { id: 'CASH', label: 'Cash', icon: Banknote },
  { id: 'CARD', label: 'Card', icon: CreditCard },
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'OTHER', label: 'Other', icon: DollarSign },
];

export function PaymentModal({ basket, onConfirm, onChargeToRoom, onCancel, isLoading }: PaymentModalProps) {
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([
    { id: '1', method: 'CASH', amount: basket.total.toFixed(2), reference: '' },
  ]);
  const [customerName, setCustomerName] = useState<string>('');
  const [showChargeToRoom, setShowChargeToRoom] = useState(false);
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [loadingBookings, setLoadingBookings] = useState(false);

  // Fetch active bookings when "Charge to Room" is clicked
  useEffect(() => {
    if (showChargeToRoom) {
      fetchActiveBookings();
    }
  }, [showChargeToRoom]);

  const fetchActiveBookings = async () => {
    try {
      setLoadingBookings(true);
      const bookings = await hotel.bookings.getActive();
      setActiveBookings(bookings);
    } catch (error) {
      console.error('Failed to fetch active bookings:', error);
      showToast.error('Failed to load active bookings');
      setShowChargeToRoom(false);
    } finally {
      setLoadingBookings(false);
    }
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const { totalPaid, remainingDue, change, isValid, hasZeroPayment } = useMemo(() => {
    const totalPaid = paymentRows.reduce((sum, row) => sum + (parseFloat(row.amount) || 0), 0);
    const remainingDue = Math.max(0, basket.total - totalPaid);
    const change = Math.max(0, totalPaid - basket.total);
    const hasZeroPayment = paymentRows.some(row => {
      const amount = parseFloat(row.amount);
      return isNaN(amount) || amount <= 0;
    });
    const isValid = totalPaid >= basket.total && !hasZeroPayment;
    return { totalPaid, remainingDue, change, isValid, hasZeroPayment };
  }, [paymentRows, basket.total]);

  const addPaymentRow = () => {
    const newId = (Math.max(...paymentRows.map(r => parseInt(r.id))) + 1).toString();
    setPaymentRows([
      ...paymentRows,
      { id: newId, method: 'CASH', amount: remainingDue.toFixed(2), reference: '' },
    ]);
  };

  const removePaymentRow = (id: string) => {
    if (paymentRows.length > 1) {
      setPaymentRows(paymentRows.filter((row) => row.id !== id));
    }
  };

  const updatePaymentRow = (id: string, updates: Partial<PaymentRow>) => {
    setPaymentRows(paymentRows.map((row) => (row.id === id ? { ...row, ...updates } : row)));
  };

  const validateCustomerName = (): boolean => {
    if (!customerName || customerName.trim().length < 2) {
      showToast.error('Customer name is required (minimum 2 characters)');
      return false;
    }
    return true;
  };

  const validatePayments = (): boolean => {
    // Check customer name
    if (!validateCustomerName()) {
      return false;
    }

    // Check for empty basket (shouldn't happen but safety check)
    if (basket.items.length === 0) {
      showToast.error('Cart is empty');
      return false;
    }

    // Check for zero or invalid payments
    for (let i = 0; i < paymentRows.length; i++) {
      const amount = parseFloat(paymentRows[i].amount);
      if (isNaN(amount) || amount <= 0) {
        showToast.error(`Payment ${i + 1} amount must be greater than 0`);
        return false;
      }
    }

    // Check total payment
    if (totalPaid < basket.total) {
      showToast.error(`Payment is short by ${formatPrice(basket.total - totalPaid)}`);
      return false;
    }

    return true;
  };

  const handleConfirm = () => {
    if (!validatePayments()) return;

    const payments: Payment[] = paymentRows
      .filter((row) => parseFloat(row.amount) > 0)
      .map((row) => ({
        method: row.method,
        amount: parseFloat(row.amount),
        reference: row.reference.trim() || undefined,
      }));
    
    onConfirm(payments, customerName.trim());
  };

  const handleChargeToRoom = () => {
    if (!validateCustomerName()) return;

    if (activeBookings.length === 0) {
      showToast.error('No active bookings available');
      return;
    }

    if (!selectedBooking) {
      showToast.error('Please select a booking');
      return;
    }

    onChargeToRoom(customerName.trim(), selectedBooking._id);
  };

  const filteredBookings = useMemo(() => {
    if (!bookingSearch.trim()) return activeBookings;
    
    const query = bookingSearch.toLowerCase();
    return activeBookings.filter((booking) => {
      const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
      const room = typeof booking.roomId === 'object' ? booking.roomId : null;
      const customerName = customer?.fullName || '';
      const roomNumber = room?.roomNumber || '';
      
      return customerName.toLowerCase().includes(query) || roomNumber.toLowerCase().includes(query);
    });
  }, [activeBookings, bookingSearch]);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-slate-900 rounded-2xl w-full max-w-lg border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-700 flex-shrink-0">
          <h3 className="text-lg sm:text-xl font-semibold text-white">Complete Payment</h3>
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 sm:space-y-5">
          <div className="text-center py-4 sm:py-4 bg-gradient-to-br from-slate-800 to-slate-800/50 rounded-xl border border-slate-700">
            <p className="text-xs sm:text-sm text-slate-400 mb-1">Total Amount Due</p>
            <p className="text-3xl sm:text-4xl font-bold text-emerald-400">
              {formatPrice(basket.total)}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Customer Name <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name (required)"
                className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 min-h-[44px]"
                required
              />
            </div>
            {customerName.trim().length > 0 && customerName.trim().length < 2 && (
              <p className="text-xs text-red-400 mt-1">Customer name must be at least 2 characters</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Payment Methods
            </label>
            <div className="space-y-3">
              {paymentRows.map((row, index) => {
                const amount = parseFloat(row.amount);
                const isInvalidAmount = isNaN(amount) || amount <= 0;

                return (
                  <div
                    key={row.id}
                    className={`bg-slate-800/70 rounded-xl p-4 border ${
                      isInvalidAmount ? 'border-red-500/50' : 'border-slate-700/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-medium text-slate-500 uppercase">
                        Payment {index + 1}
                      </span>
                      {paymentRows.length > 1 && (
                        <button
                          onClick={() => removePaymentRow(row.id)}
                          className="ml-auto p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-4 gap-2 mb-3">
                      {paymentMethodOptions.map((method) => (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => updatePaymentRow(row.id, { method: method.id })}
                          className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-all min-h-[44px] ${
                            row.method === method.id
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                              : 'border-slate-600 bg-slate-700/50 text-slate-400 hover:border-slate-500'
                          }`}
                        >
                          <method.icon className="w-4 h-4" />
                          <span className="text-[10px] font-medium">{method.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <input
                          type="number"
                          value={row.amount}
                          onChange={(e) => updatePaymentRow(row.id, { amount: e.target.value })}
                          placeholder="Amount"
                          min="0"
                          step="0.01"
                          className={`w-full px-3 sm:px-4 py-2.5 sm:py-2.5 bg-slate-700 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-base sm:text-lg font-semibold min-h-[44px] ${
                            isInvalidAmount ? 'border-red-500' : 'border-slate-600'
                          }`}
                        />
                        {isInvalidAmount && (
                          <p className="text-xs text-red-400 mt-1">Amount must be greater than 0</p>
                        )}
                      </div>
                      {(row.method === 'CARD' || row.method === 'UPI') && (
                        <div className="flex-1">
                          <input
                            type="text"
                            value={row.reference}
                            onChange={(e) => updatePaymentRow(row.id, { reference: e.target.value })}
                            placeholder="Ref/Transaction ID"
                            className="w-full px-3 sm:px-4 py-2.5 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm min-h-[44px]"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addPaymentRow}
              className="w-full mt-3 py-2.5 border-2 border-dashed border-slate-600 rounded-xl text-slate-400 hover:border-emerald-500/50 hover:text-emerald-400 transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Split Payment
            </button>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Total Paid</span>
              <span className={totalPaid >= basket.total ? 'text-emerald-400' : 'text-white'}>
                {formatPrice(totalPaid)}
              </span>
            </div>
            {remainingDue > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-amber-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Remaining Due
                </span>
                <span className="text-amber-400 font-semibold">{formatPrice(remainingDue)}</span>
              </div>
            )}
            {hasZeroPayment && (
              <div className="flex justify-between text-sm">
                <span className="text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Invalid payment amount
                </span>
              </div>
            )}
            {change > 0 && (
              <div className="flex justify-between text-sm pt-2 border-t border-slate-700">
                <span className="text-emerald-400">Change to Return</span>
                <span className="text-emerald-400 font-bold text-lg">{formatPrice(change)}</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-slate-700 flex flex-col gap-3 flex-shrink-0">
          {/* Charge to Room Button */}
          <button
            onClick={() => {
              if (!validateCustomerName()) return;
              if (activeBookings.length === 0) {
                fetchActiveBookings();
              }
              setShowChargeToRoom(true);
            }}
            disabled={isLoading || !customerName.trim() || customerName.trim().length < 2}
            className="w-full px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Bed className="w-5 h-5" />
            Charge to Room
          </button>

          {/* Payment Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onCancel}
              disabled={isLoading}
              className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors disabled:opacity-50 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isLoading || !isValid || !customerName.trim() || customerName.trim().length < 2}
              className={`flex-1 px-4 py-3 sm:py-4 font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[44px] ${
                isValid && customerName.trim().length >= 2
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  Confirm Payment
                </>
              )}
            </button>
          </div>
        </div>

        {/* Charge to Room Modal */}
        {showChargeToRoom && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <div className="bg-slate-900 rounded-2xl w-full max-w-2xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
                <h3 className="text-lg font-semibold text-white">Select Booking to Charge</h3>
                <button
                  onClick={() => {
                    setShowChargeToRoom(false);
                    setSelectedBooking(null);
                    setBookingSearch('');
                  }}
                  className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search by customer name or room number..."
                    className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
                  />
                </div>

                {/* Booking List */}
                {loadingBookings ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : filteredBookings.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <Bed className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No active bookings found</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredBookings.map((booking) => {
                      const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
                      const room = typeof booking.roomId === 'object' ? booking.roomId : null;
                      const isSelected = selectedBooking?._id === booking._id;
                      
                      return (
                        <button
                          key={booking._id}
                          onClick={() => setSelectedBooking(booking)}
                          className={`w-full p-4 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500/10'
                              : 'border-slate-800 hover:border-slate-700 bg-slate-800/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-white">Room {room?.roomNumber || 'N/A'}</p>
                              <p className="text-sm text-slate-400">Occupied by: {customer?.fullName || 'Unknown'}</p>
                              <p className="text-xs text-slate-500 mt-1">
                                Check-in: {new Date(booking.checkInDate).toLocaleDateString()}
                              </p>
                            </div>
                            {isSelected && (
                              <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                                <div className="w-2 h-2 rounded-full bg-white" />
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-5 border-t border-slate-700 flex flex-col sm:flex-row gap-3 flex-shrink-0">
                <button
                  onClick={() => {
                    setShowChargeToRoom(false);
                    setSelectedBooking(null);
                    setBookingSearch('');
                  }}
                  className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChargeToRoom}
                  disabled={!selectedBooking || isLoading}
                  className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <Bed className="w-5 h-5" />
                  Charge to Room
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PaymentModal;
