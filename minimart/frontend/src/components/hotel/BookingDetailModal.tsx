import { useState, useEffect } from 'react';
import { X, LogOut, ShoppingCart, User, Bed, IndianRupee, Download, Printer, CreditCard } from 'lucide-react';
import { Booking, TimelineBooking } from '../../types/hotel';
import { hotel } from '../../lib/api';
import { useNavigate } from 'react-router-dom';
import showToast from '../../lib/toast';
import { downloadHotelInvoicePDF, getHotelInvoicePDFAsDataURL } from '../../utils/hotelInvoicePDF';

interface BookingDetailModalProps {
  booking: Booking | null;
  timelineBooking?: TimelineBooking | null;
  onClose: () => void;
  onUpdate?: () => void;
}

interface InvoiceData {
  hotelInfo: {
    name: string;
    address: string;
    phone: string;
  };
  shopInfo: {
    name: string;
    address: string;
    phone: string;
  };
  booking: {
    bookingId: string;
    checkInDate: string;
    checkOutDate: string | null;
    numberOfNights: number;
    reasonForVisit?: string;
    numberOfGuests: number;
  };
  room: {
    roomNumber: string;
    type: string;
    pricePerNight: number;
  };
  customer: {
    fullName: string;
    phone: string;
    adhaarNumber: string;
    address?: string;
  };
  roomCharges: Array<{
    date: string;
    nights: number;
    pricePerNight: number;
    total: number;
  }>;
  miniMartCharges: Array<{
    customerName: string;
    date: string;
    items: Array<{
      name: string;
      qty: number;
      price: number;
      total: number;
    }>;
    total: number;
  }>;
  totals: {
    roomTotal: number;
    miniMartTotal: number;
    grandTotal: number;
  };
}

