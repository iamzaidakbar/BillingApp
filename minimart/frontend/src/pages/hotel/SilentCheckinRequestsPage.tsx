import { useState, useEffect } from 'react';
import { QrCode, CheckCircle, XCircle, Calendar, User, Phone, Hash } from 'lucide-react';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';
import SilentCheckinApprovalModal from '../../components/hotel/SilentCheckinApprovalModal';

interface SilentCheckinRequest {
  _id: string;
  guestName: string;
  phone: string;
  aadhaar: string;
  address?: string;
  gender?: string;
  noOfGuests: number;
  reason: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
  aadhaarImages?: {
    frontUrl?: string;
    backUrl?: string;
  };
}

export function SilentCheckinRequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<SilentCheckinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<SilentCheckinRequest | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const data = await hotel.silentCheckin.getPending();
      setRequests(data);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
      showToast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = (request: SilentCheckinRequest) => {
    setSelectedRequest(request);
    setShowApprovalModal(true);
  };

  const handleReject = async (id: string) => {
    if (!window.confirm('Are you sure you want to reject this request?')) {
      return;
    }

    try {
      await hotel.silentCheckin.reject(id);
      showToast.success('Request rejected');
      fetchRequests();
    } catch (error: any) {
      showToast.error(error?.response?.data?.message || 'Failed to reject request');
    }
  };

  const handleApprovalSuccess = () => {
    setShowApprovalModal(false);
    setSelectedRequest(null);
    fetchRequests();
    // Navigate to bookings page
    navigate('/admin/hotel/bookings');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Silent Check-In Requests</h1>
          <p className="text-sm text-slate-400 mt-1">Review and approve guest check-in requests</p>
        </div>
        <button
          onClick={() => navigate('/admin')}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-colors"
        >
          Back to Dashboard
        </button>
      </div>

      {/* Requests List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400">Loading requests...</p>
          </div>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <QrCode className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No pending requests</p>
            <p className="text-sm">All check-in requests have been processed</p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Guest Name</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Phone</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden md:table-cell">Aadhaar</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden lg:table-cell">Guests</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden lg:table-cell">Reason</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Submitted</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr
                    key={request._id}
                    className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white">{request.guestName}</p>
                          {request.address && (
                            <p className="text-xs text-slate-500 hidden sm:block">{request.address}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-300">{request.phone}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-300 font-mono">{request.aadhaar}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden lg:table-cell">
                      <span className="text-slate-300">{request.noOfGuests}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden lg:table-cell">
                      <span className="text-slate-300">{request.reason}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-300 text-xs">
                          {new Date(request.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleApprove(request)}
                          className="p-2 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                          title="Approve"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleReject(request._id)}
                          className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                          title="Reject"
                        >
                          <XCircle className="w-4 h-4" />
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

      {/* Approval Modal */}
      {showApprovalModal && selectedRequest && (
        <SilentCheckinApprovalModal
          request={selectedRequest}
          isOpen={showApprovalModal}
          onClose={() => {
            setShowApprovalModal(false);
            setSelectedRequest(null);
          }}
          onSuccess={handleApprovalSuccess}
        />
      )}
    </div>
  );
}

export default SilentCheckinRequestsPage;

