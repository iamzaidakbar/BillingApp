import { useState, useEffect } from 'react';
import { X, Save, User } from 'lucide-react';
import { Booking, Customer } from '../../types/hotel';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';
import { Select } from '../ui/Select';

interface EditBookingModalProps {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditBookingModal({ booking, isOpen, onClose, onSuccess }: EditBookingModalProps) {
  const [pricePerNight, setPricePerNight] = useState(0);
  const [nights, setNights] = useState(1);
  const [extraCharges, setExtraCharges] = useState(0);
  const [numberOfGuests, setNumberOfGuests] = useState(1);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loading, setLoading] = useState(false);

  const room = typeof booking.roomId === 'object' ? booking.roomId : null;
  
  // Get number of rooms for discount calculation
  const numberOfRooms = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
    ? booking.roomIds.length
    : 1;
  
  // Get discount per room per night
  const discountPerRoomPerNight = booking.discount || 0;

  // Get current customer ID
  const currentCustomerId = typeof booking.customerId === 'object' 
    ? booking.customerId._id || booking.customerId 
    : booking.customerId;

  useEffect(() => {
    if (booking && room) {
      setPricePerNight(room.pricePerNight || booking.baseRoomCharge / (booking.intendedNights || 1));
      setNights(booking.intendedNights || 1);
      setExtraCharges(booking.extraCharges || 0);
      setNumberOfGuests(booking.numberOfGuests || 1);
      setSelectedCustomerId(currentCustomerId as string);
    }
  }, [booking, room, currentCustomerId]);

