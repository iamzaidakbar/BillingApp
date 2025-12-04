import { useState, FormEvent } from 'react';
import { X, Send, Phone, User } from 'lucide-react';
import { SaleResponse } from '../types/pos';
import { buildWhatsAppInvoiceMessage, validatePhoneNumber, generateWhatsAppUrl } from '../utils/whatsapp';
import showToast from '../lib/toast';

interface SendWhatsAppModalProps {
  sale: SaleResponse;
  onClose: () => void;
}

export function SendWhatsAppModal({ sale, onClose }: SendWhatsAppModalProps) {
  const [customerName, setCustomerName] = useState(sale.customerName || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Validation
    if (!phoneNumber.trim()) {
      showToast.error('Phone number is required');
      return;
    }

    // Validate phone number
    if (!validatePhoneNumber(phoneNumber)) {
      showToast.error('Please enter a valid phone number (minimum 10 digits)');
      return;
    }

    setLoading(true);

    try {
      // Build invoice message
      const message = buildWhatsAppInvoiceMessage(
        sale,
        customerName.trim() || undefined
      );

      // Generate WhatsApp URL
      const whatsappUrl = generateWhatsAppUrl(phoneNumber, message);

      // Open WhatsApp
      window.open(whatsappUrl, '_blank');

      showToast.success('Opening WhatsApp...');
      
      // Close modal after a short delay
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
      showToast.error('Failed to open WhatsApp. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
              <Send className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Send via WhatsApp</h3>
              <p className="text-xs text-slate-400">Share invoice with customer</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Customer Name (Optional) */}
          <div>
            <label htmlFor="customerName" className="block text-sm font-medium text-slate-300 mb-2">
              Customer Name <span className="text-slate-500">(optional)</span>
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                id="customerName"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name"
                className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50"
                disabled={loading}
              />
            </div>
          </div>

          {/* Phone Number (Required) */}
          <div>
            <label htmlFor="phoneNumber" className="block text-sm font-medium text-slate-300 mb-2">
              Phone Number <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                id="phoneNumber"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter phone number (e.g., 9876543210)"
                className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50"
                disabled={loading}
                autoFocus
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Enter 10-digit phone number (country code will be added automatically)
            </p>
          </div>

          {/* Invoice Preview */}
          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
            <p className="text-xs font-medium text-slate-400 mb-2">Invoice Preview</p>
            <div className="text-xs text-slate-300 space-y-1">
              <p>Invoice: {sale.invoiceNumber}</p>
              <p>Items: {sale.items.length} item(s)</p>
              <p>Total: ₹{sale.total.toFixed(2)}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !phoneNumber.trim()}
              className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Opening...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Send via WhatsApp
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SendWhatsAppModal;

