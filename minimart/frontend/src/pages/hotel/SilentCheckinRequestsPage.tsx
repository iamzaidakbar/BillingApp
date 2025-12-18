import { useState, useEffect } from 'react';
import { QrCode, CheckCircle, XCircle, Calendar, User, Phone, Hash, Image as ImageIcon, X, ZoomIn } from 'lucide-react';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';
import { useNavigate } from 'react-router-dom';
import SilentCheckinApprovalModal from '../../components/hotel/SilentCheckinApprovalModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Loader } from '../../components/ui/Loader';

interface SilentCheckinRequest {
  _id: string;
  guestName: string;
  phone: string;
  aadhaar: string;
  address?: string;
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
  const [showAadhaarModal, setShowAadhaarModal] = useState(false);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [requestToReject, setRequestToReject] = useState<string | null>(null);
  const [selectedAadhaarImages, setSelectedAadhaarImages] = useState<{ frontUrl?: string; backUrl?: string } | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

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

  const handleRejectClick = (id: string) => {
    setRequestToReject(id);
    setShowRejectConfirm(true);
  };

  const handleRejectConfirm = async () => {
    if (!requestToReject) return;

    try {
      await hotel.silentCheckin.reject(requestToReject);
      showToast.success('Request rejected');
      fetchRequests();
      setShowRejectConfirm(false);
      setRequestToReject(null);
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

  const handleViewAadhaar = (request: SilentCheckinRequest) => {
    if (request.aadhaarImages && (request.aadhaarImages.frontUrl || request.aadhaarImages.backUrl)) {
      setSelectedAadhaarImages(request.aadhaarImages);
      setShowAadhaarModal(true);
    } else {
      showToast.error('Aadhaar images not available for this request');
    }
  };

  // Helper function to construct image URL
  // Cloudinary URLs are already full URLs, so return as-is if it's a full URL
  // Otherwise, construct from base URL (for backward compatibility)
  const getImageUrl = (imagePath: string): string => {
    // If it's already a full URL (http:// or https://), return as-is
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    
    // Otherwise, construct from base URL (for local file storage fallback)
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
    return `${cleanBaseUrl}${cleanPath}`;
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
          <Loader text="Loading requests..." />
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
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Guest Name</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Phone</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden md:table-cell whitespace-nowrap">Aadhaar</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden lg:table-cell whitespace-nowrap">Guests</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 hidden lg:table-cell whitespace-nowrap">Reason</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Submitted</th>
                  <th className="text-center px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Aadhaar</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr
                    key={request._id}
                    className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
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
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-300">{request.phone}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden md:table-cell whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-300 font-mono">{request.aadhaar}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden lg:table-cell whitespace-nowrap">
                      <span className="text-slate-300">{request.noOfGuests}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 hidden lg:table-cell whitespace-nowrap">
                      <span className="text-slate-300">{request.reason}</span>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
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
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center">
                        {request.aadhaarImages && (request.aadhaarImages.frontUrl || request.aadhaarImages.backUrl) ? (
                          <button
                            onClick={() => handleViewAadhaar(request)}
                            className="p-2 rounded-lg text-blue-400 hover:bg-blue-500/10 transition-colors"
                            title="View Aadhaar Card"
                          >
                            <ImageIcon className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">N/A</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleApprove(request)}
                          className="p-2 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                          title="Approve"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleRejectClick(request._id)}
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

      {/* Aadhaar Images Modal */}
      {showAadhaarModal && selectedAadhaarImages && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-4xl border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
              <div>
                <h2 className="text-xl font-bold text-white">Aadhaar Card Images</h2>
                <p className="text-sm text-slate-400 mt-1">Click on any image to view full size</p>
              </div>
              <button
                onClick={() => {
                  setShowAadhaarModal(false);
                  setSelectedAadhaarImages(null);
                  setZoomedImage(null);
                }}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {selectedAadhaarImages.frontUrl && (
                  <div>
                    <h3 className="text-sm font-medium text-slate-300 mb-3">Front Side</h3>
                    <div className="relative group">
                      <img
                        src={getImageUrl(selectedAadhaarImages.frontUrl)}
                        alt="Aadhaar Front"
                        className="w-full rounded-lg border-2 border-slate-600 hover:border-emerald-500/50 transition-colors max-h-96 object-contain bg-slate-900 cursor-pointer"
                        onClick={() => setZoomedImage(getImageUrl(selectedAadhaarImages.frontUrl!))}
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                        <ZoomIn className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 text-center">Click to enlarge</p>
                  </div>
                )}
                {selectedAadhaarImages.backUrl && (
                  <div>
                    <h3 className="text-sm font-medium text-slate-300 mb-3">Back Side</h3>
                    <div className="relative group">
                      <img
                        src={getImageUrl(selectedAadhaarImages.backUrl)}
                        alt="Aadhaar Back"
                        className="w-full rounded-lg border-2 border-slate-600 hover:border-emerald-500/50 transition-colors max-h-96 object-contain bg-slate-900 cursor-pointer"
                        onClick={() => setZoomedImage(getImageUrl(selectedAadhaarImages.backUrl!))}
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                        <ZoomIn className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 text-center">Click to enlarge</p>
                  </div>
                )}
              </div>
              {!selectedAadhaarImages.frontUrl && !selectedAadhaarImages.backUrl && (
                <div className="text-center py-12">
                  <ImageIcon className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                  <p className="text-slate-400">No Aadhaar images available</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Zoomed Image Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 bg-black/95 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <div className="relative max-w-5xl max-h-[95vh] w-full">
            <button
              onClick={() => setZoomedImage(null)}
              className="absolute -top-12 right-0 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomedImage}
              alt="Aadhaar Card"
              className="w-full h-auto max-h-[95vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showRejectConfirm}
        title="Reject Request"
        message="Are you sure you want to reject this silent check-in request? This action cannot be undone."
        onConfirm={handleRejectConfirm}
        onCancel={() => {
          setShowRejectConfirm(false);
          setRequestToReject(null);
        }}
        variant="danger"
        confirmText="Reject"
        cancelText="Cancel"
      />
    </div>
  );
}

export default SilentCheckinRequestsPage;

