import { useState } from 'react';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { hotel } from '../../lib/api';
import { useSearchParams } from 'react-router-dom';

export function SilentCheckinFormPage() {
  const [searchParams] = useSearchParams();
  // Token from URL query param (can be used for validation if needed)
  searchParams.get('token');
  
  const [formData, setFormData] = useState({
    guestName: '',
    phone: '',
    aadhaar: '',
    address: '',
    gender: '',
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

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('guestName', formData.guestName);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('aadhaar', formData.aadhaar);
      if (formData.address) formDataToSend.append('address', formData.address);
      if (formData.gender) formDataToSend.append('gender', formData.gender);
      formDataToSend.append('noOfGuests', formData.noOfGuests.toString());
      formDataToSend.append('reason', formData.reason);
      if (aadhaarFront) formDataToSend.append('aadhaarFront', aadhaarFront);
      if (aadhaarBack) formDataToSend.append('aadhaarBack', aadhaarBack);

      await hotel.silentCheckin.createRequest(formDataToSend);
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to submit check-in request');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-950 flex items-center justify-center p-4 mt-0">
        <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full border border-slate-700 text-center">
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
      <div className="max-w-2xl mx-auto">
        <div className="bg-slate-800 rounded-2xl p-6 sm:p-8 border border-slate-700 shadow-2xl">
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Guest Check-In Form</h1>
            <p className="text-slate-400">Please fill in your details to complete check-in</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Full Name *</label>
              <input
                type="text"
                value={formData.guestName}
                onChange={(e) => setFormData({ ...formData, guestName: e.target.value })}
                required
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Phone Number *</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                placeholder="Enter your phone number"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Aadhaar Number *</label>
              <input
                type="text"
                value={formData.aadhaar}
                onChange={(e) => setFormData({ ...formData, aadhaar: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                required
                maxLength={12}
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                placeholder="Enter 12-digit Aadhaar number"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Aadhaar Front Photo *</label>
              <div className="space-y-2">
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={(e) => handleFileChange('front', e.target.files?.[0] || null)}
                  required
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-emerald-500 file:text-white hover:file:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
                {previewFront && (
                  <div className="mt-2">
                    <img src={previewFront} alt="Aadhaar Front Preview" className="max-w-full h-auto max-h-48 rounded-lg border border-slate-700" />
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">Max size: 5MB (JPG, PNG only)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Aadhaar Back Photo (Optional)</label>
              <div className="space-y-2">
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={(e) => handleFileChange('back', e.target.files?.[0] || null)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-emerald-500 file:text-white hover:file:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
                {previewBack && (
                  <div className="mt-2">
                    <img src={previewBack} alt="Aadhaar Back Preview" className="max-w-full h-auto max-h-48 rounded-lg border border-slate-700" />
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">Max size: 5MB (JPG, PNG only)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Address</label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                placeholder="Enter your address (optional)"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Number of Guests *</label>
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
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Reason for Visit *</label>
              <input
                type="text"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                required
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                placeholder="e.g., Business, Tourism, etc."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Check-In Request'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default SilentCheckinFormPage;

