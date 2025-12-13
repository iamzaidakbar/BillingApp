import { useState } from 'react';
import { X, Printer, Download, Send, Loader2, MessageCircle, Mail } from 'lucide-react';
import { InvoiceData } from '../../types/hotel';
import { downloadHotelInvoicePDF } from '../../utils/hotelInvoicePDF';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';

interface InvoiceModalProps {
  invoiceData: InvoiceData | null;
  customerPhone?: string;
  onClose: () => void;
}

export function InvoiceModal({ invoiceData, customerPhone, onClose }: InvoiceModalProps) {
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  if (!invoiceData) {
    return null;
  }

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
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };


  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    try {
      setGeneratingPDF(true);
      const filename = `invoice_${invoiceData.booking.bookingId}.pdf`;
      await downloadHotelInvoicePDF(invoiceData, filename);
      showToast.success('PDF invoice downloaded!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      showToast.error('Failed to download PDF. Please try again.');
    } finally {
      setGeneratingPDF(false);
    }
  };

  const handleSendWhatsApp = async () => {
    try {
      setSendingWhatsApp(true);
      const { waLink } = await hotel.invoice.send(invoiceData.booking.bookingId, 'whatsapp');
      if (waLink) {
        window.open(waLink, '_blank');
        showToast.success('Opening WhatsApp...');
      } else {
        showToast.error('Failed to generate WhatsApp link');
      }
    } catch (error: any) {
      console.error('Error sending via WhatsApp:', error);
      showToast.error(error?.response?.data?.message || 'Failed to send via WhatsApp. Please try again.');
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const handleSendEmail = async () => {
    try {
      setSendingEmail(true);
      await hotel.invoice.send(invoiceData.booking.bookingId, 'email');
      showToast.success('Invoice sent via email successfully!');
    } catch (error: any) {
      console.error('Error sending via email:', error);
      showToast.error(error?.response?.data?.message || 'Failed to send via email. Please try again.');
    } finally {
      setSendingEmail(false);
    }
  };

  // Generate invoice number
  const invoiceNumber = `INV-${invoiceData.booking.bookingId.slice(-8).toUpperCase()}`;
  const invoiceDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const invoiceTime = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 1cm;
          }
          body * {
            visibility: hidden;
          }
          .print-invoice, .print-invoice * {
            visibility: visible;
          }
          .print-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
        <div className="bg-slate-900 rounded-2xl w-full max-w-2xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
            <div>
              <h3 className="text-lg font-semibold text-white">Guest Invoice</h3>
              <p className="text-sm text-slate-400 mt-1">Rumz Residency</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Invoice Content */}
          <div className="flex-1 overflow-y-auto p-4">
            <div
              id="receipt"
              className="bg-white text-slate-900 rounded-xl p-4 sm:p-6 font-mono text-xs sm:text-sm print:bg-white print:rounded-none print:shadow-none print:p-0 print:m-0 print-invoice"
            >
              {/* Store Header */}
              <div className="text-center border-b border-dashed border-slate-300 pb-4 mb-4">
                <h1 className="text-2xl font-bold">Rumz Residency</h1>
                <p className="text-slate-600 text-xs mt-1">Guest Invoice</p>
              </div>

              {/* Invoice Info */}
              <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Invoice #:</span>
                  <span className="font-semibold">{invoiceNumber}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Booking ID:</span>
                  <span className="font-semibold">{invoiceData.booking.bookingId.slice(-8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Date:</span>
                  <span>{invoiceDate}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Time:</span>
                  <span>{invoiceTime}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Guest:</span>
                  <span className="font-semibold">{invoiceData.customer.fullName}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Phone:</span>
                  <span>{invoiceData.customer.phone}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Room:</span>
                  <span className="font-semibold">{invoiceData.room.roomNumber} ({invoiceData.room.type})</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Check-in:</span>
                  <span>{formatDate(invoiceData.booking.checkInDate)}</span>
                </div>
                {invoiceData.booking.checkOutDate && (
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-slate-600">Check-out:</span>
                    <span>{formatDate(invoiceData.booking.checkOutDate)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Nights:</span>
                  <span>{invoiceData.booking.numberOfNights}</span>
                </div>
              </div>

              {/* Items - Room Charges */}
              <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-2">Description</th>
                      <th className="text-center py-2">Qty</th>
                      <th className="text-right py-2">Rate</th>
                      <th className="text-right py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceData.roomCharges.map((charge, index) => (
                      <tr key={index} className="border-b border-slate-100">
                        <td className="py-2 pr-2 max-w-[200px] break-words">
                          Room Stay ({charge.nights} {charge.nights === 1 ? 'night' : 'nights'})
                        </td>
                        <td className="py-2 text-center">{charge.nights}</td>
                        <td className="py-2 text-right">{formatPrice(charge.pricePerNight)}</td>
                        <td className="py-2 text-right font-medium">{formatPrice(charge.total)}</td>
                      </tr>
                    ))}
                    
                    {/* MiniMart Items */}
                    {invoiceData.miniMartCharges.map((charge, chargeIndex) => (
                      charge.items.map((item, itemIndex) => (
                        <tr key={`${chargeIndex}-${itemIndex}`} className="border-b border-slate-100">
                          <td className="py-2 pr-2 max-w-[200px] break-words">{item.name}</td>
                          <td className="py-2 text-center">{item.qty}</td>
                          <td className="py-2 text-right">{formatPrice(item.price)}</td>
                          <td className="py-2 text-right font-medium">{formatPrice(item.total)}</td>
                        </tr>
                      ))
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">Room Total:</span>
                  <span className="font-medium">{formatPrice(invoiceData.totals.roomTotal)}</span>
                </div>
                {invoiceData.totals.miniMartTotal > 0 && (
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">Desi Zaika Total:</span>
                    <span className="font-medium">{formatPrice(invoiceData.totals.miniMartTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold mt-2 pt-2 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span>{formatPrice(invoiceData.totals.grandTotal)}</span>
                </div>
              </div>

              {/* Ledger Summary */}
              {invoiceData.ledger && invoiceData.ledger.entries.length > 0 && (
                <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                  <div className="text-xs font-semibold mb-2 text-slate-700">Payment Summary</div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">Total Charges:</span>
                    <span className="font-medium">{formatPrice(invoiceData.ledger.totalCharges)}</span>
                  </div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">Total Payments:</span>
                    <span className="font-medium text-emerald-600">{formatPrice(invoiceData.ledger.totalPayments)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold mt-2 pt-2 border-t border-slate-200">
                    <span>Balance Due:</span>
                    <span className={invoiceData.ledger.balanceDue <= 0 ? 'text-emerald-600' : 'text-red-600'}>
                      {formatPrice(invoiceData.ledger.balanceDue)}
                    </span>
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="text-center pt-4">
                <p className="text-xs text-slate-600">Thank you for choosing Rumz Residency</p>
                <p className="text-xs text-slate-500 mt-1">Generated by Rumz Residency PMS</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="p-5 border-t border-slate-700 flex flex-wrap gap-3 flex-shrink-0 print:hidden">
            <button
              onClick={handlePrint}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={generatingPDF}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
            >
              {generatingPDF ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              PDF
            </button>
            <button
              onClick={handleSendWhatsApp}
              disabled={sendingWhatsApp}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
            >
              {sendingWhatsApp ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessageCircle className="w-4 h-4" />
              )}
              WhatsApp
            </button>
            <button
              onClick={handleSendEmail}
              disabled={sendingEmail}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
            >
              {sendingEmail ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
              Email
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default InvoiceModal;
