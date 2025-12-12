import { useState } from 'react';
import { X, LogOut, ShoppingCart, Edit, Calendar, User, Bed, IndianRupee } from 'lucide-react';
import { Booking } from '../../types/hotel';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';

interface BookingDetailModalProps {
  booking: Booking | null;
  onClose: () => void;
  onUpdate: () => void;
}

export function BookingDetailModal({ booking, onClose, onUpdate }: BookingDetailModalProps) {
  const navigate = useNavigate();
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [newCheckIn, setNewCheckIn] = useState('');
  const [newCheckOut, setNewCheckOut] = useState('');

  if (!booking) return null;

  const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
  const room = typeof booking.roomId === 'object' ? booking.roomId : null;

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const handleCheckout = () => {
    navigate(`/admin/hotel/checkout?bookingId=${booking._id}`);
    onClose();
  };

  const handleAddCharge = () => {
    navigate(`/admin/pos?bookingId=${booking._id}`);
    onClose();
  };

  const handleReschedule = async () => {
    if (!newCheckIn || !newCheckOut) {
      showToast.error('Please select both check-in and check-out dates');
      return;
    }

    try {
      setIsRescheduling(true);
      await hotel.reschedule({
        bookingId: booking._id,
        newCheckInDate: newCheckIn,
        newCheckOutDate: newCheckOut,
      });
      showToast.success('Booking rescheduled successfully');
      onUpdate();
      onClose();
    } catch (error: any) {
      showToast.error(error.response?.data?.message || 'Failed to reschedule booking');
    } finally {
      setIsRescheduling(false);
    }
  };

  const handleStartReschedule = () => {
    setIsRescheduling(true);
    setNewCheckIn(booking.checkInDate.split('T')[0]);
    setNewCheckOut(booking.checkOutDate ? booking.checkOutDate.split('T')[0] : '');
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl w-full max-w-2xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
          <h3 className="text-lg font-semibold text-white">Booking Details</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Guest Information */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <User className="w-5 h-5 text-emerald-400" />
              <h4 className="font-semibold text-white">Guest Information</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-slate-400 mb-1">Name</p>
                <p className="text-white font-medium">{customer?.fullName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Phone</p>
                <p className="text-white">{customer?.phone || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Aadhaar</p>
                <p className="text-white">{customer?.adhaarNumber || 'N/A'}</p>
              </div>
              {customer?.address && (
                <div>
                  <p className="text-slate-400 mb-1">Address</p>
                  <p className="text-white">{customer.address}</p>
                </div>
              )}
            </div>
          </div>

          {/* Booking Details */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <Bed className="w-5 h-5 text-blue-400" />
              <h4 className="font-semibold text-white">Booking Details</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-slate-400 mb-1">Room</p>
                <p className="text-white font-medium">{room?.roomNumber || 'N/A'} ({room?.type || 'N/A'})</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Status</p>
                <span
                  className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    booking.paymentStatus === 'paid'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : booking.paymentStatus === 'partial'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  {booking.paymentStatus.toUpperCase()}
                </span>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Check-In</p>
                <p className="text-white">{formatDate(booking.checkInDate)}</p>
              </div>
              {booking.checkOutDate && (
                <div>
                  <p className="text-slate-400 mb-1">Check-Out</p>
                  <p className="text-white">{formatDate(booking.checkOutDate)}</p>
                </div>
              )}
              <div>
                <p className="text-slate-400 mb-1">Guests</p>
                <p className="text-white">{booking.numberOfGuests}</p>
              </div>
              {booking.reasonForVisit && (
                <div>
                  <p className="text-slate-400 mb-1">Reason</p>
                  <p className="text-white">{booking.reasonForVisit}</p>
                </div>
              )}
            </div>
          </div>

          {/* Financial Summary */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <IndianRupee className="w-5 h-5 text-amber-400" />
              <h4 className="font-semibold text-white">Financial Summary</h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Amount</span>
                <span className="text-white font-semibold">{formatPrice(booking.totalAmount)}</span>
              </div>
              {booking.miniMartTotal && booking.miniMartTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">MiniMart Charges</span>
                  <span className="text-white">{formatPrice(booking.miniMartTotal)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Reschedule Section */}
          {isRescheduling && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
              <h4 className="font-semibold text-white mb-4">Reschedule Booking</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">New Check-In</label>
                  <input
                    type="date"
                    value={newCheckIn}
                    onChange={(e) => setNewCheckIn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">New Check-Out</label>
                  <input
                    type="date"
                    value={newCheckOut}
                    onChange={(e) => setNewCheckOut(e.target.value)}
                    min={newCheckIn}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 min-h-[44px]"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={handleReschedule}
                  disabled={isRescheduling}
                  className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  {isRescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
                </button>
                <button
                  onClick={() => setIsRescheduling(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-5 border-t border-slate-700 flex flex-col sm:flex-row gap-3 flex-shrink-0">
          {!booking.checkOutDate && (
            <>
              <button
                onClick={handleCheckout}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
              >
                <LogOut className="w-4 h-4" />
                Go to Checkout
              </button>
              <button
                onClick={handleAddCharge}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
              >
                <ShoppingCart className="w-4 h-4" />
                Add MiniMart Charge
              </button>
            </>
          )}
          {!isRescheduling && (
            <button
              onClick={handleStartReschedule}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
            >
              <Calendar className="w-4 h-4" />
              Reschedule
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default BookingDetailModal;

