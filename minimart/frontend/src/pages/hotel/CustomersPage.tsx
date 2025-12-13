import { useState, useEffect } from 'react';
import { Plus, RefreshCw, Search, Edit2, Trash2, Users, Star, Eye } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Customer, CreateCustomerDTO, Booking } from '../../types/hotel';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';

export function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'hotel' | 'minimart' | 'both'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [customerBookings, setCustomerBookings] = useState<Map<string, Booking[]>>(new Map());
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [showAddRating, setShowAddRating] = useState(false);
  const [ratingModalBookings, setRatingModalBookings] = useState<Booking[]>([]);
  const [newRating, setNewRating] = useState({
    bookingId: '',
    stars: 5,
    notes: '',
    roomNumber: '',
    stayDuration: 1,
  });
  const [hoveredRating, setHoveredRating] = useState(0);
  const [addingRating, setAddingRating] = useState(false);
  const [formData, setFormData] = useState<CreateCustomerDTO>({
    fullName: '',
    phone: '',
    email: '',
    adhaarNumber: '',
    address: '',
  });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const data = await hotel.customers.list();
      setCustomers(data);
      
      // Fetch bookings for invoice status
      try {
        const allBookings = await hotel.bookings.getAll();
        const bookingsMap = new Map<string, Booking[]>();
        allBookings.forEach((booking) => {
          const customerId = typeof booking.customerId === 'object' ? booking.customerId._id : booking.customerId;
          if (!bookingsMap.has(customerId)) {
            bookingsMap.set(customerId, []);
          }
          bookingsMap.get(customerId)!.push(booking);
        });
        setCustomerBookings(bookingsMap);
      } catch (error) {
        console.error('Failed to fetch bookings for invoice status:', error);
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error);
      showToast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleOpenCreate = () => {
    setEditingCustomer(null);
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      adhaarNumber: '',
      address: '',
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = async (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email || '',
      adhaarNumber: customer.adhaarNumber,
      address: customer.address || '',
    });
    setIsFormOpen(true);
    setShowAddRating(false);
    
    // Fetch customer's bookings for rating
    try {
      const allBookings = await hotel.bookings.getHistory();
      const customerBookingsList = allBookings.filter(
        (booking) =>
          (typeof booking.customerId === 'object' ? booking.customerId._id : booking.customerId) === customer._id
      );
      setRatingModalBookings(customerBookingsList);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingCustomer(null);
    setShowAddRating(false);
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      adhaarNumber: '',
      address: '',
    });
    setNewRating({
      bookingId: '',
      stars: 5,
      notes: '',
      roomNumber: '',
      stayDuration: 1,
    });
  };

  const handleAddRating = async () => {
    if (!editingCustomer) return;

    if (!newRating.bookingId) {
      showToast.error('Please select a booking');
      return;
    }

    if (newRating.stars < 1 || newRating.stars > 5) {
      showToast.error('Please select a rating between 1 and 5 stars');
      return;
    }

    try {
      setAddingRating(true);
      
      // Add rating via the booking endpoint
      await hotel.bookings.addStayRating(newRating.bookingId, {
        stars: newRating.stars,
        notes: newRating.notes || undefined,
      });

      showToast.success('Rating added successfully');
      
      // Reset form
      setNewRating({
        bookingId: '',
        stars: 5,
        notes: '',
        roomNumber: '',
        stayDuration: 1,
      });
      setShowAddRating(false);
      
      // Refresh customer data
      const updatedCustomer = await hotel.customers.getById(editingCustomer._id);
      setEditingCustomer(updatedCustomer);
      
      // Refresh customers list
      await fetchCustomers();
    } catch (error: any) {
      showToast.error(error?.response?.data?.message || 'Failed to add rating');
      console.error('Error adding rating:', error);
    } finally {
      setAddingRating(false);
    }
  };

  const validateAadhaar = (aadhaar: string): boolean => {
    const cleaned = aadhaar.replace(/[\s-]/g, '');
    return /^\d{12}$/.test(cleaned);
  };

  const validatePhone = (phone: string): boolean => {
    const cleaned = phone.replace(/[\s+-]/g, '');
    return /^\d{10,13}$/.test(cleaned);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fullName.trim()) {
      showToast.error('Full name is required');
      return;
    }

    if (!formData.phone.trim()) {
      showToast.error('Phone number is required');
      return;
    }

    if (!validatePhone(formData.phone)) {
      showToast.error('Phone number must be 10-13 digits');
      return;
    }

    if (!formData.adhaarNumber.trim()) {
      showToast.error('Aadhaar number is required');
      return;
    }

    if (!validateAadhaar(formData.adhaarNumber)) {
      showToast.error('Aadhaar number must be exactly 12 digits');
      return;
    }

    try {
      if (editingCustomer) {
        await hotel.customers.update(editingCustomer._id, formData);
        showToast.success('Customer updated successfully');
      } else {
        await hotel.customers.create(formData);
        showToast.success('Customer created successfully');
      }
      handleCloseForm();
      fetchCustomers();
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to save customer';
      showToast.error(message);
    }
  };

  const handleDelete = async (customer: Customer) => {
    if (!window.confirm(`Are you sure you want to delete ${customer.fullName}?`)) {
      return;
    }

    try {
      await hotel.customers.delete(customer._id);
      showToast.success('Customer deleted successfully');
      fetchCustomers();
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to delete customer';
      showToast.error(message);
    }
  };

  const calculateAverageRating = (customer: Customer): number | null => {
    if (!customer.customerData?.ratings || customer.customerData.ratings.length === 0) {
      return null;
    }
    const sum = customer.customerData.ratings.reduce((acc, rating) => acc + rating.stars, 0);
    return sum / customer.customerData.ratings.length;
  };

  const renderStars = (rating: number | null) => {
    if (rating === null) return <span className="text-slate-500">—</span>;
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= Math.round(rating)
                ? 'fill-yellow-400 text-yellow-400'
                : 'fill-slate-600 text-slate-600'
            }`}
          />
        ))}
        <span className="ml-1 text-xs text-slate-400">({rating.toFixed(1)})</span>
      </div>
    );
  };

  const getInvoiceStatus = (customer: Customer): { status: 'pending' | 'sent' | 'failed' | 'resent' | null; sentVia: 'whatsapp' | 'email' | null; sentAt: string | null } => {
    const bookings = customerBookings.get(customer._id) || [];
    // Get the most recent booking with invoice communication
    const bookingWithInvoice = bookings
      .filter((b) => b.invoiceCommunication)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    
    if (bookingWithInvoice?.invoiceCommunication) {
      return {
        status: bookingWithInvoice.invoiceCommunication.status,
        sentVia: bookingWithInvoice.invoiceCommunication.sentVia,
        sentAt: bookingWithInvoice.invoiceCommunication.sentAt,
      };
    }
    return { status: null, sentVia: null, sentAt: null };
  };

  const filteredCustomers = customers.filter((customer) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      customer.fullName.toLowerCase().includes(query) ||
      customer.phone.includes(query) ||
      customer.adhaarNumber.includes(query) ||
      (customer.email && customer.email.toLowerCase().includes(query));
    
    if (!matchesSearch) return false;
    
    // Filter by source
    if (sourceFilter === 'all') return true;
    const source = customer.source || 'hotel';
    if (sourceFilter === 'both') return source === 'both';
    return source === sourceFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Customers</h1>
          <p className="text-sm text-slate-400 mt-1">Manage hotel customers</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={fetchCustomers}
            disabled={loading}
            className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
          >
            <Plus className="w-5 h-5" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, Aadhaar, or email..."
            className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
          />
        </div>
        <div className="sm:w-48">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | 'hotel' | 'minimart' | 'both')}
            className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
          >
            <option value="all">All Sources</option>
            <option value="hotel">Hotel Only</option>
            <option value="minimart">MiniMart Only</option>
            <option value="both">Both</option>
          </select>
        </div>
      </div>

      {/* Customers List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400">Loading customers...</p>
          </div>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <Users className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No customers found</p>
            <p className="text-sm">Create your first customer to get started</p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Name</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Phone</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden md:table-cell">Email</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden lg:table-cell">Aadhaar</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Source</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Invoice Status</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Rating</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 flex items-center justify-center flex-shrink-0">
                          <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                        </div>
                        <div>
                          <button
                            onClick={() => navigate(`/admin/hotel/customers/${customer._id}`)}
                            className="font-medium text-white text-sm hover:text-emerald-400 transition-colors text-left"
                          >
                            {customer.fullName}
                          </button>
                          {customer.address && (
                            <p className="text-xs text-slate-500 hidden sm:block">{customer.address}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <span className="text-slate-300 text-sm">{customer.phone}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden md:table-cell">
                      <span className="text-slate-300 text-sm">{customer.email || '—'}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden lg:table-cell">
                      <span className="text-slate-300 text-sm font-mono">{customer.adhaarNumber}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        customer.source === 'hotel' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                        customer.source === 'minimart' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
                        'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {customer.source === 'hotel' ? 'Hotel' : customer.source === 'minimart' ? 'MiniMart' : 'Both'}
                      </span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      {(() => {
                        const invoiceStatus = getInvoiceStatus(customer);
                        if (!invoiceStatus.status) {
                          return <span className="text-slate-500 text-xs">—</span>;
                        }
                        const statusColors = {
                          pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
                          sent: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
                          resent: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
                          failed: 'bg-red-500/20 text-red-400 border-red-500/30',
                        };
                        const statusLabels = {
                          pending: '🟡 Invoice Pending',
                          sent: invoiceStatus.sentVia === 'whatsapp' ? '🟢 Sent (WhatsApp)' : '🟢 Sent (Email)',
                          resent: '🔵 Resent',
                          failed: '🔴 Failed',
                        };
                        const tooltip = invoiceStatus.sentAt
                          ? `Sent via ${invoiceStatus.sentVia === 'whatsapp' ? 'WhatsApp' : 'Email'} on ${new Date(invoiceStatus.sentAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                          : '';
                        return (
                          <div className="group relative">
                            <span className={`inline-block px-2 py-1 rounded text-xs font-medium border cursor-help ${statusColors[invoiceStatus.status]}`}>
                              {statusLabels[invoiceStatus.status]}
                            </span>
                            {tooltip && (
                              <div className="absolute left-0 bottom-full mb-2 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10 border border-slate-700">
                                {tooltip}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      {renderStars(calculateAverageRating(customer))}
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <div className="flex items-center justify-end gap-1 sm:gap-2">
                        <button
                          onClick={() => navigate(`/admin/hotel/customers/${customer._id}`)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-blue-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(customer)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(customer)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 mt-0">
          <div className="bg-slate-900 rounded-2xl w-full max-w-md sm:max-w-lg border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white">
                {editingCustomer ? 'Edit Customer' : 'Add Customer'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Full Name *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Phone *</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Enter phone number (10-13 digits)"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Enter email (optional)"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Aadhaar Number *</label>
                <input
                  type="text"
                  value={formData.adhaarNumber}
                  onChange={(e) => setFormData({ ...formData, adhaarNumber: e.target.value })}
                  placeholder="Enter 12-digit Aadhaar number"
                  maxLength={12}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Enter address (optional)"
                  rows={3}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none"
                />
              </div>

              {/* Rating Information (shown only when editing) */}
              {editingCustomer && (
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-yellow-400" />
                      <label className="block text-sm font-medium text-slate-300">Rating Information</label>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddRating(!showAddRating)}
                      className="px-3 py-1.5 text-xs bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 rounded-lg transition-colors"
                    >
                      {showAddRating ? 'Cancel' : '+ Add Rating'}
                    </button>
                  </div>

                  {/* Add Rating Form */}
                  {showAddRating && (
                    <div className="mb-4 p-3 bg-slate-900/50 rounded-lg border border-slate-600 space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Select Booking *</label>
                        <select
                          value={newRating.bookingId}
                          onChange={(e) => {
                            const booking = ratingModalBookings.find((b) => b._id === e.target.value);
                            const room = booking && typeof booking.roomId === 'object' ? booking.roomId : null;
                            const checkIn = booking ? new Date(booking.checkInDate) : null;
                            const checkOut = booking?.checkOutDate ? new Date(booking.checkOutDate) : new Date();
                            const duration = checkIn ? Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)) : 1;
                            
                            setNewRating({
                              ...newRating,
                              bookingId: e.target.value,
                              roomNumber: room?.roomNumber || '',
                              stayDuration: duration,
                            });
                          }}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          required
                        >
                          <option value="">Select a booking...</option>
                          {ratingModalBookings.map((booking) => {
                            const room = typeof booking.roomId === 'object' ? booking.roomId : null;
                            const checkIn = new Date(booking.checkInDate).toLocaleDateString('en-IN');
                            const checkOut = booking.checkOutDate 
                              ? new Date(booking.checkOutDate).toLocaleDateString('en-IN')
                              : 'Active';
                            return (
                              <option key={booking._id} value={booking._id}>
                                {room?.roomNumber || 'N/A'} - {checkIn} to {checkOut}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Rating *</label>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setNewRating({ ...newRating, stars: star })}
                              onMouseEnter={() => setHoveredRating(star)}
                              onMouseLeave={() => setHoveredRating(0)}
                              className="focus:outline-none transition-transform hover:scale-110"
                            >
                              <Star
                                className={`w-6 h-6 ${
                                  star <= (hoveredRating || newRating.stars)
                                    ? 'fill-yellow-400 text-yellow-400'
                                    : 'fill-slate-600 text-slate-600'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="ml-2 text-xs text-slate-400">
                            {newRating.stars} {newRating.stars === 1 ? 'star' : 'stars'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Notes (Optional)</label>
                        <textarea
                          value={newRating.notes}
                          onChange={(e) => setNewRating({ ...newRating, notes: e.target.value })}
                          placeholder="Add notes about the stay..."
                          rows={2}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleAddRating}
                        disabled={addingRating || !newRating.bookingId}
                        className="w-full px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {addingRating ? 'Adding...' : 'Add Rating'}
                      </button>
                    </div>
                  )}

                  {/* Rating Summary */}
                  {editingCustomer.customerData?.ratings && editingCustomer.customerData.ratings.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-400">Average Rating:</span>
                        <div className="flex items-center gap-1">
                          {renderStars(calculateAverageRating(editingCustomer))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-400">Total Stays:</span>
                        <span className="text-sm text-white font-medium">
                          {editingCustomer.customerData.stays || editingCustomer.customerData.ratings.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-400">Total Spent:</span>
                        <span className="text-sm text-white font-medium">
                          ₹{editingCustomer.customerData.totalSpent?.toLocaleString('en-IN') || '0'}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-700">
                        <p className="text-xs text-slate-500 mb-2">Recent Ratings:</p>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {editingCustomer.customerData.ratings.slice(-3).reverse().map((rating, index) => (
                            <div key={index} className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3 h-3 ${
                                      star <= rating.stars
                                        ? 'fill-yellow-400 text-yellow-400'
                                        : 'fill-slate-600 text-slate-600'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-slate-400">
                                {new Date(rating.ratedAt).toLocaleDateString('en-IN', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 text-center py-2">No ratings yet. Add one above.</p>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="flex-1 px-4 py-2.5 sm:py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 sm:py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
                >
                  {editingCustomer ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomersPage;

