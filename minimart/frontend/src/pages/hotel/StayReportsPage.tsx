import { useState, useEffect } from 'react';
import { Search, FileText, Eye, RefreshCw } from 'lucide-react';
import { hotel } from '../../lib/api';
import { StayReport, InvoiceData } from '../../types/hotel';
import showToast from '../../lib/toast';
import InvoiceModal from '../../components/hotel/InvoiceModal';
import { DatePickerComponent } from '../../components/ui/DatePicker';

export function StayReportsPage() {
  const [reports, setReports] = useState<StayReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  const [filters, setFilters] = useState({
    customerName: '',
    roomNumber: '',
    startDate: '',
    endDate: '',
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });

  const fetchReports = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (filters.customerName) params.customerName = filters.customerName;
      if (filters.roomNumber) params.roomNumber = filters.roomNumber;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const data = await hotel.stayReports.getAll(params);
      setReports(data.reports);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Failed to fetch stay reports:', error);
      showToast.error('Failed to load stay reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [pagination.page, pagination.limit]);

  const handleFilterChange = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyFilters = () => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    fetchReports();
  };

  const handleResetFilters = () => {
    setFilters({
      customerName: '',
      roomNumber: '',
      startDate: '',
      endDate: '',
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleViewDetails = async (report: StayReport) => {
    try {
      setLoadingInvoice(true);
      const invoiceData = await hotel.invoice.get(report.bookingId);
      setSelectedInvoice(invoiceData);
    } catch (error) {
      console.error('Failed to fetch invoice:', error);
      showToast.error('Failed to load invoice details');
    } finally {
      setLoadingInvoice(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Stay Reports</h1>
          <p className="text-sm text-slate-400 mt-1">View all completed guest stays</p>
        </div>
        <button
          onClick={fetchReports}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors disabled:opacity-50 min-h-[44px]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Customer Name</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={filters.customerName}
                onChange={(e) => handleFilterChange('customerName', e.target.value)}
                placeholder="Search by name..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Room Number</label>
            <input
              type="text"
              value={filters.roomNumber}
              onChange={(e) => handleFilterChange('roomNumber', e.target.value)}
              placeholder="e.g., 101"
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            />
          </div>
          <div>
            <DatePickerComponent
              label="Start Date"
                value={filters.startDate}
              onChange={(value) => handleFilterChange('startDate', value)}
              max={filters.endDate || undefined}
              />
          </div>
          <div>
            <DatePickerComponent
              label="End Date"
                value={filters.endDate}
              onChange={(value) => handleFilterChange('endDate', value)}
              min={filters.startDate || undefined}
              />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          <button
            onClick={handleApplyFilters}
            className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
          >
            Apply Filters
          </button>
          <button
            onClick={handleResetFilters}
            className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors min-h-[44px]"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Reports Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400">Loading stay reports...</p>
          </div>
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <FileText className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No stay reports found</p>
            <p className="text-sm">Complete checkouts will appear here</p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Room</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Check-In</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Check-Out</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Nights</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase">Room Total</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase">MiniMart</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase">Grand Total</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {reports.map((report) => (
                  <tr key={report._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-white">{report.customerName}</p>
                        <p className="text-xs text-slate-400">{report.customerPhone}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-white">{report.roomNumber}</span>
                      <span className="text-xs text-slate-400 ml-2 capitalize">({report.roomType})</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-300">{formatDate(report.checkInDate)}</td>
                    <td className="px-4 py-3 text-sm text-slate-300">{formatDate(report.checkOutDate)}</td>
                    <td className="px-4 py-3 text-sm text-white font-medium">{report.numberOfNights}</td>
                    <td className="px-4 py-3 text-sm text-white text-right">{formatPrice(report.roomTotal)}</td>
                    <td className="px-4 py-3 text-sm text-white text-right">{formatPrice(report.miniMartTotal)}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-emerald-400 text-right">
                      {formatPrice(report.grandTotal)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleViewDetails(report)}
                        disabled={loadingInvoice}
                        className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors disabled:opacity-50"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {pagination.total > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-slate-800 bg-slate-900/50">
              <div className="text-sm text-slate-400">
                Showing <span className="font-medium text-white">{(pagination.page - 1) * pagination.limit + 1}</span> to{' '}
                <span className="font-medium text-white">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of{' '}
                <span className="font-medium text-white">{pagination.total}</span> reports
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-400">Rows per page:</span>
                  <select
                    value={pagination.limit}
                    onChange={(e) => {
                      setPagination((prev) => ({
                        ...prev,
                        limit: Number(e.target.value),
                        page: 1,
                      }));
                    }}
                    className="px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                    disabled={pagination.page === 1}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-slate-400 min-w-[80px] text-center">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                    disabled={pagination.page >= pagination.totalPages}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Invoice Modal */}
      {selectedInvoice && (
        <InvoiceModal
          invoiceData={selectedInvoice}
          customerPhone={selectedInvoice.customer.phone}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}

export default StayReportsPage;

