import { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface ManualOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  fieldName: string;
  oldValue: string | number;
  newValue?: string | number;
  onNewValueChange?: (value: string | number) => void;
  valueType?: 'text' | 'number' | 'select';
  selectOptions?: { value: string; label: string }[];
  title?: string;
}

export function ManualOverrideModal({
  isOpen,
  onClose,
  onConfirm,
  fieldName,
  oldValue,
  newValue: controlledNewValue,
  onNewValueChange,
  valueType = 'text',
  selectOptions,
  title = 'Manual Override (Admin Only)',
}: ManualOverrideModalProps) {
  const [internalNewValue, setInternalNewValue] = useState<string | number>('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const newValue = controlledNewValue !== undefined ? controlledNewValue : internalNewValue;
  const setNewValue = onNewValueChange || setInternalNewValue;

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (!reason.trim() || reason.trim().length < 5) {
      setError('Reason must be at least 5 characters');
      return;
    }

    if (valueType !== 'select' && (!newValue || newValue === '')) {
      setError('New value is required');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onConfirm(reason.trim());
      // Reset form
      setReason('');
      setNewValue('');
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to perform override');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setReason('');
    setNewValue('');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{title}</h2>
              <p className="text-sm text-slate-400">This action will be permanently logged</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Field Info */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Field being overridden:
            </label>
            <p className="text-white font-medium">{fieldName}</p>
          </div>

          {/* Old Value */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Old Value:</label>
            <div className="px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white">
              {typeof oldValue === 'number' ? `₹${oldValue.toLocaleString()}` : oldValue}
            </div>
          </div>

          {/* New Value */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">New Value:</label>
            {valueType === 'select' ? (
              <select
                value={newValue as string}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="">Select...</option>
                {selectOptions?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : valueType === 'number' ? (
              <input
                type="number"
                value={newValue as number}
                onChange={(e) => setNewValue(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                placeholder="Enter new amount"
                min="0"
                step="0.01"
              />
            ) : (
              <input
                type="text"
                value={newValue as string}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                placeholder="Enter new value"
              />
            )}
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Reason (Required):
            </label>
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              rows={3}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 resize-none"
              placeholder="Explain why this override is necessary (minimum 5 characters)"
              required
            />
            {reason.length > 0 && reason.length < 5 && (
              <p className="mt-1 text-xs text-amber-400">
                {5 - reason.length} more characters required
              </p>
            )}
          </div>

          {/* Warning */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-300">
              This action will be permanently logged in the audit trail and cannot be undone.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={submitting || !reason.trim() || reason.trim().length < 5 || (!newValue && valueType !== 'select')}
              className="flex-1 px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                'Confirm Override'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManualOverrideModal;

