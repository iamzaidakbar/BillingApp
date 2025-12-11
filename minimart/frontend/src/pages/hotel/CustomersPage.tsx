import { useState, useEffect } from 'react';
import { Plus, RefreshCw, Search, Edit2, Trash2, Users } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Customer, CreateCustomerDTO, UpdateCustomerDTO } from '../../types/hotel';
import showToast from '../../lib/toast';

export function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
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

  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email || '',
      adhaarNumber: customer.adhaarNumber,
      address: customer.address || '',
    });
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingCustomer(null);
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      adhaarNumber: '',
      address: '',
    });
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

  const filteredCustomers = customers.filter((customer) => {
    const query = searchQuery.toLowerCase();
    return (
      customer.fullName.toLowerCase().includes(query) ||
      customer.phone.includes(query) ||
      customer.adhaarNumber.includes(query) ||
      (customer.email && customer.email.toLowerCase().includes(query))
    );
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

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name, phone, Aadhaar, or email..."
          className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
        />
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
                          <p className="font-medium text-white text-sm">{customer.fullName}</p>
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
                      <div className="flex items-center justify-end gap-1 sm:gap-2">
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
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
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

