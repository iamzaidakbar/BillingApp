import React, { useState } from 'react';
import { X, Star } from 'lucide-react';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';

interface StayRatingModalProps {
  open: boolean;
  onClose: () => void;
  bookingId: string;
  guestName: string;
  onSuccess?: () => void;
}

const StayRatingModal: React.FC<StayRatingModalProps> = ({
  open,
  onClose,
  bookingId,
  guestName,
  onSuccess,
}) => {
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) {
    return null;
  }

  const handleSubmit = async () => {
    if (rating === 0) {
      showToast.error('Please select a rating');
      return;
    }

    try {
      setSubmitting(true);
      await hotel.bookings.addStayRating(bookingId, {
        stars: rating,
        notes: notes.trim() || undefined,
      });
      showToast.success('Stay rating saved successfully');
      onSuccess?.();
      handleClose();
    } catch (error: any) {
      showToast.error(error?.response?.data?.message || 'Failed to save rating');
      console.error('Error saving rating:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    setHoveredRating(0);
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div>
            <h3 className="text-lg font-semibold text-white">Rate Guest Stay</h3>
            <p className="text-sm text-slate-400 mt-1">Rate the stay for {guestName}</p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Star Rating */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Rating *</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="focus:outline-none transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-10 w-10 transition-colors ${
                      star <= (hoveredRating || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'fill-slate-600 text-slate-600'
                    }`}
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-3 text-sm text-slate-400">
                  {rating} {rating === 1 ? 'star' : 'stars'}
                </span>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label htmlFor="notes" className="text-sm font-medium text-slate-300">
              Notes (Optional)
            </label>
            <textarea
              id="notes"
              placeholder="Add any additional notes about the guest's stay..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-700">
          <button
            onClick={handleClose}
            disabled={submitting}
            className="px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Skip
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || rating === 0}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[40px] flex items-center justify-center"
          >
            {submitting ? 'Saving...' : 'Save Rating'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StayRatingModal;