export function BookingDetailModal({ booking, timelineBooking, onClose, onUpdate }: BookingDetailModalProps) {
  const navigate = useNavigate();
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card'>('cash');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [recordingPayment, setRecordingPayment] = useState(false);
  const [totalPaid, setTotalPaid] = useState(0);

  useEffect(() => {
    if (booking) {
      fetchInvoiceData();
      fetchPayments();
    }
  }, [booking]);

  const fetchPayments = async () => {
    if (!booking) return;
    try {
      const data = await hotel.payments.getByBookingId(booking._id);
      setTotalPaid(data.totalPaid);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    }
  };

  const fetchInvoiceData = async () => {
    if (!booking) return;
    try {
      setLoadingInvoice(true);
      const data = await hotel.bookings.getInvoice(booking._id);
      setInvoiceData(data);
    } catch (error) {
      console.error('Failed to fetch invoice data:', error);
      // Fallback: use booking data directly
      setInvoiceData(null);
    } finally {
      setLoadingInvoice(false);
    }
  };

  if (!booking) return null;

  const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
  const room = typeof booking.roomId === 'object' ? booking.roomId : null;

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateShort = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const maskAadhaar = (aadhaar: string): string => {
    if (!aadhaar || aadhaar.length < 4) return aadhaar;
    return `**** **** ${aadhaar.slice(-4)}`;
  };

  const getStatusBadge = () => {
    if (!timelineBooking) {
      return booking.checkOutDate ? 'completed' : 'active';
    }
    return timelineBooking.status;
  };

  const status = getStatusBadge();
  const isActive = !booking.checkOutDate && (status === 'active' || status === 'upcoming');

  // Calculate totals
  const miniMartTotal = invoiceData?.totals.miniMartTotal || booking.miniMartTotal || 0;
  const roomTotal = invoiceData?.totals.roomTotal || 
    (invoiceData?.booking.numberOfNights || 1) * (room?.pricePerNight || 0);
  const grandTotal = invoiceData?.totals.grandTotal || roomTotal + miniMartTotal;
  const remainingBalance = grandTotal - totalPaid;

  const handleCheckout = () => {
    navigate(`/admin/hotel/checkout?bookingId=${booking._id}`);
    onClose();
  };

  const handlePrint = async () => {
    if (invoiceData) {
      try {
        const dataUrl = await getHotelInvoicePDFAsDataURL(invoiceData);
        const printWindow = window.open();
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head><title>Invoice</title></head>
              <body style="margin:0;">
                <img src="${dataUrl}" style="width:100%;height:auto;" />
              </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.onload = () => {
            printWindow.print();
          };
        }
        showToast.success('Opening print dialog...');
      } catch (error) {
        console.error('Error printing invoice:', error);
        showToast.error('Failed to print invoice');
      }
    } else {
      showToast.error('Invoice data not available');
    }
  };

  const handleDownloadPDF = async () => {
    if (invoiceData) {
      try {
        const filename = `invoice_${booking._id}.pdf`;
        await downloadHotelInvoicePDF(invoiceData, filename);
        showToast.success('PDF downloaded');
      } catch (error) {
        console.error('Error downloading PDF:', error);
        showToast.error('Failed to download PDF');
      }
    } else {
      showToast.error('Invoice data not available');
    }
  };

  const handleRecordPayment = () => {
    setPaymentAmount(remainingBalance > 0 ? remainingBalance : grandTotal);
    setShowPaymentModal(true);
  };

  const handleSubmitPayment = async () => {
    if (!booking) return;
    if (paymentAmount <= 0) {
      showToast.error('Payment amount must be greater than 0');
      return;
    }

    try {
      setRecordingPayment(true);
      const updatedBooking = await hotel.bookings.addPayment(booking._id, {
        amount: paymentAmount,
        method: paymentMethod,
        notes: paymentNotes || undefined,
      });

      showToast.success('Payment recorded successfully');
      setShowPaymentModal(false);
      setPaymentAmount(0);
      setPaymentNotes('');
      
      // Refresh data
      await fetchPayments();
      await fetchInvoiceData();
      if (onUpdate) onUpdate();
      
      // Update local booking state if needed
      if (updatedBooking) {
        // The booking will be refreshed on next open
      }
    } catch (error) {
      console.error('Failed to record payment:', error);
      showToast.error('Failed to record payment');
    } finally {
      setRecordingPayment(false);
    }
  };

  const hasMiniMartCharges = miniMartTotal > 0 || (invoiceData?.miniMartCharges && invoiceData.miniMartCharges.length > 0);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl w-full max-w-4xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
          <div>
            <h3 className="text-xl font-semibold text-white">Booking — Room {room?.roomNumber || 'N/A'}</h3>
            <p className="text-sm text-slate-400 mt-1">
              Guest: {customer?.fullName || 'N/A'} | Booking ID: {booking._id.slice(-8)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded text-xs font-medium ${
                status === 'active'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : status === 'upcoming'
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : status === 'overdue'
                  ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                  : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
              }`}
            >
              {status.toUpperCase()}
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
          {/* Guest Information */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <User className="w-5 h-5 text-emerald-400" />
              <h4 className="font-semibold text-white">Guest Information</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-slate-400 mb-1">Name</p>
                <p className="text-white font-medium">{customer?.fullName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Phone</p>
                <p className="text-white">{customer?.phone || 'N/A'}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Aadhaar</p>
                <p className="text-white">{customer?.adhaarNumber ? maskAadhaar(customer.adhaarNumber) : 'N/A'}</p>
              </div>
              {customer?.address && (
                <div>
                  <p className="text-slate-400 mb-1">Address</p>
                  <p className="text-white">{customer.address}</p>
                </div>
              )}
            </div>
          </div>

          {/* Booking Details */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <Bed className="w-5 h-5 text-blue-400" />
              <h4 className="font-semibold text-white">Booking Details</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-slate-400 mb-1">Room</p>
                <p className="text-white font-medium">
                  {room?.roomNumber || 'N/A'} ({room?.type || 'N/A'})
                </p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Price per Night</p>
                <p className="text-white">{formatPrice(room?.pricePerNight || 0)}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Check-In At</p>
                <p className="text-white">{formatDate(booking.checkInDate)}</p>
              </div>
              {booking.expectedCheckOutAt ? (
                <div>
                  <p className="text-slate-400 mb-1">Expected Check-Out At</p>
                  <p className="text-white">{formatDate(booking.expectedCheckOutAt)}</p>
                </div>
              ) : null}
              {booking.checkOutDate ? (
                <div>
                  <p className="text-slate-400 mb-1">Actual Check-Out At</p>
                  <p className="text-white">{formatDate(booking.checkOutDate)}</p>
                </div>
              ) : null}
              {booking.intendedNights !== undefined && (
                <div>
                  <p className="text-slate-400 mb-1">Intended Nights</p>
                  <p className="text-white">{booking.intendedNights} night{booking.intendedNights !== 1 ? 's' : ''}</p>
                </div>
              )}
              {booking.nightsCharged !== undefined && (
                <div>
                  <p className="text-slate-400 mb-1">Nights Charged So Far</p>
                  <p className="text-white">
                    {booking.nightsCharged} / {booking.intendedNights || 'N/A'} night{booking.nightsCharged !== 1 ? 's' : ''}
                  </p>
                </div>
              )}
              {!booking.intendedNights && (
                <div>
                  <p className="text-slate-400 mb-1">Nights</p>
                  <p className="text-white">
                    {invoiceData?.booking.numberOfNights ||
                      (booking.checkOutDate
                        ? Math.ceil(
                            (new Date(booking.checkOutDate).getTime() - new Date(booking.checkInDate).getTime()) /
                              (1000 * 60 * 60 * 24)
                          )
                        : 1)}
                  </p>
                </div>
              )}
              <div>
                <p className="text-slate-400 mb-1">Guests</p>
                <p className="text-white">{booking.numberOfGuests}</p>
              </div>
              {booking.reasonForVisit && (
                <div className="sm:col-span-2">
                  <p className="text-slate-400 mb-1">Reason for Visit</p>
                  <p className="text-white">{booking.reasonForVisit}</p>
                </div>
              )}
              <div>
                <p className="text-slate-400 mb-1">Payment Status</p>
                <span
                  className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    booking.paymentStatus === 'paid'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : booking.paymentStatus === 'partial'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  {booking.paymentStatus.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Desi Zaika MiniMart Charges */}
          {hasMiniMartCharges && (
            <div className="bg-slate-800/50 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-4">
                <ShoppingCart className="w-5 h-5 text-amber-400" />
                <h4 className="font-semibold text-white">Desi Zaika Purchases</h4>
              </div>
              {loadingInvoice ? (
                <p className="text-slate-400 text-sm">Loading charges...</p>
              ) : invoiceData?.miniMartCharges && invoiceData.miniMartCharges.length > 0 ? (
                <div className="space-y-4">
                  {invoiceData.miniMartCharges.map((charge, idx) => (
                    <div key={idx} className="bg-slate-900/50 rounded-lg p-3 border border-slate-700">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-sm font-medium text-white">{charge.customerName}</p>
                          <p className="text-xs text-slate-400">
                            {formatDateShort(charge.date)}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-emerald-400">
                          {formatPrice(charge.total)}
                        </p>
                      </div>
                      <div className="space-y-1 mt-2">
                        {charge.items.map((item, itemIdx) => (
                          <div key={itemIdx} className="flex items-center justify-between text-xs">
                            <span className="text-slate-300">
                              {item.name} × {item.qty}
                            </span>
                            <span className="text-slate-400">{formatPrice(item.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-700">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-300">Desi Zaika Subtotal</span>
                      <span className="text-lg font-semibold text-emerald-400">
                        {formatPrice(miniMartTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-slate-400 text-sm">No mini-mart purchases</p>
              )}
            </div>
          )}

          {/* Invoice Summary & Totals */}
          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <IndianRupee className="w-5 h-5 text-amber-400" />
              <h4 className="font-semibold text-white">Invoice Summary</h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Room Total</span>
                <span className="text-white font-medium">
                  {formatPrice(
                    invoiceData?.totals.roomTotal ||
                      (invoiceData?.booking.numberOfNights || 1) * (room?.pricePerNight || 0)
                  )}
                </span>
              </div>
              {hasMiniMartCharges && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Desi Zaika Total</span>
                  <span className="text-white">{formatPrice(miniMartTotal)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-700 flex justify-between">
                <span className="text-white font-semibold">Grand Total</span>
                <span className="text-white font-bold text-lg">
                  {formatPrice(
                    invoiceData?.totals.grandTotal ||
                      booking.totalAmount ||
                      (invoiceData?.totals.roomTotal || (invoiceData?.booking.numberOfNights || 1) * (room?.pricePerNight || 0)) +
                        miniMartTotal
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Ledger */}
        {booking.ledger && booking.ledger.length > 0 && (
          <div className="bg-slate-800/50 p-4 border border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <CreditCard className="w-5 h-5 text-purple-400" />
              <h4 className="font-semibold text-white">Payment Ledger</h4>
            </div>
            <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-900">
                  <tr className="border-b border-slate-700">
                    <th className="text-left px-3 py-2 text-slate-400 font-medium text-xs">Date</th>
                    <th className="text-left px-3 py-2 text-slate-400 font-medium text-xs">Type</th>
                    <th className="text-left px-3 py-2 text-slate-400 font-medium text-xs">Description</th>
                    <th className="text-right px-3 py-2 text-slate-400 font-medium text-xs">Amount</th>
                    <th className="text-right px-3 py-2 text-slate-400 font-medium text-xs">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.ledger.map((entry, idx) => (
                    <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-slate-300 text-xs">
                        {new Date(entry.date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                            entry.type === 'charge'
                              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              : entry.type === 'payment'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-red-500/20 text-red-400 border border-red-500/30'
                          }`}
                        >
                          {entry.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-300 text-xs">{entry.description}</td>
                      <td className="px-3 py-2 text-right">
                        <span
                          className={`text-xs font-medium ${
                            entry.amount >= 0 ? 'text-blue-400' : 'text-emerald-400'
                          }`}
                        >
                          {entry.amount >= 0 ? '+' : ''}
                          {formatPrice(Math.abs(entry.amount))}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span className="text-xs text-slate-300 font-medium">
                          {formatPrice(entry.balanceAfter)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Ledger Summary */}
            <div className="mt-4 pt-4 border-t border-slate-700 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Total Charges</span>
                <span className="text-blue-400 font-medium">
                  {formatPrice(
                    booking.ledger
                      .filter((e) => e.type === 'charge')
                      .reduce((sum, e) => sum + Math.abs(e.amount), 0)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Total Payments</span>
                <span className="text-emerald-400 font-medium">
                  {formatPrice(
                    booking.ledger
                      .filter((e) => e.type === 'payment')
                      .reduce((sum, e) => sum + Math.abs(e.amount), 0)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-slate-700">
                <span className="text-slate-300 font-semibold">Balance Due</span>
                <span
                  className={`font-bold ${
                    remainingBalance <= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {formatPrice(remainingBalance)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Payment Summary */}
        {totalPaid > 0 && (
          <div className="bg-slate-800/50 p-4 border border-slate-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-300">Total Paid</span>
              <span className="text-lg font-semibold text-emerald-400">{formatPrice(totalPaid)}</span>
            </div>
            {remainingBalance > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">Remaining Balance</span>
                <span className="text-sm font-medium text-amber-400">{formatPrice(remainingBalance)}</span>
              </div>
            )}
            {remainingBalance <= 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">Status</span>
                <span className="text-sm font-medium text-emerald-400">Fully Paid</span>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="p-5 border-t border-slate-700 flex flex-col sm:flex-row gap-3 flex-shrink-0">
          {isActive && (
            <>
              <button
                onClick={handleRecordPayment}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
              >
                <CreditCard className="w-4 h-4" />
                Record Payment
              </button>
              <button
                onClick={handleCheckout}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
              >
                <LogOut className="w-4 h-4" />
                Checkout
              </button>
            </>
          )}
          <button
            onClick={handlePrint}
            disabled={!invoiceData}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={!invoiceData}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            PDF
          </button>
          <button
            onClick={onClose}
            className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors min-h-[44px]"
          >
            Close
          </button>
        </div>
      </div>

      {/* Record Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-700">
              <h3 className="text-lg font-semibold text-white">Record Payment</h3>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Amount to Pay
                </label>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Remaining balance: {formatPrice(remainingBalance)}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'upi' | 'card')}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                  rows={3}
                  placeholder="Add any notes about this payment..."
                />
              </div>
            </div>

            <div className="p-5 border-t border-slate-700 flex gap-3">
              <button
                onClick={handleSubmitPayment}
                disabled={recordingPayment || paymentAmount <= 0}
                className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
              >
                {recordingPayment ? 'Recording...' : 'Record Payment'}
              </button>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors min-h-[44px]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingDetailModal;
