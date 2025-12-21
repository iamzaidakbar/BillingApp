import { useState, useEffect, useMemo } from 'react';
import { FileText, Download, Eye, RefreshCw, Search } from 'lucide-react';
import { invoices, hotel } from '../lib/api';
import api from '../lib/api';
import { Invoice } from '../types/minimart';
import { SaleResponse } from '../types/pos';
import showToast from '../lib/toast';
import InvoicePreviewModal from '../components/InvoicePreviewModal';
import { DataTable, Column } from '../components/ui/DataTable';
import { FilterSection, FilterField, ActiveFilters } from '../components/ui/FilterSection';

export function InvoicesPage() {
  const [invoicesList, setInvoicesList] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'hotel' | 'minimart'>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const result = await invoices.listPaginated({
        search: searchQuery.trim() || undefined,
        type: typeFilter !== 'all' ? typeFilter : undefined,
        page,
        limit,
      });
      setInvoicesList(result.data);
      setTotalCount(result.totalCount);
    } catch (error) {
      console.error('Failed to fetch invoices:', error);
      showToast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [page, limit, searchQuery, typeFilter]);

  // Reset to page 1 when filter or search changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery, typeFilter]);


  const handleViewInvoice = async (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setShowPreview(true);
  };

  const handleDownloadPDF = async (invoice: Invoice) => {
    try {
      if (invoice.type === 'hotel') {
        // For hotel invoices, use the booking invoice endpoint
        const invoiceData = await hotel.invoice.get(invoice.referenceId);
        const { downloadHotelInvoicePDF } = await import('../utils/hotelInvoicePDF');
        await downloadHotelInvoicePDF(invoiceData, `invoice_${invoice.invoiceNumber}.pdf`);
        showToast.success('PDF downloaded!');
      } else {
        // For MiniMart invoices, use the sale receipt endpoint
        const response = await api.get<{ success: boolean; data: SaleResponse }>(`/sales/${invoice.referenceId}`);
        const sale = response.data.data;
        const { downloadPDFReceipt } = await import('../utils/pdfReceipt');
        await downloadPDFReceipt(sale, `invoice_${invoice.invoiceNumber}.pdf`);
        showToast.success('PDF downloaded!');
      }
    } catch (error) {
      console.error('Error downloading PDF:', error);
      showToast.error('Failed to download PDF');
    }
  };

  const handleOpenWhatsApp = (phone?: string) => {
    if (!phone || phone.startsWith('TEMP-')) {
      showToast.error('Valid phone number required for WhatsApp');
      return;
    }
    const cleanedPhone = phone.replace(/[^0-9]/g, '');
    const countryCode = cleanedPhone.startsWith('91') ? '' : '91';
    const waLink = `https://wa.me/${countryCode}${cleanedPhone}`;
    window.open(waLink, '_blank');
  };

  const columns: Column<Invoice>[] = useMemo(() => [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      accessor: (invoice) => invoice.invoiceNumber,
      render: (invoice) => <span className="text-white font-mono text-sm">{invoice.invoiceNumber}</span>,
    },
    {
      key: 'type',
      header: 'Type',
      accessor: (invoice) => invoice.type,
      render: (invoice) => (
        <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
          invoice.type === 'hotel' 
            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
            : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
        }`}>
          {invoice.type === 'hotel' ? 'Hotel' : 'MiniMart'}
        </span>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer Name',
      accessor: (invoice) => invoice.customerName.toLowerCase(),
      render: (invoice) => (
        <div>
          <span className="text-white">{invoice.customerName}</span>
          {invoice.customerPhone && (
            <p className="text-xs text-slate-400">{invoice.customerPhone}</p>
          )}
        </div>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Amount',
      align: 'left',
      accessor: (invoice) => invoice.totalAmount,
      render: (invoice) => (
        <span className="text-emerald-400 font-semibold">
          ₹{invoice.totalAmount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Date',
      accessor: (invoice) => new Date(invoice.createdAt).getTime(),
      render: (invoice) => (
        <span className="text-slate-300 text-sm">
          {new Date(invoice.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      sortable: false,
      render: (invoice) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleViewInvoice(invoice);
            }}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-blue-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="View Invoice"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDownloadPDF(invoice);
            }}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Download PDF"
          >
            <Download className="w-4 h-4" />
          </button>
          {invoice.customerPhone && !invoice.customerPhone.startsWith('TEMP-') && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenWhatsApp(invoice.customerPhone);
              }}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Open WhatsApp"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
            </button>
          )}
        </div>
      ),
    },
  ], []);


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Invoices</h1>
          <p className="text-sm text-slate-400 mt-1">Manage all invoices</p>
        </div>
        <button
          onClick={fetchInvoices}
          disabled={loading}
          className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
          title="Refresh"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filters */}
      <FilterSection
        title="Search & Filters"
        activeFilterCount={(searchQuery ? 1 : 0) + (typeFilter !== 'all' ? 1 : 0)}
        onClear={() => {
          setSearchQuery('');
          setTypeFilter('all');
        }}
      >
        <ActiveFilters
          filters={[
            searchQuery && {
              label: 'Search',
              value: searchQuery,
              onRemove: () => setSearchQuery(''),
              color: 'emerald' as const,
            },
            typeFilter !== 'all' && {
              label: 'Type',
              value: typeFilter.charAt(0).toUpperCase() + typeFilter.slice(1),
              onRemove: () => setTypeFilter('all'),
              color: 'blue' as const,
            },
          ].filter(Boolean) as any}
          onClearAll={() => {
            setSearchQuery('');
            setTypeFilter('all');
          }}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FilterField label="Search">
            <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Invoice number, customer name, or phone..."
                className="w-full pl-12 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
          />
        </div>
          </FilterField>
          <FilterField label="Invoice Type">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'hotel' | 'minimart')}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
          >
            <option value="all">All Types</option>
            <option value="hotel">Hotel</option>
            <option value="minimart">MiniMart</option>
          </select>
          </FilterField>
        </div>
      </FilterSection>

      {/* Invoices List */}
      <DataTable
        data={invoicesList}
        columns={columns}
        keyExtractor={(invoice) => invoice._id}
        loading={loading}
        emptyMessage="No invoices found"
        emptyIcon={<FileText className="w-12 h-12 mb-4 opacity-50" />}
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
        maxHeight="calc(100vh - 475px)"
      />

      {/* Invoice Preview Modal */}
      {showPreview && selectedInvoice && (
        <InvoicePreviewModal
          invoice={selectedInvoice}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}

export default InvoicesPage;
