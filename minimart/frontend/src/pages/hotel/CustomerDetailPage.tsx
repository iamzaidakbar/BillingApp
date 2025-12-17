import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Star, Calendar, Phone, Mail, MapPin, Hash } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Customer, Booking } from '../../types/hotel';
import showToast from '../../lib/toast';
import { Loader } from '../../components/ui/Loader';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchCustomerData();
    }
  }, [id]);

  const fetchCustomerData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [customerData, allBookings] = await Promise.all([
        hotel.customers.getById(id),
        hotel.bookings.getHistory(),
      ]);
      setCustomer(customerData);
      // Filter bookings for this customer
      const customerBookings = allBookings.filter(
        (booking) =>
          (typeof booking.customerId === 'object' ? booking.customerId._id : booking.customerId) === id
      );
      setBookings(customerBookings);
    } catch (error) {
      console.error('Failed to fetch customer data:', error);
      showToast.error('Failed to load customer data');
      navigate('/admin/hotel/customers');
    } finally {
      setLoading(false);
    }
  };

  const calculateAverageRating = (): number | null => {
    if (!customer?.customerData?.ratings || customer.customerData.ratings.length === 0) {
      return null;
    }
    const sum = customer.customerData.ratings.reduce((acc, rating) => acc + rating.stars, 0);
    return sum / customer.customerData.ratings.length;
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-5 h-5 ${
              star <= Math.round(rating)
                ? 'fill-yellow-400 text-yellow-400'
                : 'fill-slate-600 text-slate-600'
            }`}
          />
        ))}
        <span className="ml-2 text-sm text-slate-400">({rating.toFixed(1)})</span>
      </div>
    );
  };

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
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const maskAadhaar = (aadhaar: string): string => {
    if (aadhaar.length < 8) return aadhaar;
    return `${aadhaar.slice(0, 4)} **** ${aadhaar.slice(-4)}`;
  };

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return <Loader text="Loading customer data..." fullScreen />;
  }

  if (!customer) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-slate-400 mb-4">Customer not found</p>
          <button
            onClick={() => navigate('/admin/hotel/customers')}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg"
          >
            Back to Customers
          </button>
        </div>
      </div>
    );
  }

  const avgRating = calculateAverageRating();
  const totalStays = customer.customerData?.stays || bookings.length;
  const totalSpent = customer.customerData?.totalSpent || bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/admin/hotel/customers')}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Customer Details</h1>
          <p className="text-sm text-slate-400 mt-1">View customer information and history</p>
        </div>
      </div>

      {/* Customer Header Card */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-2xl bg-emerald-500/20 flex items-center justify-center border-2 border-emerald-500/30">
              <span className="text-2xl font-bold text-emerald-400">{getInitials(customer.fullName)}</span>
            </div>
          </div>

          {/* Personal Info */}
          <div className="flex-1 space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">{customer.fullName}</h2>
              {avgRating !== null && (
                <div className="mt-2">{renderStars(avgRating)}</div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-slate-400" />
                <span className="text-slate-300">{customer.phone}</span>
              </div>
              {customer.email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-slate-400" />
                  <span className="text-slate-300">{customer.email}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Hash className="w-5 h-5 text-slate-400" />
                <span className="text-slate-300 font-mono">{maskAadhaar(customer.adhaarNumber)}</span>
              </div>
              {customer.address && (
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-slate-400" />
                  <span className="text-slate-300">{customer.address}</span>
                </div>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-col gap-4">
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <p className="text-sm text-slate-400 mb-1">Total Stays</p>
              <p className="text-2xl font-bold text-white">{totalStays}</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <p className="text-sm text-slate-400 mb-1">Total Spent</p>
              <p className="text-2xl font-bold text-emerald-400">{formatPrice(totalSpent)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Ratings Section */}
      {customer.customerData?.ratings && customer.customerData.ratings.length > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Star className="w-5 h-5 text-yellow-400" />
            <h3 className="text-lg font-semibold text-white">Stay Ratings</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Booking ID</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Room</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Rating</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Notes</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customer.customerData.ratings.map((rating, index) => (
                  <tr key={index} className="border-b border-slate-800">
                    <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                      {rating.bookingId.slice(-8)}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{rating.roomNumber || 'N/A'}</td>
                    <td className="px-4 py-3 text-slate-300">{formatDate(rating.ratedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= rating.stars
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'fill-slate-600 text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{rating.notes || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/hotel/bookings?bookingId=${rating.bookingId}`}
                        className="text-emerald-400 hover:text-emerald-300 text-sm"
                      >
                        View Booking
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stay History */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">Stay History</h3>
          </div>
          {bookings.length > 0 && (
            <Link
              to={`/admin/hotel/bookings?customerId=${id}`}
              className="px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 hover:text-emerald-300 rounded-lg text-sm font-medium transition-colors border border-emerald-500/30"
            >
              View All Bookings
            </Link>
          )}
        </div>
        {bookings.length === 0 ? (
          <p className="text-slate-400 text-center py-8">No bookings found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Check-In</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Check-Out</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Room</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Nights</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium">Amount</th>
                  <th className="text-left px-4 py-3 text-slate-400 font-medium">Status</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => {
                  const room = typeof booking.roomId === 'object' ? booking.roomId : null;
                  const checkIn = new Date(booking.checkInDate);
                  const checkOut = booking.checkOutDate ? new Date(booking.checkOutDate) : null;
                  const nights = checkOut
                    ? Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24))
                    : Math.ceil((Date.now() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
                  const status = booking.checkOutDate ? 'completed' : 'active';

                  return (
                    <tr key={booking._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3 text-slate-300">{formatDate(booking.checkInDate)}</td>
                      <td className="px-4 py-3 text-slate-300">
                        {checkOut ? formatDate(booking.checkOutDate!) : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{room?.roomNumber || 'N/A'}</td>
                      <td className="px-4 py-3 text-slate-300">{nights}</td>
                      <td className="px-4 py-3 text-right text-white font-medium">
                        {formatPrice(booking.totalAmount || 0)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            status === 'active'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-slate-500/20 text-slate-400'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/admin/hotel/bookings?bookingId=${booking._id}`}
                          className="text-emerald-400 hover:text-emerald-300 text-sm"
                        >
                          View Booking
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default CustomerDetailPage;

