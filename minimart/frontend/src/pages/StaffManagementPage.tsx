import { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, Search, Edit2, Trash2, Users, Eye, X, User, UserPlus, Shield } from 'lucide-react';
import { staff, Staff, CreateStaffData, UpdateStaffData } from '../lib/api';
import showToast from '../lib/toast';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Loader } from '../components/ui/Loader';

export function StaffManagementPage() {
  const [staffMembers, setStaffMembers] = useState<Staff[]>([]);
  const [filteredStaff, setFilteredStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [viewingStaff, setViewingStaff] = useState<Staff | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<Staff | null>(null);
  const [formData, setFormData] = useState<CreateStaffData>({
    username: '',
    password: '',
    confirmPassword: '',
    nickname: '',
    email: '',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      const data = await staff.getAll();
      setStaffMembers(data);
      setFilteredStaff(data);
    } catch (error: any) {
      console.error('Failed to fetch staff:', error);
      showToast.error(error?.response?.data?.message || 'Failed to load staff members');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  // Filter staff based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredStaff(staffMembers);
      return;
    }

    const query = searchQuery.toLowerCase().trim();
    const filtered = staffMembers.filter((s) => {
      return (
        s.username.toLowerCase().includes(query) ||
        s.nickname?.toLowerCase().includes(query) ||
        s.email?.toLowerCase().includes(query) ||
        s.phone?.toLowerCase().includes(query)
      );
    });
    setFilteredStaff(filtered);
  }, [searchQuery, staffMembers]);

  const handleOpenCreate = () => {
    setEditingStaff(null);
    setFormData({
      username: '',
      password: '',
      confirmPassword: '',
      nickname: '',
      email: '',
      phone: '',
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = async (staffMember: Staff) => {
    try {
      // Fetch full staff details
      const fullStaff = await staff.getById(staffMember._id);
      setEditingStaff(fullStaff);
      setFormData({
        username: fullStaff.username,
        password: '',
        confirmPassword: '',
        nickname: fullStaff.nickname || '',
        email: fullStaff.email || '',
        phone: fullStaff.phone || '',
      });
      setIsFormOpen(true);
    } catch (error: any) {
      showToast.error(error?.response?.data?.message || 'Failed to load staff details');
    }
  };

  const handleOpenView = async (staffMember: Staff) => {
    try {
      // Fetch full staff details
      const fullStaff = await staff.getById(staffMember._id);
      setViewingStaff(fullStaff);
      setIsViewOpen(true);
    } catch (error: any) {
      showToast.error(error?.response?.data?.message || 'Failed to load staff details');
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingStaff(null);
    setFormData({
      username: '',
      password: '',
      confirmPassword: '',
      nickname: '',
      email: '',
      phone: '',
    });
  };

  const validateEmail = (email: string): boolean => {
    if (!email.trim()) return true; // Optional field
    return /^\S+@\S+\.\S+$/.test(email);
  };

  const validatePhone = (phone: string): boolean => {
    if (!phone.trim()) return true; // Optional field
    const cleaned = phone.replace(/[\s+-]/g, '');
    return /^\d{10,13}$/.test(cleaned);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.username.trim()) {
      showToast.error('Username is required');
      return;
    }

    if (formData.username.trim().length < 3) {
      showToast.error('Username must be at least 3 characters');
      return;
    }

    if (!editingStaff) {
      // Creating new staff - password required
      if (!formData.password) {
        showToast.error('Password is required');
        return;
      }

      if (formData.password.length < 6) {
        showToast.error('Password must be at least 6 characters');
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        showToast.error('Passwords do not match');
        return;
      }
    } else {
      // Editing - password optional, but if provided, must match confirm
      if (formData.password || formData.confirmPassword) {
        if (formData.password !== formData.confirmPassword) {
          showToast.error('Passwords do not match');
          return;
        }
        if (formData.password && formData.password.length < 6) {
          showToast.error('Password must be at least 6 characters');
          return;
        }
      }
    }

    if (formData.email && !validateEmail(formData.email)) {
      showToast.error('Please provide a valid email address');
      return;
    }

    if (formData.phone && !validatePhone(formData.phone)) {
      showToast.error('Phone number must be 10-13 digits');
      return;
    }

    try {
      setSubmitting(true);
      if (editingStaff) {
        const updateData: UpdateStaffData = {
          nickname: formData.nickname || undefined,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
        };
        await staff.update(editingStaff._id, updateData);
        showToast.success('Staff member updated successfully');
      } else {
        const createData: CreateStaffData = {
          username: formData.username.trim(),
          password: formData.password,
          nickname: formData.nickname || undefined,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
        };
        await staff.create(createData);
        showToast.success('Staff member created successfully');
      }
      handleCloseForm();
      await fetchStaff();
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to save staff member';
      showToast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (staffMember: Staff) => {
    setStaffToDelete(staffMember);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!staffToDelete) return;

    try {
      await staff.delete(staffToDelete._id);
      showToast.success('Staff member deleted successfully');
      setShowDeleteConfirm(false);
      setStaffToDelete(null);
      await fetchStaff();
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to delete staff member';
      showToast.error(message);
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading && staffMembers.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader text="Loading staff members..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Staff Management</h1>
          <p className="text-slate-400 mt-1">Manage staff members and their access</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchStaff}
            disabled={loading}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Staff
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search by username, name, email, or phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
        />
      </div>

      {/* Staff Table */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
        {filteredStaff.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">No staff members found</p>
            {searchQuery && (
              <p className="text-slate-500 mt-2">Try adjusting your search query</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50 border-b border-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Username</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Phone</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Created</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Status</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {filteredStaff.map((staffMember) => (
                  <tr
                    key={staffMember._id}
                    className="hover:bg-slate-700/30 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-blue-400" />
                        <span className="text-white font-medium">{staffMember.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {staffMember.nickname || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {staffMember.email || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {staffMember.phone || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-sm">
                      {formatDate(staffMember.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          staffMember.isActive
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}
                      >
                        {staffMember.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenView(staffMember)}
                          className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(staffMember)}
                          className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-blue-300 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(staffMember)}
                          disabled={!staffMember.isActive}
                          className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
        )}
      </div>

      {/* Create/Edit Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
          <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                  {editingStaff ? (
                    <Edit2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <UserPlus className="w-5 h-5 text-emerald-400" />
                  )}
                </div>
                <h2 className="text-xl font-semibold text-white">
                  {editingStaff ? 'Edit Staff Member' : 'Create Staff Member'}
                </h2>
              </div>
              <button
                onClick={handleCloseForm}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username */}
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-slate-300 mb-2">
                  Username <span className="text-red-400">*</span>
                </label>
                <input
                  id="username"
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  disabled={!!editingStaff}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Enter username"
                  required
                />
              </div>

              {/* Password */}
              {!editingStaff && (
                <>
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
                      Password <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
                      placeholder="Enter password"
                      required
                    />
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-300 mb-2">
                      Confirm Password <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
                      placeholder="Confirm password"
                      required
                    />
                  </div>
                </>
              )}

              {/* Nickname */}
              <div>
                <label htmlFor="nickname" className="block text-sm font-medium text-slate-300 mb-2">
                  Nickname
                </label>
                <input
                  id="nickname"
                  type="text"
                  value={formData.nickname}
                  onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
                  placeholder="Enter nickname"
                />
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
                  placeholder="Enter email"
                />
              </div>

              {/* Phone */}
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-slate-300 mb-2">
                  Phone
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
                  placeholder="Enter phone number"
                />
              </div>

              {/* Form Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Saving...' : editingStaff ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {isViewOpen && viewingStaff && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
          <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-blue-400" />
                </div>
                <h2 className="text-xl font-semibold text-white">Staff Details</h2>
              </div>
              <button
                onClick={() => {
                  setIsViewOpen(false);
                  setViewingStaff(null);
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Basic Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Username</label>
                    <p className="text-white font-medium">{viewingStaff.username}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Nickname</label>
                    <p className="text-white">{viewingStaff.nickname || '-'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Email</label>
                    <p className="text-white">{viewingStaff.email || '-'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Phone</label>
                    <p className="text-white">{viewingStaff.phone || '-'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Status</label>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        viewingStaff.isActive
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {viewingStaff.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Creation Info */}
              {viewingStaff.createdBy && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Creation Information</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Created By</label>
                      <p className="text-white">
                        {typeof viewingStaff.createdBy === 'object'
                          ? viewingStaff.createdBy.username
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Created At</label>
                      <p className="text-white">{formatDate(viewingStaff.createdAt)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Deletion Info */}
              {viewingStaff.deletedAt && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Deletion Information</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Deleted By</label>
                      <p className="text-white">
                        {viewingStaff.deletedBy && typeof viewingStaff.deletedBy === 'object'
                          ? viewingStaff.deletedBy.username
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-1">Deleted At</label>
                      <p className="text-white">{formatDate(viewingStaff.deletedAt)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-700">
                <button
                  onClick={() => {
                    setIsViewOpen(false);
                    handleOpenEdit(viewingStaff);
                  }}
                  className="flex-1 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Staff
                </button>
                <button
                  onClick={() => {
                    setIsViewOpen(false);
                  }}
                  className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Staff Member"
        message={staffToDelete ? `Are you sure you want to delete ${staffToDelete.username}? This will soft delete the staff member and they will no longer be able to login.` : ''}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setStaffToDelete(null);
        }}
        variant="danger"
        confirmText="Delete"
        cancelText="Cancel"
      />
    </div>
  );
}

export default StaffManagementPage;
