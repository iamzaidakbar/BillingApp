import { useState, useEffect, useMemo } from 'react';
import { RefreshCw, Search, Eye, ArrowUpDown, ArrowUp, ArrowDown, ShoppingBag } from 'lucide-react';
import { minimart } from '../../lib/api';
import { Purchase } from '../../types/minimart';
import showToast from '../../lib/toast';
import { PurchaseDetailModal } from '../../components/minimart/PurchaseDetailModal';

type SortField = 'createdAt' | 'totalAmount';
type SortDirection = 'asc' | 'desc';

export function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchPurchases();
  }, [page, limit, searchQuery]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      const result = await minimart.purchases.getAllPaginated({
        search: searchQuery.trim() || undefined,
        page,
        limit,
      });
      setPurchases(result.data);
      setTotalCount(result.totalCount);
      setTotalPages(result.totalPages);
    } catch (error) {
      console.error('Failed to fetch purchases:', error);
      showToast.error('Failed to load purchases');
    } finally {
      setLoading(false);
    }
  };

  // Client-side sorting (since backend doesn't support sort params yet)
  const sortedPurchases = useMemo(() => {
    return [...purchases].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      if (sortField === 'createdAt') {
        aValue = new Date(a.createdAt).getTime();
        bValue = new Date(b.createdAt).getTime();
      } else if (sortField === 'totalAmount') {
        aValue = a.totalAmount;
        bValue = b.totalAmount;
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });
  }, [purchases, sortField, sortDirection]);


  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleViewDetails = async (purchase: Purchase) => {
    try {
      // Fetch full purchase details
      const fullPurchase = await minimart.purchases.getById(purchase._id);
      setSelectedPurchase(fullPurchase);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Failed to fetch purchase details:', error);
      showToast.error('Failed to load purchase details');
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 ml-1 text-slate-500" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 ml-1 text-emerald-400" />
    ) : (
      <ArrowDown className="w-3 h-3 ml-1 text-emerald-400" />
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Purchases</h1>
          <p className="text-sm text-slate-400 mt-1">Manage all MiniMart purchases</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={fetchPurchases}
            disabled={loading}
            className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, invoice number, or purchase ID..."
            className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
          />
        </div>
      </div>

      {/* Purchases Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-start gap-4">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400">Loading purchases...</p>
          </div>
        </div>
      ) : sortedPurchases.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <ShoppingBag className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No purchases found</p>
            {searchQuery && <p className="text-sm">Try adjusting your search</p>}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">
                    <button
                      onClick={() => handleSort('createdAt')}
                      className="flex items-center hover:text-slate-300 transition-colors"
                    >
                      Purchase ID
                      <SortIcon field="createdAt" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Customer</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Invoice #</th>
                  <th className="text-right px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">
                    <button
                      onClick={() => handleSort('totalAmount')}
                      className="flex items-center justify-end hover:text-slate-300 transition-colors ml-auto"
                    >
                      Total Amount
                      <SortIcon field="totalAmount" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Payment Status</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Payment Method</th>
                  <th className="text-left px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Date</th>
                  <th className="text-center px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedPurchases.map((purchase) => {
                  const customer = typeof purchase.customerId === 'object' ? purchase.customerId : null;

                  return (
                    <tr
                      key={purchase._id}
                      className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-400">{purchase._id.slice(-8)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <p className="font-medium text-white text-sm">{purchase.customerName || 'Unknown'}</p>
                        {customer && (
                          <p className="text-xs text-slate-500">{customer.phone || purchase.customerPhone || ''}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <span className="font-mono text-xs text-slate-300">{purchase.invoiceNumber}</span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-right">
                        <span className="font-semibold text-emerald-400 text-sm">
                          ₹{purchase.totalAmount.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <span className={`inline-flex items-start px-2 py-0.5 rounded text-xs font-medium border ${getPaymentStatusColor(purchase.paymentStatus)}`}>
                          {purchase.paymentStatus.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <span className="text-slate-300 text-sm">{purchase.paymentMethod}</span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <span className="text-slate-300 text-sm">{formatDateTime(purchase.createdAt)}</span>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleViewDetails(purchase)}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Footer */}
          {totalCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-slate-800 bg-slate-900/50">
              <div className="text-sm text-slate-400">
                Showing <span className="font-medium text-white">{(page - 1) * limit + 1}</span> to{' '}
                <span className="font-medium text-white">{Math.min(page * limit, totalCount)}</span> of{' '}
                <span className="font-medium text-white">{totalCount}</span> purchases
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-400">Rows per page:</span>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value));
                      setPage(1);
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
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-slate-400 min-w-[80px] text-center">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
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

      {/* Purchase Details Modal */}
      {showDetailsModal && selectedPurchase && (
        <PurchaseDetailModal
          purchase={selectedPurchase}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedPurchase(null);
          }}
          onUpdate={fetchPurchases}
        />
      )}
    </div>
  );
}

export default PurchasesPage;
