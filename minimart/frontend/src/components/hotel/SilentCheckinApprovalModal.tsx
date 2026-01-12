import { useState, useEffect } from 'react';
import { X, CheckCircle, ZoomIn, User, Phone, Hash, MapPin, Users, Building2, Clock, FileText } from 'lucide-react';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';
import { Room } from '../../types/hotel';
import { DateTimePicker } from '../ui/DateTimePicker';
import { RoomSelector } from './RoomSelector';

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
    // New multi-room support: prefer roomIds, keep roomId for backward compatibility
    roomIds: [] as string[],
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
  const getImageUrl = (imagePath: string): string => {
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
    return `${cleanBaseUrl}${cleanPath}`;
  };

  useEffect(() => {
    if (isOpen) {
      fetchRooms();
      setImageErrors({});
      setZoomedImage(null);
      setFormData({
        roomIds: [],
        roomId: '',
        expectedCheckOutAt: '',
        pricePerNight: 0,
        notes: '',
      });
      setAadhaarVerified(false);
    }
  }, [isOpen]);

  const fetchRooms = async () => {
    try {
      const data = await hotel.rooms.list();
      const availableRooms = data.filter((room) => room.status === 'available');
      setRooms(availableRooms);
      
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

  const handleRoomChange = (value: string | string[]) => {
    const roomIds = Array.isArray(value) ? value : value ? [value] : [];
    const selectedFirst = rooms.find((r) => r._id === roomIds[0]);
    setFormData({
      ...formData,
      roomIds,
      roomId: roomIds[0] || '',
      pricePerNight: selectedFirst?.pricePerNight || 0,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const roomIds =
      formData.roomIds && formData.roomIds.length > 0
        ? formData.roomIds
        : formData.roomId
        ? [formData.roomId]
        : [];

    if (roomIds.length === 0) {
      showToast.error('Please select at least one room');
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
        roomIds,
        // For backward compatibility, always send first selected room as roomId
        roomId: roomIds[0],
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

  const availableRooms = rooms.filter((r) => r.status === 'available');

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-4xl border border-slate-800 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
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

        <form onSubmit={handleSubmit} className="p-6">
          {/* Horizontal Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {/* Guest Information Section */}
            <div className="lg:col-span-2 xl:col-span-1 space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <User className="w-5 h-5 text-emerald-400" />
                <label className="text-sm font-semibold text-slate-300">Guest Information</label>
              </div>

              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400">Name</p>
                    <p className="text-sm font-medium text-white truncate">{request.guestName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400">Phone</p>
                    <p className="text-sm font-medium text-white">{request.phone}</p>
                  </div>
              </div>

                <div className="flex items-center gap-3">
                  <Hash className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400">Aadhaar</p>
                    <p className="text-sm font-medium text-white font-mono">{request.aadhaar}</p>
              </div>
              </div>

              {request.address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-400">Address</p>
                      <p className="text-sm text-white">{request.address}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400">Number of Guests</p>
                    <p className="text-sm font-medium text-white">{request.noOfGuests}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-2 border-t border-slate-700">
                  <FileText className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400">Reason for Visit</p>
                    <p className="text-sm text-white">{request.reason}</p>
              </div>
            </div>
          </div>

          {/* Aadhaar Images Display */}
          {request.aadhaarImages && (request.aadhaarImages.frontUrl || request.aadhaarImages.backUrl) && (
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-white">Aadhaar Card Verification</h3>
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
                                className="w-full rounded-lg border-2 border-slate-600 hover:border-emerald-500/50 transition-colors max-h-48 object-contain bg-slate-900 cursor-pointer"
                            onClick={() => request.aadhaarImages?.frontUrl && setZoomedImage(getImageUrl(request.aadhaarImages.frontUrl))}
                            onError={() => setImageErrors(prev => ({ ...prev, front: true }))}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <ZoomIn className="w-8 h-8 text-white" />
                          </div>
                        </>
                      ) : (
                            <div className="w-full h-48 rounded-lg border-2 border-red-500/50 bg-red-500/10 flex items-center justify-center">
                          <p className="text-sm text-red-400">Failed to load image</p>
                        </div>
                      )}
                    </div>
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
                                className="w-full rounded-lg border-2 border-slate-600 hover:border-emerald-500/50 transition-colors max-h-48 object-contain bg-slate-900 cursor-pointer"
                            onClick={() => setZoomedImage(getImageUrl(request.aadhaarImages!.backUrl!))}
                            onError={() => setImageErrors(prev => ({ ...prev, back: true }))}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <ZoomIn className="w-8 h-8 text-white" />
                          </div>
                        </>
                      ) : (
                            <div className="w-full h-48 rounded-lg border-2 border-red-500/50 bg-red-500/10 flex items-center justify-center">
                          <p className="text-sm text-red-400">Failed to load image</p>
                        </div>
                      )}
                    </div>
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
            </div>

            {/* Room & Booking Details Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <Building2 className="w-5 h-5 text-emerald-400" />
                <label className="text-sm font-semibold text-slate-300">Room & Booking</label>
              </div>
              
              <RoomSelector
                rooms={availableRooms}
                value={
                  formData.roomIds && formData.roomIds.length > 0
                    ? formData.roomIds
                    : formData.roomId
                }
                multiple
                onChange={handleRoomChange}
                placeholder="Select room(s)..."
                required
              />

              <div>
                <DateTimePicker
                  value={formData.expectedCheckOutAt}
                  onChange={(value) => setFormData({ ...formData, expectedCheckOutAt: value })}
                  min={new Date().toISOString()}
                  placeholder="Select checkout date & time"
                  required
                  showTime={true}
                />
                {formData.expectedCheckOutAt && intendedNights > 0 && (
                  <p className="mt-2 text-sm text-emerald-400 flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Staying for {intendedNights} night{intendedNights !== 1 ? 's' : ''}
                  </p>
                )}
                {formData.expectedCheckOutAt && intendedNights === 0 && (
                  <p className="mt-2 text-sm text-red-400">
                    Check-out date must be after check-in date
                  </p>
                )}
              </div>

              <div className="relative">
                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="number"
                  value={formData.pricePerNight}
                  onChange={(e) => setFormData({ ...formData, pricePerNight: parseFloat(e.target.value) || 0 })}
                  min="0"
                  step="0.01"
                  placeholder="Price per Night (₹)"
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                />
              </div>

              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={new Date().toLocaleString('en-IN')}
                  readOnly
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-400 cursor-not-allowed min-h-[44px]"
                />
              </div>
            </div>

            {/* Notes Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-5 h-5 text-emerald-400" />
                <label className="text-sm font-semibold text-slate-300">Additional Information</label>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Notes (Optional)</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={5}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none hover:border-slate-600"
                  placeholder="Add any additional notes..."
                />
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-6 mt-6 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-all min-h-[48px] hover:scale-[1.02] active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !aadhaarVerified}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98]"
            >
              <CheckCircle className="w-5 h-5" />
              {loading ? 'Creating Booking...' : 'Approve & Create Booking'}
            </button>
          </div>
        </form>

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
      </div>
    </div>
  );
}

export default SilentCheckinApprovalModal;
