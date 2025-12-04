import { useState } from 'react';
import { Printer, X, CheckCircle, Banknote, CreditCard, Smartphone, DollarSign, MessageCircle, FileText } from 'lucide-react';
import { SaleResponse } from '../types/pos';
import SendWhatsAppModal from '../components/SendWhatsAppModal';
import { downloadPDFReceipt } from '../utils/pdfReceipt';
import showToast from '../lib/toast';

interface ReceiptProps {
  sale: SaleResponse;
  onClose: () => void;
  onNewSale: () => void;
}

const paymentIcons: Record<string, React.ElementType> = {
  CASH: Banknote,
  CARD: CreditCard,
  UPI: Smartphone,
  OTHER: DollarSign,
};

export function Receipt({ sale, onClose, onNewSale }: ReceiptProps) {
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [downloadingPDF, setDownloadingPDF] = useState(false);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsApp = () => {
    setShowWhatsAppModal(true);
  };

  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    try {
      await downloadPDFReceipt(sale, `receipt-${sale.invoiceNumber}.pdf`);
      showToast.success('PDF receipt downloaded!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      showToast.error('Failed to download PDF. Please try again.');
    } finally {
      setDownloadingPDF(false);
    }
  };

  const hasMultiplePayments = sale.payments && sale.payments.length > 1;
  const changeAmount = sale.change && sale.change > 0 ? sale.change : 0;

  return (
    <>
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
        <div className="bg-slate-900 rounded-2xl w-full max-w-[350px] sm:max-w-md border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col mx-auto">
          {/* Header (hidden in print) */}
          <div className="flex items-center justify-between p-6 border-b border-slate-700 print:hidden">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Sale Complete!</h3>
                <p className="text-sm text-slate-400">Receipt ready</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Receipt Content */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4">
            <div
              id="receipt"
              className="bg-white text-slate-900 rounded-xl p-4 sm:p-6 font-mono text-xs sm:text-sm print:bg-white print:rounded-none print:shadow-none print:p-0 print:m-0"
            >
              {/* Store Header */}
              <div className="text-center border-b border-dashed border-slate-300 pb-4 mb-4">
                <h1 className="text-2xl font-bold">MiniMart</h1>
                <p className="text-slate-600 text-xs mt-1">Thank you for shopping!</p>
              </div>

              {/* Invoice Info */}
              <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Invoice #:</span>
                  <span className="font-semibold">{sale.invoiceNumber}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Date:</span>
                  <span>{formatDate(sale.createdAt)}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Time:</span>
                  <span>{formatTime(sale.createdAt)}</span>
                </div>
                {sale.customerName && (
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-slate-600">Customer:</span>
                    <span className="font-semibold">{sale.customerName}</span>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-2">Item</th>
                      <th className="text-center py-2">Qty</th>
                      <th className="text-right py-2">Price</th>
                      <th className="text-right py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sale.items.map((item, index) => (
                      <tr key={index} className="border-b border-slate-100">
                        <td className="py-2 pr-2 max-w-[120px] break-words">{item.name}</td>
                        <td className="py-2 text-center">{item.qty}</td>
                        <td className="py-2 text-right">{formatPrice(item.unitPrice)}</td>
                        <td className="py-2 text-right font-medium">{formatPrice(item.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal:</span>
                  <span>{formatPrice(sale.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Tax:</span>
                  <span>{formatPrice(sale.taxTotal)}</span>
                </div>
                {sale.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount:</span>
                    <span>-{formatPrice(sale.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold pt-2 border-t border-slate-300 mt-2">
                  <span>TOTAL:</span>
                  <span>{formatPrice(sale.total)}</span>
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className="mt-4 pt-4 border-t border-dashed border-slate-300">
                <p className="text-xs font-semibold text-slate-700 mb-2">Payment Details</p>
                {hasMultiplePayments ? (
                  <div className="space-y-1">
                    {sale.payments?.map((payment, index) => {
                      const PayIcon = paymentIcons[payment.method] || DollarSign;
                      return (
                        <div key={index} className="flex justify-between text-xs">
                          <span className="text-slate-600 flex items-center gap-1">
                            <PayIcon className="w-3 h-3" />
                            {payment.method}
                            {payment.reference && (
                              <span className="text-slate-400">({payment.reference})</span>
                            )}
                          </span>
                          <span>{formatPrice(payment.amount)}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">Paid by:</span>
                    <span className="font-semibold">{sale.paymentMethod}</span>
                  </div>
                )}
                
                {changeAmount > 0 && (
                  <div className="flex justify-between text-xs mt-2 pt-2 border-t border-slate-200">
                    <span className="text-emerald-600 font-semibold">Change:</span>
                    <span className="text-emerald-600 font-bold">{formatPrice(changeAmount)}</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-6 text-center text-xs text-slate-500">
                <p>━━━━━━━━━━━━━━━━━━━━━━━━</p>
                <p className="mt-2">Thank you for your purchase!</p>
                <p>Visit again soon</p>
                <p className="mt-2">━━━━━━━━━━━━━━━━━━━━━━━━</p>
              </div>
            </div>
          </div>

          {/* Actions (hidden in print) */}
          <div className="p-3 sm:p-4 border-t border-slate-700 flex flex-col gap-2 sm:gap-3 print:hidden">
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                onClick={handlePrint}
                className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[44px] text-sm sm:text-base"
              >
                <Printer className="w-4 h-4 sm:w-5 sm:h-5" />
                Print Receipt
              </button>
              <button
                onClick={handleDownloadPDF}
                disabled={downloadingPDF}
                className="flex-1 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 min-h-[44px] text-sm sm:text-base"
              >
                {downloadingPDF ? (
                  <>
                    <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                    Download PDF
                  </>
                )}
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                onClick={handleWhatsApp}
                className="flex-1 px-4 py-3 bg-green-500 hover:bg-green-600 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[44px] text-sm sm:text-base"
              >
                <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                WhatsApp
              </button>
              <button
                onClick={onNewSale}
                className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors min-h-[44px] text-sm sm:text-base"
              >
                New Sale
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* WhatsApp Modal */}
      {showWhatsAppModal && (
        <SendWhatsAppModal
          sale={sale}
          onClose={() => setShowWhatsAppModal(false)}
        />
      )}
    </>
  );
}

export default Receipt;
