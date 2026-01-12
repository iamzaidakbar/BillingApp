import { useState, useEffect } from 'react';
import { LogIn, RefreshCw, User, Users, CreditCard, FileText, MapPin, Phone, Mail, Building2, Clock, UserCheck, KeyRound } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Customer, Room, CheckInDTO } from '../../types/hotel';
import showToast from '../../lib/toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DateTimePicker } from '../../components/ui/DateTimePicker';
import { Select } from '../../components/ui/Select';
import { RoomSelector } from '../../components/hotel/RoomSelector';
import { normalizeId } from '../../utils/helpers';
import { validateCheckInForm, CheckInFormData, CheckInValidationContext } from '../../utils/validations/checkIn';

export function CheckInPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loading, setLoading] = useState(false);
  // Helper function to get default checkout time (today at 11 AM)
  const getDefaultCheckoutTime = (): string => {
    const today = new Date();
    today.setHours(11, 0, 0, 0); // Set to 11:00 AM
    // If current time is past 11 AM, set to tomorrow at 11 AM
    if (today.getTime() <= new Date().getTime()) {
      today.setDate(today.getDate() + 1);
    }
    return today.toISOString();
  };

  // Helper function to get default check-in time (current date/time)
  const getDefaultCheckInTime = (): string => {
    return new Date().toISOString();
  };

  const [formData, setFormData] = useState<
    Omit<CheckInDTO, 'expectedCheckOutAt' | 'checkInDate'> & { 
      expectedCheckOutAt: string;
      checkInDate: string;
    }
  >({
    customerId: undefined,
    customerData: undefined,
    // New multi-room support: prefer roomIds, keep roomId for backward compatibility
    roomIds: [],
    roomId: '',
    checkInDate: getDefaultCheckInTime(), // Default to current date/time
    expectedCheckOutAt: getDefaultCheckoutTime(), // Default to 11 AM (today or tomorrow)
    reasonForVisit: '',
    numberOfGuests: 1,
    idProofType: 'adhaar',
    idProofNumber: '',
    discount: 0, // Discount per room per night
  });
  
  // Calculate intended nights from check-in and expected checkout
  const calculateIntendedNights = (): number => {
    if (!formData.expectedCheckOutAt || !formData.checkInDate) return 0;
    const checkIn = new Date(formData.checkInDate);
    const checkOut = new Date(formData.expectedCheckOutAt);
    if (checkOut <= checkIn) return 0;
    const diffTime = checkOut.getTime() - checkIn.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  };
  
  const intendedNights = calculateIntendedNights();
  const [useExistingCustomer, setUseExistingCustomer] = useState(true);

  // Total nightly rate for selected rooms (for preview only)
  const selectedRooms = rooms.filter((room) =>
    (formData.roomIds || []).includes(room._id)
  );
  const totalNightlyRate = selectedRooms.reduce(
    (sum, room) => sum + room.pricePerNight,
    0
  );

  // Calculate effective room price with discount
  const discount = formData.discount || 0;
  const minRoomPrice = selectedRooms.length > 0 
    ? Math.min(...selectedRooms.map((room) => room.pricePerNight))
    : 0;
  const maxDiscountAllowed = minRoomPrice;
  const totalDiscountPerNight = discount * selectedRooms.length;
  const effectiveNightlyRate = Math.max(0, totalNightlyRate - totalDiscountPerNight);
  const totalRoomCharges = intendedNights * effectiveNightlyRate;

  // Reset form when switching between existing/new customer
  useEffect(() => {
    if (useExistingCustomer) {
      // Clear customer data when switching to existing customer
      setFormData((prev) => ({
        ...prev,
        customerId: undefined,
        customerData: undefined,
      }));
    } else {
      // Initialize customer data when switching to new customer
      setFormData((prev) => ({
        ...prev,
        customerId: undefined,
        customerData: {
          fullName: '',
          phone: '',
          email: '',
          address: '',
        },
      }));
    }
  }, [useExistingCustomer]);

  useEffect(() => {
    fetchData();
  }, []);

  // Auto-fill from URL params
  useEffect(() => {
    const roomParam = searchParams.get('room');

    if (roomParam && rooms.length > 0) {
      const room = rooms.find((r) => r.roomNumber === roomParam);
      if (room) {
        setFormData((prev) => ({
          ...prev,
          roomId: room._id,
          roomIds: [room._id],
        }));
      }
    }

    // Date is handled in the form (read-only check-in date field)
  }, [searchParams, rooms]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [customersData, roomsData] = await Promise.all([
        hotel.customers.list(),
        hotel.rooms.list(),
      ]);
      setCustomers(customersData);
      setRooms(roomsData.filter((r) => r.status === 'available'));
    } catch (error) {
      console.error('Failed to fetch data:', error);
      showToast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Get room IDs for validation and submission
    const roomIds =
      formData.roomIds && formData.roomIds.length > 0
        ? formData.roomIds
        : formData.roomId
        ? [formData.roomId]
        : [];

    // Prepare validation context
    const validationContext: CheckInValidationContext = {
      useExistingCustomer,
      selectedRooms,
      maxDiscountAllowed,
    };

    // Validate entire form using validation utilities
    const validation = validateCheckInForm(formData as CheckInFormData, validationContext);

    if (!validation.isValid) {
      showToast.error(validation.error || 'Please fix the form errors');
      return;
    }

    try {
      setLoading(true);

      // Prepare customerData - include Aadhaar if ID proof type is "adhaar"
      const cleanedCustomerData = useExistingCustomer ? undefined : formData.customerData 
        ? {
            fullName: formData.customerData.fullName!,
            phone: formData.customerData.phone!,
            email: formData.customerData.email || undefined,
            address: formData.customerData.address!,
            // Include Aadhaar in customerData if ID proof type is "adhaar" (optional, for consistency)
            ...(formData.idProofType === 'adhaar' && formData.idProofNumber 
              ? { adhaarNumber: formData.idProofNumber } 
              : {}),
          }
        : undefined;

      const checkInData: CheckInDTO = {
        ...formData,
        roomIds,
        // For backward compatibility, always send first selected room as roomId
        roomId: roomIds[0],
        checkInDate: new Date(formData.checkInDate).toISOString(),
        expectedCheckOutAt: new Date(formData.expectedCheckOutAt).toISOString(),
        customerId: useExistingCustomer ? formData.customerId : undefined,
        customerData: cleanedCustomerData,
        // Only include discount if it's greater than 0
        discount: (formData.discount || 0) > 0 ? formData.discount : undefined,
      };
      await hotel.bookings.checkIn(checkInData);
      showToast.success('Check-in successful!');
      // Refresh rooms to show updated status
      await fetchData();
      // Small delay to show success message
      setTimeout(() => {
        navigate('/admin/hotel/bookings');
      }, 500);
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to check in';
      showToast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const availableRooms = rooms.filter((r) => r.status === 'available');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
            <LogIn className="w-7 h-7 text-emerald-400" />
            Check-In
          </h1>
          <p className="text-sm text-slate-400 mt-1">Register a new guest</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center hover:scale-105"
          title="Refresh"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        {/* Horizontal Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {/* Customer Section */}
          <div className="lg:col-span-2 xl:col-span-1 space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <User className="w-5 h-5 text-emerald-400" />
              <label className="text-sm font-semibold text-slate-300">Customer Information</label>
            </div>
            
            <div className="flex items-center gap-4 p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <label className="flex items-center gap-2 cursor-pointer flex-1 group">
                <input
                  type="radio"
                  checked={useExistingCustomer}
                  onChange={() => {
                    setUseExistingCustomer(true);
                    setFormData({ ...formData, customerId: undefined, customerData: undefined });
                  }}
                  className="w-4 h-4 text-emerald-500 cursor-pointer"
                />
                <UserCheck className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                <span className="text-slate-300 text-sm font-medium">Existing</span>
              </label>
              <div className="w-px h-6 bg-slate-700"></div>
              <label className="flex items-center gap-2 cursor-pointer flex-1 group">
                <input
                  type="radio"
                  checked={!useExistingCustomer}
                  onChange={() => {
                    setUseExistingCustomer(false);
                    setFormData({ ...formData, customerId: undefined, customerData: undefined });
                  }}
                  className="w-4 h-4 text-emerald-500 cursor-pointer"
                />
                <User className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                <span className="text-slate-300 text-sm font-medium">New</span>
              </label>
            </div>

            {useExistingCustomer ? (
              <div className="relative">
                <Select
                  value={formData.customerId || ''}
                  onChange={async (customerId) => {
                    setFormData({ ...formData, customerId });
                  
                  // Auto-fill ID proof from customer's most recent booking
                  if (customerId) {
                    setLoadingBookings(true);
                    try {
                      // TODO: Optimize - Create backend endpoint GET /hotel/bookings?customerId=xxx
                      // For now, fetch all bookings and filter client-side
                      const allBookings = await hotel.bookings.getAll();
                      const customerBookings = allBookings
                        .filter((booking) => {
                          const bookingCustomerId = normalizeId(booking.customerId);
                          return bookingCustomerId === customerId;
                        })
                        .sort((a, b) => {
                          // Sort by most recent first (by check-in date)
                          return new Date(b.checkInDate).getTime() - new Date(a.checkInDate).getTime();
                        });
                      
                      // Use ID proof from most recent booking if available
                      if (customerBookings.length > 0) {
                        const lastBooking = customerBookings[0];
                        if (lastBooking.idProofType && lastBooking.idProofNumber) {
                          setFormData((prev) => ({
                            ...prev,
                            customerId,
                            idProofType: lastBooking.idProofType,
                            idProofNumber: lastBooking.idProofNumber,
                          }));
                        }
                      }
                    } catch (error) {
                      if (import.meta.env.DEV) {
                        console.error('Failed to fetch customer bookings:', error);
                      }
                      // Continue without auto-fill if there's an error
                    } finally {
                      setLoadingBookings(false);
                    }
                  } else {
                    // Clear ID proof when customer is deselected
                    setFormData((prev) => ({
                      ...prev,
                      customerId: '',
                      idProofType: 'adhaar',
                      idProofNumber: '',
                    }));
                  }
                }}
                options={customers.map((customer) => ({
                  value: customer._id,
                  label: `${customer.fullName} - ${customer.phone}`,
                }))}
                placeholder={loadingBookings ? "Loading bookings..." : "Select customer..."}
                icon={<UserCheck className="w-5 h-5 text-slate-400" />}
                searchable={true}
                required
                disabled={loadingBookings}
              />
              {loadingBookings && (
                <div className="absolute right-12 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Full Name *"
                  value={formData.customerData?.fullName || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      customerData: { ...formData.customerData, fullName: e.target.value } as any,
                    })
                  }
                  maxLength={100}
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                  required
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="tel"
                  placeholder="Phone * (10 digits)"
                  value={formData.customerData?.phone || ''}
                  onChange={(e) => {
                    // Allow only digits, spaces, and + for phone
                    const value = e.target.value.replace(/[^\d+\s]/g, '');
                    setFormData({
                      ...formData,
                      customerData: { ...formData.customerData, phone: value } as any,
                    });
                  }}
                  maxLength={15}
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                  required
                />
              </div>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={formData.customerData?.email || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      customerData: { ...formData.customerData, email: e.target.value } as any,
                    })
                  }
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                />
              </div>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Address * (min 5 characters)"
                  value={formData.customerData?.address || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      customerData: { ...formData.customerData, address: e.target.value } as any,
                    })
                  }
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                  required
                  minLength={5}
                  maxLength={200}
                />
              </div>
            </div>
          )}
        </div>

          {/* Room & Booking Details Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="w-5 h-5 text-emerald-400" />
              <label className="text-sm font-semibold text-slate-300">Room & Booking</label>
            </div>
            
            <RoomSelector
              rooms={availableRooms}
              value={formData.roomIds && formData.roomIds.length > 0 ? formData.roomIds : formData.roomId}
              multiple
              onChange={(value) => {
                const roomIds = Array.isArray(value) ? value : value ? [value] : [];
                setFormData({
                  ...formData,
                  roomIds,
                  // Keep legacy roomId in sync for backward compatibility
                  roomId: roomIds[0] || '',
                });
              }}
              placeholder="Select room(s)..."
              required
            />

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Check-In Date & Time</label>
              <DateTimePicker
                value={formData.checkInDate}
                onChange={(value) => {
                  setFormData({ ...formData, checkInDate: value });
                  // Auto-update checkout date if it's before the new check-in date
                  if (formData.expectedCheckOutAt && new Date(formData.expectedCheckOutAt) <= new Date(value)) {
                    const newCheckOut = new Date(value);
                    newCheckOut.setDate(newCheckOut.getDate() + 1);
                    newCheckOut.setHours(11, 0, 0, 0);
                    setFormData({ ...formData, checkInDate: value, expectedCheckOutAt: newCheckOut.toISOString() });
                  }
                }}
                min={(() => {
                  // Allow today at start of day
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return today.toISOString();
                })()}
                placeholder="Select check-in date & time"
                required
                showTime={true}
              />
              <p className="mt-1 text-xs text-slate-500">
                Select today or any future date for advance booking
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Expected Check-Out</label>
              <DateTimePicker
                value={formData.expectedCheckOutAt}
                onChange={(value) => setFormData({ ...formData, expectedCheckOutAt: value })}
                min={formData.checkInDate || new Date().toISOString()}
                placeholder="Select checkout date & time"
                required
                showTime={true}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Discount (per room per night)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₹</span>
                <input
                  type="number"
                  min="0"
                  max={maxDiscountAllowed}
                  step="1"
                  value={formData.discount || 0}
                  onChange={(e) => {
                    const value = Math.max(0, Math.min(maxDiscountAllowed, parseFloat(e.target.value) || 0));
                    setFormData({ ...formData, discount: value });
                  }}
                  placeholder="0"
                  className="w-full pl-8 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                />
              </div>
              {selectedRooms.length > 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  Max discount: ₹{maxDiscountAllowed.toLocaleString()} (minimum room price)
                </p>
              )}
              {discount > maxDiscountAllowed && (
                <p className="mt-1 text-xs text-red-400">
                  Discount cannot exceed ₹{maxDiscountAllowed.toLocaleString()}
                </p>
              )}
              {formData.expectedCheckOutAt && intendedNights > 0 && (
                <div className="mt-2 space-y-1 text-sm">
                  <p className="text-emerald-400 flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                    Staying for {intendedNights} night
                    {intendedNights !== 1 ? 's' : ''}
                </p>
                  {selectedRooms.length > 0 && (
                    <div className="space-y-1">
                      {discount > 0 ? (
                        <>
                          <p className="text-slate-400">
                            {selectedRooms.length} room{selectedRooms.length !== 1 ? 's' : ''} • 
                            Original: ₹{(totalNightlyRate * intendedNights).toLocaleString()}
                          </p>
                          <p className="text-emerald-400 font-medium">
                            Discount: ₹{discount.toLocaleString()} per room/night • 
                            Total discount: ₹{(totalDiscountPerNight * intendedNights).toLocaleString()}
                          </p>
                          <p className="text-white font-semibold">
                            Effective price: ₹{totalRoomCharges.toLocaleString()} for stay
                          </p>
                        </>
                      ) : (
                    <p className="text-slate-400">
                          {selectedRooms.length} room{selectedRooms.length !== 1 ? 's' : ''} • 
                          Approx. ₹{(totalNightlyRate * intendedNights).toLocaleString()}
                      {' '}for stay (before extra/POS charges)
                    </p>
                      )}
                    </div>
                  )}
                </div>
              )}
              {formData.expectedCheckOutAt && intendedNights === 0 && (
                <p className="mt-2 text-sm text-red-400">
                  Check-out date must be after check-in date
                </p>
              )}
            </div>

            <div className="relative">
              <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="number"
                min="1"
                max="20"
                step="1"
                value={formData.numberOfGuests}
                onChange={(e) => {
                  const value = parseInt(e.target.value) || 1;
                  const clampedValue = Math.max(1, Math.min(20, value));
                  setFormData({ ...formData, numberOfGuests: clampedValue });
                }}
                placeholder="Number of guests"
                className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                required
              />
            </div>
          </div>

          {/* ID Proof Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound className="w-5 h-5 text-emerald-400" />
              <label className="text-sm font-semibold text-slate-300">ID Proof</label>
            </div>
            
            <Select
              value={formData.idProofType}
              onChange={(value) => {
                setFormData({ 
                  ...formData, 
                  idProofType: value as any,
                  idProofNumber: '', // Reset ID number when type changes
                });
              }}
              options={[
                { value: 'adhaar', label: 'Aadhaar', icon: <CreditCard className="w-4 h-4" /> },
                { value: 'voter', label: 'Voter ID', icon: <CreditCard className="w-4 h-4" /> },
                { value: 'license', label: 'Driving License', icon: <CreditCard className="w-4 h-4" /> },
              ]}
              placeholder="Select ID proof type"
              icon={<CreditCard className="w-5 h-5 text-slate-400" />}
              required
            />
            
            <div className="relative">
              <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={formData.idProofNumber}
                onChange={(e) => {
                  let value = e.target.value;
                  if (formData.idProofType === 'adhaar') {
                    // Only digits, max 12 for Aadhaar
                    value = value.replace(/\D/g, '').slice(0, 12);
                  } else if (formData.idProofType === 'voter' || formData.idProofType === 'license') {
                    // Allow alphanumeric for voter ID and license, max 50 characters
                    value = value.slice(0, 50);
                  }
                  setFormData({ ...formData, idProofNumber: value });
                }}
                placeholder={
                  formData.idProofType === 'adhaar' 
                    ? 'Aadhaar Number (12 digits)' 
                    : formData.idProofType === 'voter'
                    ? 'Voter ID Number (min 5 characters)'
                    : 'Driving License Number (min 5 characters)'
                }
                maxLength={formData.idProofType === 'adhaar' ? 12 : 50}
                className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Reason for Visit</label>
              <textarea
                value={formData.reasonForVisit}
                onChange={(e) => setFormData({ ...formData, reasonForVisit: e.target.value })}
                placeholder="Optional"
                rows={3}
                maxLength={500}
                className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none hover:border-slate-600"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex flex-col sm:flex-row gap-3 pt-6 mt-6 border-t border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/admin/hotel/bookings')}
            className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-all min-h-[48px] hover:scale-[1.02] active:scale-[0.98]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-xl transition-all disabled:opacity-50 min-h-[48px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98]"
          >
            <LogIn className="w-5 h-5" />
            {loading ? 'Processing...' : 'Confirm Check-In'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CheckInPage;

