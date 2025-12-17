import { useState, useRef, useEffect } from 'react';
import { CheckCircle, XCircle, Loader2, Upload, User, Phone, Hash, MapPin, Users, FileText, Image as ImageIcon, LogIn, Camera, X } from 'lucide-react';
import { hotel } from '../../lib/api';
import { useSearchParams } from 'react-router-dom';
import { uploadImageToCloudinary } from '../../utils/cloudinary';

export function SilentCheckinFormPage() {
  const [searchParams] = useSearchParams();
  searchParams.get('token');
  
  const [formData, setFormData] = useState({
    guestName: '',
    phone: '',
    aadhaar: '',
    address: '',
    noOfGuests: 1,
    reason: '',
  });
  const [guestsInput, setGuestsInput] = useState('1');
  const [aadhaarFront, setAadhaarFront] = useState<File | null>(null);
  const [aadhaarBack, setAadhaarBack] = useState<File | null>(null);
  const [previewFront, setPreviewFront] = useState<string | null>(null);
  const [previewBack, setPreviewBack] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingImages, setUploadingImages] = useState(false);

  // Camera capture states
  const [showCameraFront, setShowCameraFront] = useState(false);
  const [showCameraBack, setShowCameraBack] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState({ front: false, back: false });
  const videoRefFront = useRef<HTMLVideoElement>(null);
  const videoRefBack = useRef<HTMLVideoElement>(null);

  // Camera capture functions
  const startCamera = async (type: 'front' | 'back') => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment', // Use back camera on mobile
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        } 
      });
      setCameraStream(stream);
      
      if (type === 'front') {
        setShowCameraFront(true);
        setCameraReady(prev => ({ ...prev, front: false }));
      } else {
        setShowCameraBack(true);
        setCameraReady(prev => ({ ...prev, back: false }));
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera. Please check permissions or use file upload instead.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCameraFront(false);
    setShowCameraBack(false);
    setCameraReady({ front: false, back: false });
    if (videoRefFront.current) {
      videoRefFront.current.srcObject = null;
    }
    if (videoRefBack.current) {
      videoRefBack.current.srcObject = null;
    }
  };

  const capturePhoto = (type: 'front' | 'back') => {
    const videoRef = type === 'front' ? videoRefFront.current : videoRefBack.current;
    if (!videoRef) {
      setError('Camera not ready. Please try again.');
      return;
    }

    // Check if video is ready and has valid dimensions
    if (videoRef.readyState !== videoRef.HAVE_ENOUGH_DATA) {
      setError('Camera is not ready yet. Please wait a moment.');
      return;
    }

    const videoWidth = videoRef.videoWidth;
    const videoHeight = videoRef.videoHeight;

    if (videoWidth === 0 || videoHeight === 0) {
      setError('Invalid video dimensions. Please try again.');
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoWidth;
      canvas.height = videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setError('Failed to create canvas context.');
        return;
      }

      // Draw the video frame to canvas
      ctx.drawImage(videoRef, 0, 0, videoWidth, videoHeight);

      // Convert to blob and create file
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const file = new File([blob], `aadhaar-${type}-${Date.now()}.jpg`, { type: 'image/jpeg' });
            handleFileChange(type, file);
            stopCamera();
            setError(null);
          } else {
            setError('Failed to capture photo. Please try again.');
          }
        },
        'image/jpeg',
        0.9
      );
    } catch (err) {
      console.error('Error capturing photo:', err);
      setError('Failed to capture photo. Please try again.');
    }
  };

  // Handle video element setup when camera is shown
  useEffect(() => {
    if (showCameraFront && cameraStream) {
      // Small delay to ensure video element is in DOM
      const timer = setTimeout(() => {
        if (videoRefFront.current) {
          const video = videoRefFront.current;
          if (!video.srcObject) {
            video.srcObject = cameraStream;
          }
          
          const handleReady = () => {
            video.play().then(() => {
              setCameraReady(prev => ({ ...prev, front: true }));
            }).catch(err => {
              console.error('Error playing video:', err);
              setError('Failed to start camera. Please try again.');
            });
          };
          
          // Remove old listeners
          video.onloadedmetadata = null;
          video.oncanplay = null;
          
          if (video.readyState >= 2) {
            handleReady();
          } else {
            video.onloadedmetadata = handleReady;
            video.oncanplay = handleReady;
            // Fallback: if events don't fire, try after a short delay
            setTimeout(() => {
              if (video.readyState >= 2 && !cameraReady.front) {
                handleReady();
              }
            }, 500);
          }
        }
      }, 50);
      
      return () => clearTimeout(timer);
    }
  }, [showCameraFront, cameraStream]);

  useEffect(() => {
    if (showCameraBack && cameraStream) {
      // Small delay to ensure video element is in DOM
      const timer = setTimeout(() => {
        if (videoRefBack.current) {
          const video = videoRefBack.current;
          if (!video.srcObject) {
            video.srcObject = cameraStream;
          }
          
          const handleReady = () => {
            video.play().then(() => {
              setCameraReady(prev => ({ ...prev, back: true }));
            }).catch(err => {
              console.error('Error playing video:', err);
              setError('Failed to start camera. Please try again.');
            });
          };
          
          // Remove old listeners
          video.onloadedmetadata = null;
          video.oncanplay = null;
          
          if (video.readyState >= 2) {
            handleReady();
          } else {
            video.onloadedmetadata = handleReady;
            video.oncanplay = handleReady;
            // Fallback: if events don't fire, try after a short delay
            setTimeout(() => {
              if (video.readyState >= 2 && !cameraReady.back) {
                handleReady();
              }
            }, 500);
          }
        }
      }, 50);
      
      return () => clearTimeout(timer);
    }
  }, [showCameraBack, cameraStream]);

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleFileChange = (type: 'front' | 'back', file: File | null) => {
    if (!file) {
      if (type === 'front') {
        setAadhaarFront(null);
        setPreviewFront(null);
      } else {
        setAadhaarBack(null);
        setPreviewBack(null);
      }
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG)');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    if (type === 'front') {
      setAadhaarFront(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewFront(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setAadhaarBack(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewBack(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setUploadingImages(false);

    try {
      // Step 1: Upload images to Cloudinary first
      if (!aadhaarFront) {
        setError('Aadhaar front photo is required');
        setSubmitting(false);
        return;
      }

      setUploadingImages(true);
      const frontUrl = await uploadImageToCloudinary(aadhaarFront);
      let backUrl: string | undefined;
      
      if (aadhaarBack) {
        backUrl = await uploadImageToCloudinary(aadhaarBack);
      }

      setUploadingImages(false);

      // Step 2: Send form data with Cloudinary URLs to backend
      const requestData: {
        guestName: string;
        phone: string;
        aadhaar: string;
        address?: string;
        noOfGuests: number;
        reason: string;
        aadhaarImages: {
          frontUrl: string;
          backUrl?: string;
        };
      } = {
        guestName: formData.guestName,
        phone: formData.phone,
        aadhaar: formData.aadhaar,
        noOfGuests: formData.noOfGuests,
        reason: formData.reason,
        aadhaarImages: {
          frontUrl,
          ...(backUrl && { backUrl }),
        },
      };

      if (formData.address) {
        requestData.address = formData.address;
      }

      await hotel.silentCheckin.createRequest(requestData);
      setSubmitted(true);
    } catch (err: any) {
      console.error('Submit error:', err);
      setError(err?.message || err?.response?.data?.message || 'Failed to submit check-in request');
      setUploadingImages(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-950 flex items-center justify-center p-4 mt-0">
        <div className="bg-slate-900 rounded-2xl p-8 max-w-md w-full border border-slate-800 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Request Submitted!</h2>
          <p className="text-slate-300 mb-6">
            Your check-in request has been sent. Please wait while the hotel confirms your booking.
          </p>
          <p className="text-sm text-slate-400">
            You will be notified once your booking is approved.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-950 py-12 px-4">
      <div className="max-w-5xl mx-auto">
          <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2 mb-2">
            <LogIn className="w-7 h-7 text-emerald-400" />
            Guest Check-In Form
          </h1>
          <p className="text-sm text-slate-400">Please fill in your details to complete check-in</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

        <form onSubmit={handleSubmit} className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
          {/* Horizontal Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {/* Guest Information Section */}
            <div className="lg:col-span-2 xl:col-span-1 space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <User className="w-5 h-5 text-emerald-400" />
                <label className="text-sm font-semibold text-slate-300">Guest Information</label>
              </div>

              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={formData.guestName}
                onChange={(e) => setFormData({ ...formData, guestName: e.target.value })}
                required
                  placeholder="Full Name *"
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
              />
            </div>

              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                  placeholder="Phone Number *"
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
              />
            </div>

              <div className="relative">
                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={formData.aadhaar}
                onChange={(e) => setFormData({ ...formData, aadhaar: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                required
                maxLength={12}
                  placeholder="Aadhaar Number (12 digits) *"
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600 font-mono"
              />
            </div>

              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={3}
                  placeholder="Address (optional)"
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none min-h-[44px] hover:border-slate-600"
              />
            </div>

              <div className="relative">
                <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="number"
                min="1"
                value={guestsInput}
                onChange={(e) => {
                  const value = e.target.value;
                  setGuestsInput(value);
                  if (value === '') {
                    setFormData({ ...formData, noOfGuests: 1 });
                  } else {
                    const numValue = parseInt(value);
                    if (!isNaN(numValue) && numValue >= 1) {
                      setFormData({ ...formData, noOfGuests: numValue });
                    }
                  }
                }}
                onBlur={(e) => {
                  const value = e.target.value;
                  if (!value || value === '' || parseInt(value) < 1) {
                    setGuestsInput('1');
                    setFormData({ ...formData, noOfGuests: 1 });
                  } else {
                    setGuestsInput(value);
                  }
                }}
                required
                  placeholder="Number of Guests *"
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
              />
            </div>

              <div className="relative">
                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                required
                  placeholder="Reason for Visit *"
                  className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600"
                />
              </div>
            </div>

            {/* Aadhaar Images Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <ImageIcon className="w-5 h-5 text-emerald-400" />
                <label className="text-sm font-semibold text-slate-300">Aadhaar Card Photos</label>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Front Photo *</label>
                <div className="space-y-2">
                  {showCameraFront ? (
                    <div className="relative bg-slate-900 rounded-xl border-2 border-emerald-500 overflow-hidden">
                      <video
                        ref={videoRefFront}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-64 object-cover"
                      />
                      {!cameraReady.front && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-10">
                          <div className="flex flex-col items-center gap-3">
                            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                            <p className="text-white text-sm font-medium">Initializing camera...</p>
                          </div>
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-64 h-40 border-2 border-white rounded-lg border-dashed"></div>
                          <p className="text-white text-sm font-medium">Position Aadhaar card in frame</p>
                        </div>
                      </div>
                      <div className="absolute bottom-4 left-0 right-0 flex gap-2 justify-center px-4">
                        <button
                          type="button"
                          onClick={() => stopCamera()}
                          className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors flex items-center gap-2"
                        >
                          <X className="w-4 h-4" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => capturePhoto('front')}
                          disabled={!cameraReady.front}
                          className="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2 font-semibold"
                        >
                          <Camera className="w-4 h-4" />
                          {cameraReady.front ? 'Capture' : 'Loading...'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => startCamera('front')}
                          className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-colors flex items-center justify-center gap-2 font-medium"
                        >
                          <Camera className="w-4 h-4" />
                          Take Photo
                        </button>
                        <label className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-white cursor-pointer transition-colors flex items-center justify-center gap-2 font-medium">
                          <Upload className="w-4 h-4" />
                          Upload File
                          <input
                            type="file"
                            accept="image/jpeg,image/jpg,image/png"
                            onChange={(e) => handleFileChange('front', e.target.files?.[0] || null)}
                            className="hidden"
                            required={!aadhaarFront}
                          />
                        </label>
                      </div>
                      {previewFront && (
                        <div className="mt-2 relative">
                          <img 
                            src={previewFront} 
                            alt="Aadhaar Front Preview" 
                            className="w-full rounded-lg border-2 border-slate-700 hover:border-emerald-500/50 transition-colors max-h-64 object-contain bg-slate-900" 
                          />
                          <button
                            type="button"
                            onClick={() => handleFileChange('front', null)}
                            className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full transition-colors"
                            title="Remove photo"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">Max size: 5MB (JPG, PNG only)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Back Photo (Optional)</label>
                <div className="space-y-2">
                  {showCameraBack ? (
                    <div className="relative bg-slate-900 rounded-xl border-2 border-emerald-500 overflow-hidden">
                      <video
                        ref={videoRefBack}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-64 object-cover"
                      />
                      {!cameraReady.back && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-10">
                          <div className="flex flex-col items-center gap-3">
                            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                            <p className="text-white text-sm font-medium">Initializing camera...</p>
                          </div>
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-64 h-40 border-2 border-white rounded-lg border-dashed"></div>
                          <p className="text-white text-sm font-medium">Position Aadhaar card in frame</p>
                        </div>
                      </div>
                      <div className="absolute bottom-4 left-0 right-0 flex gap-2 justify-center px-4">
                        <button
                          type="button"
                          onClick={() => stopCamera()}
                          className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors flex items-center gap-2"
                        >
                          <X className="w-4 h-4" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => capturePhoto('back')}
                          disabled={!cameraReady.back}
                          className="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2 font-semibold"
                        >
                          <Camera className="w-4 h-4" />
                          {cameraReady.back ? 'Capture' : 'Loading...'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => startCamera('back')}
                          className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition-colors flex items-center justify-center gap-2 font-medium"
                        >
                          <Camera className="w-4 h-4" />
                          Take Photo
                        </button>
                        <label className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-white cursor-pointer transition-colors flex items-center justify-center gap-2 font-medium">
                          <Upload className="w-4 h-4" />
                          Upload File
                          <input
                            type="file"
                            accept="image/jpeg,image/jpg,image/png"
                            onChange={(e) => handleFileChange('back', e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {previewBack && (
                        <div className="mt-2 relative">
                          <img 
                            src={previewBack} 
                            alt="Aadhaar Back Preview" 
                            className="w-full rounded-lg border-2 border-slate-700 hover:border-emerald-500/50 transition-colors max-h-64 object-contain bg-slate-900" 
                          />
                          <button
                            type="button"
                            onClick={() => handleFileChange('back', null)}
                            className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full transition-colors"
                            title="Remove photo"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">Max size: 5MB (JPG, PNG only)</p>
              </div>
            </div>
            </div>

          {/* Submit Button */}
          <div className="flex flex-col sm:flex-row gap-3 pt-6 mt-6 border-t border-slate-800">
            <button
              type="submit"
              disabled={submitting || uploadingImages}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98]"
            >
              {uploadingImages ? (
                <>
                  <Upload className="w-5 h-5 animate-pulse" />
                  Uploading images...
                </>
              ) : submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Submit Check-In Request
                </>
              )}
            </button>
          </div>
          </form>
      </div>
    </div>
  );
}

export default SilentCheckinFormPage;
