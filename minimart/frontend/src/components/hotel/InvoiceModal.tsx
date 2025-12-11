import { useState, useEffect } from 'react';
import { X, Printer, Download, Send, Loader2 } from 'lucide-react';
import { InvoiceData } from '../../types/hotel';
import { generateHotelInvoicePDF, downloadHotelInvoicePDF } from '../../utils/hotelInvoicePDF';
import { generateHotelInvoiceWhatsAppUrl } from '../../utils/hotelInvoiceWhatsApp';
import showToast from '../../lib/toast';

interface InvoiceModalProps {
  invoiceData: InvoiceData | null;
  customerPhone?: string;
  onClose: () => void;
}

export function InvoiceModal({ invoiceData, customerPhone, onClose }: InvoiceModalProps) {
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState(customerPhone || '');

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
      year: 'numeric',
      month: 'short',
      day: 'numeric',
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

  const handleSendWhatsApp = () => {
    if (!whatsappPhone.trim()) {
      showToast.error('Please enter a phone number');
      return;
    }

    try {
      const url = generateHotelInvoiceWhatsAppUrl(whatsappPhone, invoiceData);
      window.open(url, '_blank');
      showToast.success('Opening WhatsApp...');
    } catch (error) {
      console.error('Error opening WhatsApp:', error);
      showToast.error('Failed to open WhatsApp. Please try again.');
    }
  };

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
        <div className="bg-slate-900 rounded-2xl w-full max-w-4xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
            <div>
              <h3 className="text-lg font-semibold text-white">Guest Invoice</h3>
              <p className="text-sm text-slate-400">Rumz Residency - Includes Desi Zaika Charges</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Actions */}
          <div className="p-4 border-b border-slate-700 flex flex-wrap gap-3 flex-shrink-0">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors min-h-[44px]"
            >
              <Printer className="w-4 h-4" />
              Print Invoice
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={generatingPDF}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {generatingPDF ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Download PDF
            </button>
            <div className="flex-1 flex items-center gap-2">
              <input
                type="text"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                placeholder="Phone number for WhatsApp"
                className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
              />
              <button
                onClick={handleSendWhatsApp}
                disabled={!whatsappPhone.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
              >
                <Send className="w-4 h-4" />
                Send WhatsApp
              </button>
            </div>
          </div>

          {/* Invoice Content - Scrollable */}
          <div className="flex-1 overflow-y-auto p-6">
            <InvoiceContent invoiceData={invoiceData} formatPrice={formatPrice} formatDate={formatDate} />
          </div>
        </div>
      </div>

      {/* Print View */}
      <div className="hidden print:block print-invoice">
        <InvoiceContent invoiceData={invoiceData} formatPrice={formatPrice} formatDate={formatDate} />
      </div>
    </>
  );
}