  // Fetch customers when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchCustomers();
    }
  }, [isOpen]);

  const fetchCustomers = async () => {
    try {
      setLoadingCustomers(true);
      const customersList = await hotel.customers.list();
      setCustomers(customersList);
    } catch (error) {
      console.error('Failed to fetch customers:', error);
      showToast.error('Failed to load customers');
    } finally {
      setLoadingCustomers(false);
    }
  };

  if (!isOpen || !booking || !room) return null;

  // Calculate live totals with discount: baseRoomCharge + extraCharges + posCharges
  // Discount is applied per room per night, so total discount = discount * numberOfRooms * nights
  const totalDiscountPerNight = discountPerRoomPerNight * numberOfRooms;
  const effectiveNightlyRate = (pricePerNight * numberOfRooms) - totalDiscountPerNight;
  const baseRoomCharge = Math.max(0, nights * effectiveNightlyRate);
  const posCharges = booking.posCharges || 0;
  const totalAmount = Math.max(0, baseRoomCharge + extraCharges + posCharges);
  const amountPaid = booking.amountPaid || 0;
  const balanceDue = Math.max(0, totalAmount - amountPaid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (pricePerNight < 0) {
      showToast.error('Price per night cannot be negative');
      return;
    }

    if (nights < 1) {
      showToast.error('Number of nights must be at least 1');
      return;
    }

    if (numberOfGuests < 1) {
      showToast.error('Number of guests must be at least 1');
      return;
    }

    try {
      setLoading(true);
      const editData: { pricePerNight?: number; nights?: number; extraCharges?: number; customerId?: string; numberOfGuests?: number } = {
        pricePerNight,
        nights,
        extraCharges,
        numberOfGuests,
      };
      
      // Only include customerId if it has changed
      if (selectedCustomerId && selectedCustomerId !== currentCustomerId) {
        editData.customerId = selectedCustomerId;
      }
      
      await hotel.bookings.edit(booking._id, editData);
      onSuccess();
    } catch (error: any) {
      console.error('Failed to update booking:', error);
      showToast.error(error.response?.data?.message || 'Failed to update booking');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-6xl border border-slate-700 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
          <div>
            <h3 className="text-lg font-semibold text-white">Edit Booking</h3>
            <p className="text-sm text-slate-400 mt-1">
              Room {room.roomNumber} • Guest: {typeof booking.customerId === 'object' ? booking.customerId.fullName : 'Unknown'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          <form onSubmit={handleSubmit} className="p-5">
            <div className="grid grid-cols-2 gap-6">
              {/* Left Column - Form Fields */}
              <div className="space-y-4">
                <div>
                  <label htmlFor="customer" className="block text-sm font-medium text-slate-300 mb-2">
                    Guest (Customer)
                  </label>
                  <Select
                    value={selectedCustomerId}
                    onChange={setSelectedCustomerId}
                    options={customers.map((customer) => ({
                      value: customer._id,
                      label: `${customer.fullName} - ${customer.phone}`,
                    }))}
                    placeholder={loadingCustomers ? "Loading customers..." : "Select customer..."}
                    icon={<User className="w-5 h-5 text-slate-400" />}
                    searchable={true}
                    disabled={loadingCustomers}
                  />
                </div>

                <div>
                  <label htmlFor="pricePerNight" className="block text-sm font-medium text-slate-300 mb-2">
                    Price Per Night (₹)
                  </label>
                  <input
                    id="pricePerNight"
                    type="number"
                    value={pricePerNight}
                    onChange={(e) => setPricePerNight(parseFloat(e.target.value) || 0)}
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="nights" className="block text-sm font-medium text-slate-300 mb-2">
                    Number of Nights
                  </label>
                  <input
                    id="nights"
                    type="number"
                    value={nights}
                    onChange={(e) => setNights(parseInt(e.target.value) || 1)}
                    min="1"
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="extraCharges" className="block text-sm font-medium text-slate-300 mb-2">
                    Extra Charges (₹)
                    <span className="text-xs text-slate-500 ml-2">Can be positive or negative</span>
                  </label>
                  <input
                    id="extraCharges"
                    type="number"
                    value={extraCharges}
                    onChange={(e) => setExtraCharges(parseFloat(e.target.value) || 0)}
                    step="0.01"
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="numberOfGuests" className="block text-sm font-medium text-slate-300 mb-2">
                    Number of Guests
                  </label>
                  <input
                    id="numberOfGuests"
                    type="number"
                    value={numberOfGuests}
                    onChange={(e) => setNumberOfGuests(parseInt(e.target.value) || 1)}
                    min="1"
                    className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    required
                  />
                </div>
              </div>

              {/* Right Column - Financial Summary */}
              <div className="space-y-4">
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 space-y-3 sticky top-0">
                  <h4 className="text-sm font-semibold text-slate-300 mb-3">Financial Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Room Charge (before discount):</span>
                      <span className="text-white font-medium">₹{(nights * pricePerNight * numberOfRooms).toLocaleString()}</span>
                    </div>
                    {discountPerRoomPerNight > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Discount ({discountPerRoomPerNight} × {numberOfRooms} rooms × {nights} nights):</span>
                        <span className="text-emerald-400 font-medium">-₹{(totalDiscountPerNight * nights).toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-400">Base Room Charge (after discount):</span>
                      <span className="text-white font-medium">₹{baseRoomCharge.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Extra Charges:</span>
                      <span className={`font-medium ${extraCharges >= 0 ? 'text-orange-400' : 'text-emerald-400'}`}>
                        {extraCharges >= 0 ? '+' : ''}₹{extraCharges.toLocaleString()}
                      </span>
                    </div>
                    {(booking.posCharges || booking.miniMartTotal || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">POS Charges:</span>
                        <span className="text-white font-medium">₹{(booking.posCharges || booking.miniMartTotal || 0).toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-slate-700">
                      <span className="text-slate-300 font-semibold">Total Amount:</span>
                      <span className="text-emerald-400 font-bold text-lg">₹{totalAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Amount Paid:</span>
                      <span className="text-blue-400 font-medium">₹{amountPaid.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-700">
                      <span className="text-slate-300 font-semibold">Balance Due:</span>
                      <span className={`font-bold text-lg ${balanceDue > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                        ₹{balanceDue.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Actions - Fixed at bottom */}
        <div className="flex items-center gap-3 p-5 border-t border-slate-700 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

