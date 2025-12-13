import { useState, useEffect } from 'react';
import { X, CheckCircle, ZoomIn } from 'lucide-react';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';
import { Room } from '../../types/hotel';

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

interface SilentCheckinApprovalModalProps {
  request: SilentCheckinRequest;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function SilentCheckinApprovalModal({
  request,
  isOpen,
  onClose,
  onSuccess,
}: SilentCheckinApprovalModalProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [aadhaarVerified, setAadhaarVerified] = useState(false);
  const [formData, setFormData] = useState({
    roomId: '',
    expectedCheckOutAt: '',
    pricePerNight: 0,
    notes: '',
  });
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [imageErrors, setImageErrors] = useState<{ front?: boolean; back?: boolean }>({});

  // Calculate intended nights
  const calculateIntendedNights = (): number => {
    if (!formData.expectedCheckOutAt) return 0;
    const checkIn = new Date();
    const checkOut = new Date(formData.expectedCheckOutAt);
    if (checkOut <= checkIn) return 0;
    const diffTime = checkOut.getTime() - checkIn.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  };

  const intendedNights = calculateIntendedNights();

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

  useEffect(() => {
    if (isOpen) {
      fetchRooms();
      // Reset image errors when modal opens
      setImageErrors({});
      setZoomedImage(null);
    }
  }, [isOpen]);

  const fetchRooms = async () => {
    try {
      const data = await hotel.rooms.list();
      const availableRooms = data.filter((room) => room.status === 'available');
      setRooms(availableRooms);
      
      // Set default price from first room if available
      if (availableRooms.length > 0 && formData.pricePerNight === 0) {
        setFormData((prev) => ({
          ...prev,
          pricePerNight: availableRooms[0].pricePerNight,
        }));
      }
    } catch (error) {
      console.error('Failed to fetch rooms:', error);
      showToast.error('Failed to load rooms');
    }
  };

  const handleRoomChange = (roomId: string) => {
    const selectedRoom = rooms.find((r) => r._id === roomId);
    setFormData({
      ...formData,
      roomId,
      pricePerNight: selectedRoom?.pricePerNight || 0,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.roomId) {
      showToast.error('Please select a room');
      return;
    }

    if (!formData.expectedCheckOutAt) {
      showToast.error('Expected check-out date is required');
      return;
    }

    const checkOutDate = new Date(formData.expectedCheckOutAt);
    const checkInDate = new Date();
    if (checkOutDate <= checkInDate) {
      showToast.error('Expected check-out date must be after check-in date');
      return;
    }

    try {
      setLoading(true);
      await hotel.silentCheckin.approve(request._id, {
        roomId: formData.roomId,
        expectedCheckOutAt: new Date(formData.expectedCheckOutAt).toISOString(),
        pricePerNight: formData.pricePerNight || undefined,
        notes: formData.notes || undefined,
      });
      showToast.success('Request approved and booking created');
      onSuccess();
    } catch (error: any) {
      showToast.error(error?.response?.data?.message || 'Failed to approve request');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 mt-0">
      <div className="bg-slate-900 rounded-2xl w-full max-w-2xl border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Approve Check-In Request</h2>
              <p className="text-sm text-slate-400">Create booking for {request.guestName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Guest Info Display */}
          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
            <h3 className="text-sm font-medium text-slate-300 mb-3">Guest Information</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-slate-400">Name:</span>
                <span className="text-white ml-2">{request.guestName}</span>
              </div>
              <div>
                <span className="text-slate-400">Phone:</span>
                <span className="text-white ml-2">{request.phone}</span>
              </div>
              <div>
                <span className="text-slate-400">Aadhaar:</span>
                <span className="text-white ml-2 font-mono">{request.aadhaar}</span>
              </div>
              <div>
                <span className="text-slate-400">Guests:</span>
                <span className="text-white ml-2">{request.noOfGuests}</span>
              </div>
              {request.address && (
                <div className="col-span-2">
                  <span className="text-slate-400">Address:</span>
                  <span className="text-white ml-2">{request.address}</span>
                </div>
              )}
              <div className="col-span-2">
                <span className="text-slate-400">Reason:</span>
                <span className="text-white ml-2">{request.reason}</span>
              </div>
            </div>
          </div>

          {/* Aadhaar Images Display */}
          {request.aadhaarImages && (request.aadhaarImages.frontUrl || request.aadhaarImages.backUrl) && (
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-white">Aadhaar Card Verification</h3>
                <span className="text-xs text-slate-400 bg-slate-700/50 px-2 py-1 rounded">Required</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {request.aadhaarImages.frontUrl && (
                  <div className="relative">
                    <p className="text-xs text-slate-400 mb-2 font-medium">Front Side</p>
                    <div className="relative group">
                      {!imageErrors.front ? (
                        <>
                          <img
                            src={getImageUrl(request.aadhaarImages.frontUrl)}
                            alt="Aadhaar Front"
                            className="w-full rounded-lg border-2 border-slate-600 hover:border-emerald-500/50 transition-colors max-h-80 object-contain bg-slate-900 cursor-pointer"
                            onClick={() => request.aadhaarImages?.frontUrl && setZoomedImage(getImageUrl(request.aadhaarImages.frontUrl))}
                            onError={() => setImageErrors(prev => ({ ...prev, front: true }))}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <ZoomIn className="w-8 h-8 text-white" />
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-64 rounded-lg border-2 border-red-500/50 bg-red-500/10 flex items-center justify-center">
                          <p className="text-sm text-red-400">Failed to load image</p>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => request.aadhaarImages?.frontUrl && setZoomedImage(getImageUrl(request.aadhaarImages.frontUrl))}
                      className="mt-2 text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                    >
                      <ZoomIn className="w-3 h-3" />
                      Click to enlarge
                    </button>
                  </div>
                )}
                {request.aadhaarImages?.backUrl && (
                  <div className="relative">
                    <p className="text-xs text-slate-400 mb-2 font-medium">Back Side</p>
                    <div className="relative group">
                      {!imageErrors.back ? (
                        <>
                          <img
                            src={getImageUrl(request.aadhaarImages.backUrl)}
                            alt="Aadhaar Back"
                            className="w-full rounded-lg border-2 border-slate-600 hover:border-emerald-500/50 transition-colors max-h-80 object-contain bg-slate-900 cursor-pointer"
                            onClick={() => setZoomedImage(getImageUrl(request.aadhaarImages!.backUrl!))}
                            onError={() => setImageErrors(prev => ({ ...prev, back: true }))}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <ZoomIn className="w-8 h-8 text-white" />
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-64 rounded-lg border-2 border-red-500/50 bg-red-500/10 flex items-center justify-center">
                          <p className="text-sm text-red-400">Failed to load image</p>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => request.aadhaarImages?.backUrl && setZoomedImage(getImageUrl(request.aadhaarImages.backUrl))}
                      className="mt-2 text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                    >
                      <ZoomIn className="w-3 h-3" />
                      Click to enlarge
                    </button>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2 pt-4 border-t border-slate-700">
                <input
                  type="checkbox"
                  id="aadhaarVerified"
                  checked={aadhaarVerified}
                  onChange={(e) => setAadhaarVerified(e.target.checked)}
                  className="w-4 h-4 rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-emerald-500/50"
                />
                <label htmlFor="aadhaarVerified" className="text-sm text-slate-300 cursor-pointer">
                  I have verified the Aadhaar card images match the entered number: <span className="font-mono font-semibold text-emerald-400">{request.aadhaar}</span>
                </label>
              </div>
            </div>
          )}

          {/* Image Zoom Modal */}
          {zoomedImage && (
            <div 
              className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
              onClick={() => setZoomedImage(null)}
            >
              <div className="relative max-w-4xl max-h-[90vh] w-full">
                <button
                  onClick={() => setZoomedImage(null)}
                  className="absolute -top-12 right-0 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors z-10"
                >
                  <X className="w-5 h-5" />
                </button>
                <img
                  src={zoomedImage}
                  alt="Aadhaar Card"
                  className="w-full h-auto max-h-[90vh] object-contain rounded-lg"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}

          {/* Booking Details */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Select Room *</label>
            <select
              value={formData.roomId}
              onChange={(e) => handleRoomChange(e.target.value)}
              required
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">Select a room...</option>
              {rooms.map((room) => (
                <option key={room._id} value={room._id}>
                  {room.roomNumber} - {room.type} (₹{room.pricePerNight}/night)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Expected Check-Out Date & Time *</label>
            <input
              type="datetime-local"
              value={formData.expectedCheckOutAt}
              onChange={(e) => setFormData({ ...formData, expectedCheckOutAt: e.target.value })}
              min={new Date().toISOString().slice(0, 16)}
              required
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
            {formData.expectedCheckOutAt && intendedNights > 0 && (
              <p className="mt-2 text-sm text-emerald-400">
                Staying for {intendedNights} night{intendedNights !== 1 ? 's' : ''}
              </p>
            )}
            {formData.expectedCheckOutAt && intendedNights === 0 && (
              <p className="mt-2 text-sm text-red-400">
                Check-out date must be after check-in date
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Price per Night (₹)</label>
            <input
              type="number"
              value={formData.pricePerNight}
              onChange={(e) => setFormData({ ...formData, pricePerNight: parseFloat(e.target.value) || 0 })}
              min="0"
              step="0.01"
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Notes (Optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
              placeholder="Add any additional notes..."
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating Booking...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Approve & Create Booking
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SilentCheckinApprovalModal;

