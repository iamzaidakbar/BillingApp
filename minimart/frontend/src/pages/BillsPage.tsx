import { useState, useEffect, useCallback } from 'react';
import { Receipt, Eye, Calendar, User, Search, RefreshCw } from 'lucide-react';
import api from '../lib/api';
import { SaleResponse } from '../types/pos';
import { Loader } from '../components/ui/Loader';

interface BillsResponse {
  success: boolean;
  data: SaleResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function BillsPage() {
  const [bills, setBills] = useState<SaleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBill, setSelectedBill] = useState<SaleResponse | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchBills = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<BillsResponse>('/sales', {
        params: { page, limit: 20 },
      });
      if (response.data.success) {
        setBills(response.data.data);
        setTotalPages(response.data.pagination.totalPages);
      }
    } catch (err) {
      setError('Failed to fetch bills');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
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

  const filteredBills = bills.filter((bill) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      bill.invoiceNumber.toLowerCase().includes(query) ||
      (bill.customerName && bill.customerName.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Bills</h1>
          <p className="text-slate-400 mt-1">View and manage all sales bills</p>
        </div>
        <button
          onClick={fetchBills}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by invoice number or customer name..."
          className="w-full pl-12 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        />
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader size="sm" />
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredBills.length === 0 && (
        <div className="text-center py-12">
          <Receipt className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-400 mb-2">No bills found</h3>
          <p className="text-slate-500">
            {searchQuery ? 'Try a different search term' : 'Bills will appear here after sales are made'}
          </p>
        </div>
      )}

      {/* Bills Table */}
      {!loading && filteredBills.length > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Invoice #
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredBills.map((bill) => (
                  <tr key={bill._id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="font-mono text-sm text-white">{bill.invoiceNumber}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {bill.customerName ? (
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-500" />
                          <span className="text-white">{bill.customerName}</span>
                        </div>
                      ) : (
                        <span className="text-slate-500 italic">Walk-in</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span>{formatDate(bill.createdAt)}</span>
                        <span className="text-slate-500">{formatTime(bill.createdAt)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 text-slate-300">
                        {bill.paymentMethod}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <span className="font-semibold text-emerald-400">{formatPrice(bill.total)}</span>
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <button
                        onClick={() => setSelectedBill(bill)}
                        className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                        title="View receipt"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Receipt Modal */}
      {selectedBill && (
        <ReceiptModal bill={selectedBill} onClose={() => setSelectedBill(null)} />
      )}
    </div>
  );
}

// Receipt Modal Component
function ReceiptModal({ bill, onClose }: { bill: SaleResponse; onClose: () => void }) {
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

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{marginTop: '0'}}>
      <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-700 print:hidden">
          <h3 className="text-lg font-semibold text-white">Receipt</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Receipt Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div
            id="receipt"
            className="bg-white text-slate-900 rounded-xl p-6 font-mono text-sm print:bg-white print:rounded-none print:shadow-none print:p-0 print:m-0"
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
                <span className="font-semibold">{bill.invoiceNumber}</span>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span className="text-slate-600">Date:</span>
                <span>{formatDate(bill.createdAt)}</span>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span className="text-slate-600">Time:</span>
                <span>{formatTime(bill.createdAt)}</span>
              </div>
              {bill.customerName && (
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-slate-600">Customer:</span>
                  <span className="font-semibold">{bill.customerName}</span>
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
                  {bill.items.map((item, index) => (
                    <tr key={index} className="border-b border-slate-100">
                      <td className="py-2 pr-2 max-w-[120px] truncate">{item.name}</td>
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
                <span>{formatPrice(bill.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Tax:</span>
                <span>{formatPrice(bill.taxTotal)}</span>
              </div>
              {bill.discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount:</span>
                  <span>-{formatPrice(bill.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold pt-2 border-t border-slate-300 mt-2">
                <span>TOTAL:</span>
                <span>{formatPrice(bill.total)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="mt-4 pt-4 border-t border-dashed border-slate-300 text-center">
              <p className="text-xs text-slate-600">
                Paid by: <span className="font-semibold">{bill.paymentMethod}</span>
              </p>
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

        {/* Actions */}
        <div className="p-4 border-t border-slate-700 flex gap-3 print:hidden">
          <button
            onClick={handlePrint}
            className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            🖨️ Print
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default BillsPage;