function InvoiceContent({
  invoiceData,
  formatPrice,
  formatDate,
}: {
  invoiceData: InvoiceData;
  formatPrice: (price: number) => string;
  formatDate: (dateString: string) => string;
}) {
  return (
    <div className="max-w-4xl mx-auto bg-white p-8 print:p-6">
      {/* Header */}
      <div className="text-center mb-8 print:mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 print:text-2xl">Rumz Residency</h1>
        <h2 className="text-xl text-gray-700 mb-1 print:text-lg">Guest Invoice</h2>
        <p className="text-sm text-gray-500 print:text-xs">Includes MiniMart Purchases from Desi Zaika</p>
      </div>

      {/* Hotel Info */}
      <div className="mb-6 print:mb-4 text-sm text-gray-600">
        <p className="font-semibold">{invoiceData.hotelInfo.name}</p>
        <p>{invoiceData.hotelInfo.address}</p>
        <p>Phone: {invoiceData.hotelInfo.phone}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 print:mb-6 print:grid-cols-2">
        {/* Guest Information */}
        <div className="bg-gray-50 p-4 rounded-lg print:p-3">
          <h3 className="font-semibold text-gray-900 mb-3 print:mb-2">Guest Information</h3>
          <div className="space-y-1 text-sm text-gray-700">
            <p><span className="font-medium">Name:</span> {invoiceData.customer.fullName}</p>
            <p><span className="font-medium">Phone:</span> {invoiceData.customer.phone}</p>
            <p><span className="font-medium">Aadhaar:</span> {invoiceData.customer.adhaarNumber}</p>
            {invoiceData.customer.address && (
              <p><span className="font-medium">Address:</span> {invoiceData.customer.address}</p>
            )}
          </div>
        </div>

        {/* Booking Details */}
        <div className="bg-gray-50 p-4 rounded-lg print:p-3">
          <h3 className="font-semibold text-gray-900 mb-3 print:mb-2">Booking Details</h3>
          <div className="space-y-1 text-sm text-gray-700">
            <p><span className="font-medium">Room:</span> {invoiceData.room.roomNumber} ({invoiceData.room.type})</p>
            <p><span className="font-medium">Check-in:</span> {formatDate(invoiceData.booking.checkInDate)}</p>
            {invoiceData.booking.checkOutDate && (
              <p><span className="font-medium">Check-out:</span> {formatDate(invoiceData.booking.checkOutDate)}</p>
            )}
            <p><span className="font-medium">Nights:</span> {invoiceData.booking.numberOfNights}</p>
            <p><span className="font-medium">Guests:</span> {invoiceData.booking.numberOfGuests}</p>
            {invoiceData.booking.reasonForVisit && (
              <p><span className="font-medium">Purpose:</span> {invoiceData.booking.reasonForVisit}</p>
            )}
          </div>
        </div>
      </div>

      {/* Room Stay Charges */}
      <div className="mb-8 print:mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 print:mb-3 print:text-base">Room Stay Charges (Rumz Residency)</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100 print:bg-gray-200">
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Date</th>
                <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Nights</th>
                <th className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Price/Night</th>
                <th className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoiceData.roomCharges.map((charge, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700 print:px-2 print:py-1 print:text-xs">{formatDate(charge.date)}</td>
                  <td className="border border-gray-300 px-4 py-2 text-center text-sm text-gray-700 print:px-2 print:py-1 print:text-xs">{charge.nights}</td>
                  <td className="border border-gray-300 px-4 py-2 text-right text-sm text-gray-700 print:px-2 print:py-1 print:text-xs">{formatPrice(charge.pricePerNight)}</td>
                  <td className="border border-gray-300 px-4 py-2 text-right text-sm font-medium text-gray-900 print:px-2 print:py-1 print:text-xs">{formatPrice(charge.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MiniMart Charges */}
      {invoiceData.miniMartCharges.length > 0 && (
        <div className="mb-8 print:mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:mb-3 print:text-base">MiniMart Charges (Desi Zaika)</h3>
          {invoiceData.miniMartCharges.map((charge, chargeIndex) => (
            <div key={chargeIndex} className="mb-6 print:mb-4 last:mb-0">
              <div className="bg-gray-50 p-3 mb-3 print:p-2 print:mb-2 rounded">
                <p className="text-sm font-semibold text-gray-900">
                  {formatDate(charge.date)} - {charge.customerName}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 print:bg-gray-200">
                      <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Item</th>
                      <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Qty</th>
                      <th className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Price</th>
                      <th className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {charge.items.map((item, itemIndex) => (
                      <tr key={itemIndex} className="hover:bg-gray-50">
                        <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700 print:px-2 print:py-1 print:text-xs">{item.name}</td>
                        <td className="border border-gray-300 px-4 py-2 text-center text-sm text-gray-700 print:px-2 print:py-1 print:text-xs">{item.qty}</td>
                        <td className="border border-gray-300 px-4 py-2 text-right text-sm text-gray-700 print:px-2 print:py-1 print:text-xs">{formatPrice(item.price)}</td>
                        <td className="border border-gray-300 px-4 py-2 text-right text-sm font-medium text-gray-900 print:px-2 print:py-1 print:text-xs">{formatPrice(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50 print:bg-gray-100">
                      <td colSpan={3} className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">Subtotal</td>
                      <td className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold text-gray-900 print:px-2 print:py-1 print:text-xs">{formatPrice(charge.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Totals */}
      <div className="border-t-2 border-gray-300 pt-6 print:pt-4">
        <div className="max-w-md ml-auto space-y-3 print:space-y-2">
          <div className="flex justify-between text-base print:text-sm">
            <span className="font-semibold text-gray-900">Room Total:</span>
            <span className="text-gray-900">{formatPrice(invoiceData.totals.roomTotal)}</span>
          </div>
          {invoiceData.totals.miniMartTotal > 0 && (
            <div className="flex justify-between text-base print:text-sm">
              <span className="font-semibold text-gray-900">Desi Zaika Total:</span>
              <span className="text-gray-900">{formatPrice(invoiceData.totals.miniMartTotal)}</span>
            </div>
          )}
          <div className="flex justify-between text-xl font-bold text-gray-900 pt-3 border-t-2 border-gray-300 print:text-lg print:pt-2">
            <span>Grand Total:</span>
            <span>{formatPrice(invoiceData.totals.grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 pt-6 border-t border-gray-300 text-center print:mt-6 print:pt-4">
        <p className="text-sm text-gray-600 print:text-xs">Thank you for choosing Rumz Residency</p>
        <p className="text-sm text-gray-600 print:text-xs">MiniMart Services by Desi Zaika</p>
      </div>
    </div>
  );
}

export default InvoiceModal;

