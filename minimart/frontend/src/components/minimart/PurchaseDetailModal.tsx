import { useState } from 'react';
import { X, Download, Printer, User, ShoppingBag, CreditCard } from 'lucide-react';
import { Purchase } from '../../types/minimart';
import { downloadPDFReceipt } from '../../utils/pdfReceipt';
import showToast from '../../lib/toast';

interface PurchaseDetailModalProps {
  purchase: Purchase | null;
  onClose: () => void;
  onUpdate?: () => void; // Reserved for future use
}

export function PurchaseDetailModal({ purchase, onClose }: PurchaseDetailModalProps) {
  const [loadingPDF, setLoadingPDF] = useState(false);

  if (!purchase) return null;

  const sale = typeof purchase.saleId === 'object' ? purchase.saleId : null;
  const customer = typeof purchase.customerId === 'object' ? purchase.customerId : null;

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'partial':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'unpaid':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const handlePrint = async () => {
    if (!sale) {
      showToast.error('Sale data not available');
      return;
    }

    try {
      setLoadingPDF(true);
      const saleId = typeof purchase.saleId === 'string' ? purchase.saleId : purchase.saleId._id;
      const receiptData = {
        _id: saleId,
        invoiceNumber: purchase.invoiceNumber,
        customerName: purchase.customerName,
        items: sale.items || [],
        subtotal: sale.subtotal || 0,
        taxTotal: sale.taxTotal || 0,
        discount: sale.discount || 0,
        total: purchase.totalAmount,
        paymentMethod: purchase.paymentMethod,
        payments: (sale.payments || []).map(p => ({
          method: p.method as 'CASH' | 'UPI' | 'CARD' | 'OTHER',
          amount: p.amount,
          reference: p.reference,
        })),
        createdAt: purchase.createdAt,
      };

      // Download PDF and open print dialog
      await downloadPDFReceipt(receiptData, `receipt_${purchase.invoiceNumber}.pdf`);
      showToast.success('Receipt downloaded. You can print it from the downloaded file.');
    } catch (error) {
      console.error('Error printing receipt:', error);
      showToast.error('Failed to print receipt');
    } finally {
      setLoadingPDF(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!sale) {
      showToast.error('Sale data not available');
      return;
    }

    try {
      setLoadingPDF(true);
      const saleId = typeof purchase.saleId === 'string' ? purchase.saleId : purchase.saleId._id;
      const receiptData = {
        _id: saleId,
        invoiceNumber: purchase.invoiceNumber,
        customerName: purchase.customerName,
        items: sale.items || [],
        subtotal: sale.subtotal || 0,
        taxTotal: sale.taxTotal || 0,
        discount: sale.discount || 0,
        total: purchase.totalAmount,
        paymentMethod: purchase.paymentMethod,
        payments: (sale.payments || []).map(p => ({
          method: p.method as 'CASH' | 'UPI' | 'CARD' | 'OTHER',
          amount: p.amount,
          reference: p.reference,
        })),
        createdAt: purchase.createdAt,
      };

      await downloadPDFReceipt(receiptData, `receipt_${purchase.invoiceNumber}.pdf`);
      showToast.success('PDF downloaded');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      showToast.error('Failed to download PDF');
    } finally {
      setLoadingPDF(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-4xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
          <div>
            <h3 className="text-xl font-semibold text-white">Purchase Details</h3>
            <p className="text-sm text-slate-400 mt-1">
              Invoice: {purchase.invoiceNumber} | Purchase ID: {purchase._id.slice(-8)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded text-xs font-medium border ${getPaymentStatusColor(purchase.paymentStatus)}`}
            >
              {purchase.paymentStatus.toUpperCase()}
            </span>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Customer Information */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <User className="w-5 h-5 text-emerald-400" />
              <h4 className="font-semibold text-white">Customer Information</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-slate-400 mb-1">Name</p>
                <p className="text-white font-medium">{purchase.customerName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Phone</p>
                <p className="text-white">{customer?.phone || purchase.customerPhone || 'N/A'}</p>
              </div>
              {customer?.email && (
                <div>
                  <p className="text-slate-400 mb-1">Email</p>
                  <p className="text-white">{customer.email}</p>
                </div>
              )}
              {customer?.address && (
                <div>
                  <p className="text-slate-400 mb-1">Address</p>
                  <p className="text-white">{customer.address}</p>
                </div>
              )}
            </div>
          </div>

          {/* Purchase Information */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
              <h4 className="font-semibold text-white">Purchase Information</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-slate-400 mb-1">Invoice Number</p>
                <p className="text-white font-mono">{purchase.invoiceNumber}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Date</p>
                <p className="text-white">{formatDate(purchase.createdAt)}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Payment Method</p>
                <p className="text-white">{purchase.paymentMethod}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Payment Status</p>
                <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${getPaymentStatusColor(purchase.paymentStatus)}`}>
                  {purchase.paymentStatus.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Items */}
          {sale && sale.items && sale.items.length > 0 && (
            <div className="bg-slate-800/50 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-4">
                <ShoppingBag className="w-5 h-5 text-emerald-400" />
                <h4 className="font-semibold text-white">Items</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left py-2 px-3 text-slate-400 font-medium">Item</th>
                      <th className="text-right py-2 px-3 text-slate-400 font-medium">Qty</th>
                      <th className="text-right py-2 px-3 text-slate-400 font-medium">Price</th>
                      <th className="text-right py-2 px-3 text-slate-400 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sale.items.map((item, index) => (
                      <tr key={index} className="border-b border-slate-700/50">
                        <td className="py-2 px-3 text-white">{item.name}</td>
                        <td className="py-2 px-3 text-right text-slate-300">{item.qty}</td>
                        <td className="py-2 px-3 text-right text-slate-300">{formatPrice(item.unitPrice)}</td>
                        <td className="py-2 px-3 text-right text-white font-medium">{formatPrice(item.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Payment Details */}
          {sale && sale.payments && sale.payments.length > 0 && (
            <div className="bg-slate-800/50 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-4">
                <CreditCard className="w-5 h-5 text-emerald-400" />
                <h4 className="font-semibold text-white">Payment Details</h4>
              </div>
              <div className="space-y-2">
                {sale.payments.map((payment, index) => (
                  <div key={index} className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
                    <div>
                      <p className="text-white font-medium">{payment.method}</p>
                      {payment.reference && (
                        <p className="text-xs text-slate-400">Ref: {payment.reference}</p>
                      )}
                    </div>
                    <p className="text-emerald-400 font-semibold">{formatPrice(payment.amount)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Totals */}
          {sale && (
            <div className="bg-slate-800/50 rounded-xl p-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Subtotal</span>
                  <span className="text-white">{formatPrice(sale.subtotal || 0)}</span>
                </div>
                {sale.taxTotal > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Tax</span>
                    <span className="text-white">{formatPrice(sale.taxTotal)}</span>
                  </div>
                )}
                {sale.discount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Discount</span>
                    <span className="text-red-400">-{formatPrice(sale.discount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-slate-700">
                  <span className="text-lg font-semibold text-white">Total</span>
                  <span className="text-lg font-bold text-emerald-400">{formatPrice(purchase.totalAmount)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-700 flex-shrink-0">
          <button
            onClick={handlePrint}
            disabled={loadingPDF || !sale}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={loadingPDF || !sale}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            {loadingPDF ? 'Downloading...' : 'Download PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}
