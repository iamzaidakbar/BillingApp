import { useState, useEffect, useMemo } from 'react';
import { RefreshCw, Search, Eye, ShoppingBag } from 'lucide-react';
import { minimart } from '../../lib/api';
import { Purchase } from '../../types/minimart';
import showToast from '../../lib/toast';
import { PurchaseDetailModal } from '../../components/minimart/PurchaseDetailModal';
import { DataTable, Column } from '../../components/ui/DataTable';

export function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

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
    } catch (error) {
      console.error('Failed to fetch purchases:', error);
      showToast.error('Failed to load purchases');
    } finally {
      setLoading(false);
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

  const columns: Column<Purchase>[] = useMemo(() => [
    {
      key: 'purchaseId',
      header: 'Purchase ID',
      accessor: (purchase) => purchase._id.slice(-8),
      render: (purchase) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-slate-400">{purchase._id.slice(-8)}</span>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      accessor: (purchase) => purchase.customerName?.toLowerCase() || '',
      render: (purchase) => {
        const customer = typeof purchase.customerId === 'object' ? purchase.customerId : null;
        return (
          <>
            <p className="font-medium text-white text-sm">{purchase.customerName || 'Unknown'}</p>
            {customer && (
              <p className="text-xs text-slate-500">{customer.phone || purchase.customerPhone || ''}</p>
            )}
          </>
        );
      },
    },
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      accessor: (purchase) => purchase.invoiceNumber,
      render: (purchase) => <span className="font-mono text-xs text-slate-300">{purchase.invoiceNumber}</span>,
    },
    {
      key: 'totalAmount',
      header: 'Total Amount',
      align: 'right',
      accessor: (purchase) => purchase.totalAmount,
      render: (purchase) => (
        <span className="font-semibold text-emerald-400 text-sm">
          ₹{purchase.totalAmount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      accessor: (purchase) => purchase.paymentStatus,
      render: (purchase) => (
        <span className={`inline-flex items-start px-2 py-0.5 rounded text-xs font-medium border ${getPaymentStatusColor(purchase.paymentStatus)}`}>
          {purchase.paymentStatus.toUpperCase()}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Payment Method',
      accessor: (purchase) => purchase.paymentMethod,
      render: (purchase) => <span className="text-slate-300 text-sm">{purchase.paymentMethod}</span>,
    },
    {
      key: 'createdAt',
      header: 'Date',
      accessor: (purchase) => new Date(purchase.createdAt).getTime(),
      render: (purchase) => (
        <span className="text-slate-300 text-sm">{formatDateTime(purchase.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      sortable: false,
      render: (purchase) => (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleViewDetails(purchase);
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ], []);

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
      <DataTable
        data={purchases}
        columns={columns}
        keyExtractor={(purchase) => purchase._id}
        loading={loading}
        emptyMessage={searchQuery ? "No purchases found. Try adjusting your search." : "No purchases found"}
        emptyIcon={<ShoppingBag className="w-12 h-12 mb-4 opacity-50" />}
        pagination={{
          page,
          limit,
          total: totalCount,
          onPageChange: setPage,
          onLimitChange: (limit) => {
            setLimit(limit);
            setPage(1);
          },
        }}
        maxHeight="calc(100vh - 415px)"
      />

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
