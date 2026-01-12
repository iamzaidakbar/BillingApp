import { useState } from 'react';
import { X, AlertTriangle, Percent, IndianRupee } from 'lucide-react';
import showToast from '../../lib/toast';

interface CheckoutManualAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  bookingId: string;
  currentTotal: number; // Current totalPayable for preview
  baseCharges?: number; // Base charges for percentage calculations (if not provided, uses currentTotal)
}

export function CheckoutManualAdjustmentModal({
  isOpen,
  onClose,
  onSuccess,
  bookingId,
  currentTotal,
  baseCharges,
}: CheckoutManualAdjustmentModalProps) {
  const [adjustmentType, setAdjustmentType] = useState<'discount' | 'adjustment'>('discount');
  const [mode, setMode] = useState<'flat' | 'percentage'>('flat');
  const [value, setValue] = useState<number>(0);
  const [adjustmentDirection, setAdjustmentDirection] = useState<'increase' | 'decrease'>('decrease');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const calculateAdjustment = (): number => {
    if (value <= 0) return 0;
    if (mode === 'flat') {
      return value;
    } else {
      // CRITICAL: For percentage, use baseCharges (not totalPayable)
      // This prevents adjustments from being applied to previous adjustments
      const baseForPercentage = baseCharges !== undefined ? baseCharges : currentTotal;
      return (baseForPercentage * value) / 100;
    }
  };

  // CRITICAL: Sign matters!
  // - For "discount": always negative (reduces payable)
  // - For "adjustment": positive (increases) or negative (decreases) based on direction
  let adjustedAmount = 0;
  const calculatedValue = calculateAdjustment();
  
  if (adjustmentType === 'discount') {
    adjustedAmount = -calculatedValue; // Always negative for discounts
  } else {
    // For "adjustment" type, use direction to determine sign
    adjustedAmount = adjustmentDirection === 'increase' ? calculatedValue : -calculatedValue;
  }
  
  let newTotal = currentTotal + adjustedAmount;
  let isCapped = false;
  
  // Cap negative adjustments so total never goes below 0
  if (newTotal < 0 && adjustedAmount < 0) {
    adjustedAmount = -currentTotal; // Cap to make total = 0
    newTotal = 0;
    isCapped = true;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || reason.trim().length < 5) {
      showToast.error('Reason must be at least 5 characters');
      return;
    }

    if (value <= 0) {
      showToast.error('Value must be greater than 0');
      return;
    }

    if (mode === 'percentage' && value > 100) {
      showToast.error('Percentage cannot exceed 100%');
      return;
    }

    setLoading(true);
    try {
      const { hotel } = await import('../../lib/api');
      await hotel.checkoutAdjustment.apply({
        bookingId,
        adjustmentType,
        value,
        mode,
        direction: adjustmentType === 'adjustment' ? adjustmentDirection : undefined,
        reason: reason.trim(),
      });
      showToast.success('Manual adjustment applied successfully');
      onSuccess();
      onClose();
      // Reset form
      setAdjustmentType('discount');
      setMode('flat');
      setValue(0);
      setAdjustmentDirection('decrease');
      setReason('');
    } catch (error: any) {
      console.error('Failed to apply adjustment:', error);
      showToast.error(error?.response?.data?.message || 'Failed to apply manual adjustment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
            <h2 className="text-xl font-bold text-white">Manual Adjustment (Checkout Only)</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <p className="text-slate-400 text-sm mb-1">Current Total Payable:</p>
            <p className="text-white font-medium text-lg">₹{currentTotal.toLocaleString()}</p>
            {baseCharges !== undefined && (
              <p className="text-slate-500 text-xs mt-1">Base Charges: ₹{baseCharges.toLocaleString()}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Adjustment Type</label>
            <select
              value={adjustmentType}
              onChange={(e) => {
                setAdjustmentType(e.target.value as 'discount' | 'adjustment');
                // Reset direction when switching types
                if (e.target.value === 'discount') {
                  setAdjustmentDirection('decrease');
                }
              }}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              required
            >
              <option value="discount">Discount (Always Reduces)</option>
              <option value="adjustment">Adjustment (Increase or Decrease)</option>
            </select>
          </div>

          {adjustmentType === 'adjustment' && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Direction</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustmentDirection('increase')}
                  className={`flex-1 px-4 py-3 rounded-xl border transition-colors ${
                    adjustmentDirection === 'increase'
                      ? 'bg-orange-500/20 border-orange-500/50 text-orange-400'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Increase Payable
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustmentDirection('decrease')}
                  className={`flex-1 px-4 py-3 rounded-xl border transition-colors ${
                    adjustmentDirection === 'decrease'
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Decrease Payable
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Mode</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('flat')}
                className={`flex-1 px-4 py-3 rounded-xl border transition-colors flex items-center justify-center gap-2 ${
                  mode === 'flat'
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <IndianRupee className="w-4 h-4" />
                Flat Amount
              </button>
              <button
                type="button"
                onClick={() => setMode('percentage')}
                className={`flex-1 px-4 py-3 rounded-xl border transition-colors flex items-center justify-center gap-2 ${
                  mode === 'percentage'
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Percent className="w-4 h-4" />
                Percentage
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              {mode === 'flat' ? 'Amount (₹)' : 'Percentage (%)'}
            </label>
            <input
              type="number"
              step={mode === 'flat' ? '0.01' : '0.1'}
              min="0"
              max={mode === 'percentage' ? '100' : undefined}
              value={value || ''}
              onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              placeholder={mode === 'flat' ? '0.00' : '0'}
              required
            />
          </div>

          {value > 0 && (
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-400">Adjustment:</span>
                <span className={`font-medium ${adjustedAmount >= 0 ? 'text-orange-400' : 'text-emerald-400'}`}>
                  {adjustedAmount >= 0 ? '+' : ''}₹{adjustedAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-300 font-medium">New Total:</span>
                <span className="text-white font-bold">₹{newTotal.toLocaleString()}</span>
              </div>
              {isCapped && (
                <p className="text-xs text-amber-400 mt-2 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Adjustment capped to prevent negative total
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Reason (Required)</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
              placeholder="e.g., Customer loyalty discount, Goodwill adjustment, etc."
              required
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-amber-400 bg-amber-400/10 p-3 rounded-lg border border-amber-400/30">
            <AlertTriangle className="w-4 h-4" />
            <span>This action will be permanently recorded in the audit log.</span>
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
              disabled={loading || !reason.trim() || value <= 0}
              className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
              Apply Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CheckoutManualAdjustmentModal;

