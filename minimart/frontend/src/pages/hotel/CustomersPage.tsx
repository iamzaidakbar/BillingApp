import { useState, useEffect } from 'react';
import { Plus, RefreshCw, Search, Edit2, Trash2, Users, Star, Eye, MessageCircle } from 'lucide-react';
import { hotel, minimart } from '../../lib/api';
import { Customer, CreateCustomerDTO, Booking } from '../../types/hotel';
import { MiniMartCustomer, CreateMiniMartCustomerDTO } from '../../types/minimart';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Loader } from '../../components/ui/Loader';
import { useRole } from '../../hooks/useRole';

type TabType = 'hotel' | 'minimart';

export function CustomersPage() {
  const { isAdmin } = useRole();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('hotel');
  const [hotelCustomers, setHotelCustomers] = useState<Customer[]>([]);
  const [minimartCustomers, setMinimartCustomers] = useState<MiniMartCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | MiniMartCustomer | null>(null);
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | MiniMartCustomer | null>(null);
  const [formData, setFormData] = useState<CreateCustomerDTO | CreateMiniMartCustomerDTO>({
    fullName: '',
    phone: '',
    email: '',
    adhaarNumber: '',
    address: '',
  });
  
  // Pagination state - separate for each tab
  const [hotelPagination, setHotelPagination] = useState({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [minimartPagination, setMinimartPagination] = useState({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });

  const fetchHotelCustomers = async () => {
    try {
      const result = await hotel.customers.listPaginated({
        search: searchQuery.trim() || undefined,
        page: hotelPagination.page,
        limit: hotelPagination.limit,
      });
      setHotelCustomers(result.data);
      setHotelPagination((prev) => ({
        ...prev,
        totalCount: result.totalCount,
        totalPages: result.totalPages,
      }));
    } catch (error) {
      console.error('Failed to fetch hotel customers:', error);
      showToast.error('Failed to load hotel customers');
    }
  };

  const fetchMiniMartCustomers = async () => {
    try {
      const result = await minimart.customers.listPaginated({
        search: searchQuery.trim() || undefined,
        page: minimartPagination.page,
        limit: minimartPagination.limit,
      });
      setMinimartCustomers(result.data);
      setMinimartPagination((prev) => ({
        ...prev,
        totalCount: result.totalCount,
        totalPages: result.totalPages,
      }));
    } catch (error) {
      console.error('Failed to fetch MiniMart customers:', error);
      showToast.error('Failed to load MiniMart customers');
    }
  };

  const fetchCustomers = async () => {
    setLoading(true);
    await Promise.all([fetchHotelCustomers(), fetchMiniMartCustomers()]);
    setLoading(false);
  };

  useEffect(() => {
    fetchCustomers();
  }, [hotelPagination.page, hotelPagination.limit, minimartPagination.page, minimartPagination.limit, searchQuery]);

  // Reset to page 1 when search or tab changes
  useEffect(() => {
    setHotelPagination((prev) => ({ ...prev, page: 1 }));
    setMinimartPagination((prev) => ({ ...prev, page: 1 }));
  }, [searchQuery, activeTab]);

  const handleOpenCreate = () => {
    setEditingCustomer(null);
    if (activeTab === 'hotel') {
      setFormData({
        fullName: '',
        phone: '',
        email: '',
        adhaarNumber: '',
        address: '',
      });
    } else {
      setFormData({
        fullName: '',
        phone: '',
        email: '',
        address: '',
      });
    }
    setIsFormOpen(true);
  };

  const handleOpenEdit = async (customer: Customer | MiniMartCustomer) => {
    setEditingCustomer(customer);
    if (activeTab === 'hotel') {
      const hotelCustomer = customer as Customer;
      setFormData({
        fullName: hotelCustomer.fullName,
        phone: hotelCustomer.phone,
        email: hotelCustomer.email || '',
        adhaarNumber: hotelCustomer.adhaarNumber,
        address: hotelCustomer.address || '',
      });
      
      // Fetch customer's bookings for rating (only for hotel customers)
      try {
        const allBookings = await hotel.bookings.getAll();
        const customerIdStr = customer._id.toString();
        const customerBookingsList = allBookings.filter((booking) => {
          const bookingCustomerId = typeof booking.customerId === 'object' 
            ? booking.customerId._id?.toString() || booking.customerId._id
            : booking.customerId?.toString() || booking.customerId;
          return bookingCustomerId === customerIdStr || bookingCustomerId === customer._id;
        });
        setRatingModalBookings(customerBookingsList);
      } catch (error) {
        console.error('Failed to fetch bookings:', error);
        showToast.error('Failed to load bookings for rating');
      }
    } else {
      const minimartCustomer = customer as MiniMartCustomer;
      setFormData({
        fullName: minimartCustomer.fullName,
        phone: minimartCustomer.phone,
        email: minimartCustomer.email || '',
        address: minimartCustomer.address || '',
      });
    }
    setIsFormOpen(true);
    setShowAddRating(false);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingCustomer(null);
    setShowAddRating(false);
    if (activeTab === 'hotel') {
      setFormData({
        fullName: '',
        phone: '',
        email: '',
        adhaarNumber: '',
        address: '',
      });
    } else {
      setFormData({
        fullName: '',
        phone: '',
        email: '',
        address: '',
      });
    }
    setNewRating({
      bookingId: '',
      stars: 5,
      notes: '',
      roomNumber: '',
      stayDuration: 1,
    });
  };

  const handleAddRating = async () => {
    if (!editingCustomer || activeTab !== 'hotel') return;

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
      await hotel.bookings.addStayRating(newRating.bookingId, {
        stars: newRating.stars,
        notes: newRating.notes || undefined,
      });

      showToast.success('Rating added successfully');
      setNewRating({
        bookingId: '',
        stars: 5,
        notes: '',
        roomNumber: '',
        stayDuration: 1,
      });
      setShowAddRating(false);
      
      const updatedCustomer = await hotel.customers.getById(editingCustomer._id);
      setEditingCustomer(updatedCustomer);
      await fetchHotelCustomers();
    } catch (error: any) {
      showToast.error(error?.response?.data?.message || 'Failed to add rating');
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

    if (activeTab === 'hotel') {
      const hotelFormData = formData as CreateCustomerDTO;
      if (!hotelFormData.adhaarNumber || !hotelFormData.adhaarNumber.trim()) {
        showToast.error('Aadhaar number is required');
        return;
      }
      if (!validateAadhaar(hotelFormData.adhaarNumber)) {
        showToast.error('Aadhaar number must be exactly 12 digits');
        return;
      }

      try {
        if (editingCustomer) {
          await hotel.customers.update(editingCustomer._id, hotelFormData);
          showToast.success('Customer updated successfully');
        } else {
          await hotel.customers.create(hotelFormData);
          showToast.success('Customer created successfully');
        }
        handleCloseForm();
        await fetchHotelCustomers();
      } catch (error: any) {
        const message = error.response?.data?.message || error.message || 'Failed to save customer';
        showToast.error(message);
      }
    } else {
      const minimartFormData = formData as CreateMiniMartCustomerDTO;
      try {
        if (editingCustomer) {
          await minimart.customers.update(editingCustomer._id, minimartFormData);
          showToast.success('Customer updated successfully');
        } else {
          await minimart.customers.create(minimartFormData);
          showToast.success('Customer created successfully');
        }
        handleCloseForm();
        await fetchMiniMartCustomers();
      } catch (error: any) {
        const message = error.response?.data?.message || error.message || 'Failed to save customer';
        showToast.error(message);
      }
    }
  };

  const handleDeleteClick = (customer: Customer | MiniMartCustomer) => {
    setCustomerToDelete(customer);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!customerToDelete) return;

    try {
      if (activeTab === 'hotel') {
        await hotel.customers.delete(customerToDelete._id);
      } else {
        await minimart.customers.delete(customerToDelete._id);
      }
      showToast.success('Customer deleted successfully');
      await fetchCustomers();
      setShowDeleteConfirm(false);
      setCustomerToDelete(null);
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

  const handleOpenWhatsApp = (phone: string) => {
    if (!phone || phone.startsWith('TEMP-')) {
      showToast.error('Valid phone number required for WhatsApp');
      return;
    }
    const cleanedPhone = phone.replace(/[^0-9]/g, '');
    const countryCode = cleanedPhone.startsWith('91') ? '' : '91';
    const waLink = `https://wa.me/${countryCode}${cleanedPhone}`;
    window.open(waLink, '_blank');
  };

  const currentCustomers = activeTab === 'hotel' ? hotelCustomers : minimartCustomers;
  const currentPagination = activeTab === 'hotel' ? hotelPagination : minimartPagination;
  const setCurrentPagination = activeTab === 'hotel' 
    ? setHotelPagination 
    : setMinimartPagination;
  const isHotelTab = activeTab === 'hotel';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Customers</h1>
          <p className="text-sm text-slate-400 mt-1">Manage customers</p>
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
          {isAdmin && (
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
            >
              <Plus className="w-5 h-5" />
              Add Customer
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-800">
        <button
          onClick={() => setActiveTab('hotel')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'hotel'
              ? 'text-emerald-400 border-b-2 border-emerald-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Hotel Customers
        </button>
        <button
          onClick={() => setActiveTab('minimart')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'minimart'
              ? 'text-emerald-400 border-b-2 border-emerald-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          MiniMart Customers
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${isHotelTab ? 'hotel' : 'MiniMart'} customers...`}
          className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
        />
      </div>

      {/* Customers List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader text="Loading customers..." />
        </div>
      ) : currentCustomers.length === 0 ? (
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
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Name</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Phone</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden md:table-cell whitespace-nowrap">Email</th>
                  {isHotelTab && (
                    <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden lg:table-cell whitespace-nowrap">Aadhaar</th>
                  )}
                  {isHotelTab && (
                    <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Rating</th>
                  )}
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentCustomers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 flex items-center justify-center flex-shrink-0">
                          <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                        </div>
                        <div>
                          <button
                            onClick={() => {
                              if (isHotelTab) {
                                navigate(`/admin/hotel/customers/${customer._id}`);
                              }
                            }}
                            className={`font-medium text-white text-sm hover:text-emerald-400 transition-colors text-left ${
                              !isHotelTab ? 'cursor-default' : ''
                            }`}
                          >
                            {customer.fullName}
                          </button>
                          {customer.address && (
                            <p className="text-xs text-slate-500 hidden sm:block">{customer.address}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                      <span className="text-slate-300 text-sm">{customer.phone}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden md:table-cell whitespace-nowrap">
                      <span className="text-slate-300 text-sm">{customer.email || '—'}</span>
                    </td>
                    {isHotelTab && (
                      <td className="px-4 py-3 sm:px-6 sm:py-4 hidden lg:table-cell whitespace-nowrap">
                        <span className="text-slate-300 text-sm font-mono">{(customer as Customer).adhaarNumber}</span>
                      </td>
                    )}
                    {isHotelTab && (
                      <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                        {renderStars(calculateAverageRating(customer as Customer))}
                      </td>
                    )}
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        {customer.phone && !customer.phone.startsWith('TEMP-') && (
                          <button
                            onClick={() => handleOpenWhatsApp(customer.phone)}
                            className="p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 hover:text-emerald-300 transition-colors"
                            title="Open WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                        )}
                        {isHotelTab && (
                          <button
                            onClick={() => navigate(`/admin/hotel/customers/${customer._id}`)}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            onClick={() => handleOpenEdit(customer)}
                            className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-blue-300 transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            onClick={() => handleDeleteClick(customer)}
                            className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Footer */}
          {currentPagination.totalCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-slate-800 bg-slate-900/50">
              <div className="text-sm text-slate-400">
                Showing <span className="font-medium text-white">{(currentPagination.page - 1) * currentPagination.limit + 1}</span> to{' '}
                <span className="font-medium text-white">{Math.min(currentPagination.page * currentPagination.limit, currentPagination.totalCount)}</span> of{' '}
                <span className="font-medium text-white">{currentPagination.totalCount}</span> customers
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-400">Rows per page:</span>
                  <select
                    value={currentPagination.limit}
                    onChange={(e) => {
                      setCurrentPagination((prev) => ({
                        ...prev,
                        limit: Number(e.target.value),
                        page: 1,
                      }));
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
                    onClick={() => setCurrentPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                    disabled={currentPagination.page === 1}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-slate-400 min-w-[80px] text-center">
                    Page {currentPagination.page} of {currentPagination.totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPagination((prev) => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                    disabled={currentPagination.page === currentPagination.totalPages}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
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
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Enter email (optional)"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                />
              </div>
              {isHotelTab && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Aadhaar Number *</label>
                  <input
                    type="text"
                    value={(formData as CreateCustomerDTO).adhaarNumber || ''}
                    onChange={(e) => {
                      if (activeTab === 'hotel') {
                        setFormData({ ...formData, adhaarNumber: e.target.value } as CreateCustomerDTO);
                      }
                    }}
                    placeholder="Enter 12-digit Aadhaar number"
                    maxLength={12}
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Address</label>
                <textarea
                  value={formData.address || ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Enter address (optional)"
                  rows={3}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none"
                />
              </div>

              {/* Rating Information (shown only when editing hotel customer) */}
              {editingCustomer && isHotelTab && (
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
                  {(() => {
                    if (!editingCustomer || !isHotelTab) return null;
                    const hotelCustomer = editingCustomer as Customer;
                    const customerData = hotelCustomer.customerData;
                    const ratings = customerData?.ratings;
                    
                    if (!ratings || ratings.length === 0) {
                      return <p className="text-sm text-slate-500 text-center py-2">No ratings yet. Add one above.</p>;
                    }
                    
                    return (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-400">Average Rating:</span>
                          <div className="flex items-center gap-1">
                            {renderStars(calculateAverageRating(hotelCustomer))}
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-400">Total Stays:</span>
                          <span className="text-sm text-white font-medium">
                            {customerData?.stays || ratings.length || 0}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-400">Total Spent:</span>
                          <span className="text-sm text-white font-medium">
                            ₹{(customerData?.totalSpent?.toLocaleString('en-IN') || '0')}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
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

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Customer"
        message={customerToDelete ? `Are you sure you want to delete ${customerToDelete.fullName}? This action cannot be undone.` : ''}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setCustomerToDelete(null);
        }}
        variant="danger"
        confirmText="Delete"
        cancelText="Cancel"
      />
    </div>
  );
}

export default CustomersPage;
