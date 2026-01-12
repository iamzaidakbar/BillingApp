import { useState, useEffect } from 'react';
import { X, Download, Printer } from 'lucide-react';
import { Invoice } from '../types/minimart';
import { hotel } from '../lib/api';
import api from '../lib/api';
import { SaleResponse } from '../types/pos';
import { InvoiceData } from '../types/hotel';
import { downloadPDFReceipt } from '../utils/pdfReceipt';
import { downloadHotelInvoicePDF } from '../utils/hotelInvoicePDF';
import showToast from '../lib/toast';
import Loader from './ui/Loader';

interface InvoicePreviewModalProps {
  invoice: Invoice;
  onClose: () => void;
}

export function InvoicePreviewModal({ invoice, onClose }: InvoicePreviewModalProps) {
  const [loading, setLoading] = useState(true);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | SaleResponse | null>(null);
  const [generatingPDF, setGeneratingPDF] = useState(false);

  useEffect(() => {
    const fetchInvoiceData = async () => {
      try {
        setLoading(true);
        if (invoice.type === 'hotel') {
          const data = await hotel.invoice.get(invoice.referenceId);
          setInvoiceData(data);
        } else {
          const response = await api.get<{ success: boolean; data: SaleResponse }>(`/sales/${invoice.referenceId}`);
          setInvoiceData(response.data.data);
        }
      } catch (error) {
        console.error('Failed to fetch invoice data:', error);
        showToast.error('Failed to load invoice details');
      } finally {
        setLoading(false);
      }
    };

    fetchInvoiceData();
  }, [invoice]);

  const handleDownloadPDF = async () => {
    if (!invoiceData) return;

    try {
      setGeneratingPDF(true);
      if (invoice.type === 'hotel') {
        await downloadHotelInvoicePDF(invoiceData as InvoiceData, `invoice_${invoice.invoiceNumber}.pdf`);
      } else {
        await downloadPDFReceipt(invoiceData as SaleResponse, `invoice_${invoice.invoiceNumber}.pdf`);
      }
      showToast.success('PDF downloaded!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      showToast.error('Failed to download PDF');
    } finally {
      setGeneratingPDF(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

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

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
        <div className="bg-slate-900 rounded-2xl w-full max-w-2xl border border-slate-700 shadow-2xl p-12">
          <Loader text="Loading invoice..." />
        </div>
      </div>
    );
  }

  if (!invoiceData) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
        <div className="bg-slate-900 rounded-2xl w-full max-w-2xl border border-slate-700 shadow-2xl p-12">
          <div className="flex flex-col items-center gap-4">
            <p className="text-slate-400">Failed to load invoice data</p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-3xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-white">Invoice Preview</h2>
            <p className="text-sm text-slate-400 mt-1">{invoice.invoiceNumber}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invoice Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="bg-white text-slate-900 rounded-xl p-6 print:bg-white print:rounded-none print:shadow-none">
            {invoice.type === 'hotel' ? (
              // Hotel Invoice Layout
              <HotelInvoiceContent invoice={invoice} invoiceData={invoiceData as InvoiceData} formatPrice={formatPrice} formatDate={formatDate} />
            ) : (
              // MiniMart Invoice Layout
              <MiniMartInvoiceContent invoice={invoice} invoiceData={invoiceData as SaleResponse} formatPrice={formatPrice} formatDate={formatDate} />
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-slate-800 flex gap-3 flex-shrink-0 print:hidden">
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors min-h-[44px]"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={generatingPDF}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
          >
              {generatingPDF ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
              <Download className="w-4 h-4" />
            )}
            Download PDF
          </button>
        </div>
      </div>
    </div>
  );
}

function HotelInvoiceContent({ invoice, invoiceData, formatPrice, formatDate }: { invoice: Invoice; invoiceData: InvoiceData; formatPrice: (n: number) => string; formatDate: (s: string) => string }) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center border-b border-dashed border-slate-300 pb-4">
        <h1 className="text-2xl font-bold">{invoiceData.hotelInfo.name}</h1>
        <p className="text-slate-600 text-sm mt-1">{invoiceData.hotelInfo.address}</p>
        <p className="text-slate-600 text-sm">{invoiceData.hotelInfo.phone}</p>
      </div>

      {/* Invoice Info */}
      <div className="border-b border-dashed border-slate-300 pb-4 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-600">Invoice #:</span>
          <span className="font-semibold">{invoice.invoiceNumber}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-600">Date:</span>
          <span>{formatDate(invoice.createdAt)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-600">Customer:</span>
          <span className="font-semibold">{invoiceData.customer.fullName}</span>
        </div>
        {invoiceData.customer.phone && (
          <div className="flex justify-between">
            <span className="text-slate-600">Phone:</span>
            <span>{invoiceData.customer.phone}</span>
          </div>
        )}
      </div>

      {/* Room Charges */}
      <div className="border-b border-dashed border-slate-300 pb-4">
        <h3 className="font-semibold mb-2">Room Charges</h3>
        <div className="space-y-1 text-sm">
          {invoiceData.totals.discount && invoiceData.totals.discount > 0 ? (
            <>
              <div className="flex justify-between">
                <span>Room {invoiceData.room.roomNumber} ({invoiceData.booking.numberOfNights} nights) - Original:</span>
                <span className="line-through text-slate-500">
                  {formatPrice(invoiceData.totals.roomTotal + invoiceData.totals.discount)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Discount:</span>
                <span className="font-medium">-{formatPrice(invoiceData.totals.discount)}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>Room Total:</span>
                <span>{formatPrice(invoiceData.totals.roomTotal)}</span>
              </div>
            </>
          ) : (
          <div className="flex justify-between">
            <span>Room {invoiceData.room.roomNumber} ({invoiceData.booking.numberOfNights} nights)</span>
            <span>{formatPrice(invoiceData.totals.roomTotal)}</span>
          </div>
          )}
        </div>
      </div>

      {/* MiniMart Charges */}
      {invoiceData.totals.miniMartTotal > 0 && (
        <div className="border-b border-dashed border-slate-300 pb-4">
          <h3 className="font-semibold mb-2">MiniMart Charges</h3>
          <div className="space-y-2 text-sm">
            {invoiceData.miniMartCharges.map((charge, idx) => (
              <div key={idx} className="pl-4 border-l-2 border-slate-200">
                <div className="flex justify-between font-medium">
                  <span>{charge.customerName}</span>
                  <span>{formatPrice(charge.total)}</span>
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {charge.items.map((item, i) => (
                    <div key={i} className="flex justify-between">
                      <span>{item.name} x {item.qty}</span>
                      <span>{formatPrice(item.total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Total */}
      <div className="pt-4 border-t border-slate-300">
        <div className="flex justify-between text-lg font-bold">
          <span>Total Amount:</span>
          <span>{formatPrice(invoiceData.totals.grandTotal)}</span>
        </div>
      </div>
    </div>
  );
}

function MiniMartInvoiceContent({ invoice, invoiceData, formatPrice, formatDate }: { invoice: Invoice; invoiceData: SaleResponse; formatPrice: (n: number) => string; formatDate: (s: string) => string }) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center border-b border-dashed border-slate-300 pb-4">
        <h1 className="text-2xl font-bold">MiniMart</h1>
        <p className="text-slate-600 text-sm mt-1">Thank you for shopping!</p>
      </div>

      {/* Invoice Info */}
      <div className="border-b border-dashed border-slate-300 pb-4 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-600">Invoice #:</span>
          <span className="font-semibold">{invoice.invoiceNumber}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-600">Date:</span>
          <span>{formatDate(invoice.createdAt)}</span>
        </div>
        {invoiceData.customerName && (
          <div className="flex justify-between">
            <span className="text-slate-600">Customer:</span>
            <span className="font-semibold">{invoiceData.customerName}</span>
          </div>
        )}
      </div>

      {/* Items */}
      <div className="border-b border-dashed border-slate-300 pb-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="text-left py-2">Item</th>
              <th className="text-center py-2">Qty</th>
              <th className="text-right py-2">Price</th>
              <th className="text-right py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoiceData.items.map((item, index) => (
              <tr key={index} className="border-b border-slate-100">
                <td className="py-2">{item.name}</td>
                <td className="py-2 text-center">{item.qty}</td>
                <td className="py-2 text-right">{formatPrice(item.unitPrice)}</td>
                <td className="py-2 text-right font-medium">{formatPrice(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="space-y-1 text-sm border-b border-dashed border-slate-300 pb-4">
        <div className="flex justify-between">
          <span className="text-slate-600">Subtotal:</span>
          <span>{formatPrice(invoiceData.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-600">Tax:</span>
          <span>{formatPrice(invoiceData.taxTotal)}</span>
        </div>
        {invoiceData.discount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount:</span>
            <span>-{formatPrice(invoiceData.discount)}</span>
          </div>
        )}
      </div>

      {/* Total */}
      <div className="pt-4 border-t border-slate-300">
        <div className="flex justify-between text-lg font-bold">
          <span>Total Amount:</span>
          <span>{formatPrice(invoiceData.total)}</span>
        </div>
      </div>
    </div>
  );
}

export default InvoicePreviewModal;
