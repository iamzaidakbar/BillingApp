import { useState } from 'react';
import { X, CreditCard, Banknote, Smartphone, DollarSign, User } from 'lucide-react';
import { Basket } from '../types/pos';

type PaymentMethod = 'CASH' | 'CARD' | 'UPI' | 'OTHER';

interface PaymentModalProps {
  basket: Basket;
  onConfirm: (paymentMethod: PaymentMethod, customerName?: string) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const paymentMethods: { id: PaymentMethod; label: string; icon: React.ElementType }[] = [
  { id: 'CASH', label: 'Cash', icon: Banknote },
  { id: 'CARD', label: 'Card', icon: CreditCard },
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'OTHER', label: 'Other', icon: DollarSign },
];

export function PaymentModal({ basket, onConfirm, onCancel, isLoading }: PaymentModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('CASH');
  const [amountReceived, setAmountReceived] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const receivedAmount = parseFloat(amountReceived) || 0;
  const change = receivedAmount > basket.total ? receivedAmount - basket.total : 0;

  const handleConfirm = () => {
    onConfirm(selectedMethod, customerName.trim() || undefined);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <h3 className="text-xl font-semibold text-white">Complete Payment</h3>
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Total Amount */}
          <div className="text-center py-4 bg-slate-800 rounded-xl">
            <p className="text-sm text-slate-400 mb-1">Total Amount</p>
            <p className="text-4xl font-bold text-emerald-400">
              {formatPrice(basket.total)}
            </p>
          </div>

          {/* Customer Name Input */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Customer Name (optional)
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name"
                className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          {/* Payment Method Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-3">
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id)}
                  className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                    selectedMethod === method.id
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <method.icon className="w-5 h-5" />
                  <span className="font-medium">{method.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Cash Amount Received (only for CASH) */}
          {selectedMethod === 'CASH' && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Amount Received (optional)
              </label>
              <input
                type="number"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
                placeholder="Enter amount received"
                min="0"
                step="0.01"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              {change > 0 && (
                <div className="mt-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                  <p className="text-sm text-slate-300">Change to return:</p>
                  <p className="text-2xl font-bold text-emerald-400">
                    {formatPrice(change)}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Order Summary */}
          <div className="bg-slate-800/50 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Items</span>
              <span className="text-white">{basket.items.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Subtotal</span>
              <span className="text-white">{formatPrice(basket.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Tax</span>
              <span className="text-white">{formatPrice(basket.taxTotal)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-slate-700 flex gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex-1 px-4 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                Confirm Payment
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default PaymentModal;
