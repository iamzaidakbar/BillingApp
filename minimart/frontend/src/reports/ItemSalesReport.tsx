import { useState, useEffect } from 'react';
import { Download, RefreshCw, Package, TrendingUp } from 'lucide-react';
import api from '../lib/api';
import { DateRangeFilter, ItemFilter } from './ReportFilters';
import { exportCSV, formatDateForFilename } from './ExportCSV';
import { Item } from '../types';

interface ItemSalesData {
  itemId: string;
  name: string;
  qtySold: number;
  revenue: number;
  taxCollected: number;
}

interface ItemSalesReportData {
  range: {
    from: string;
    to: string;
  };
  items: ItemSalesData[];
}

export function ItemSalesReport() {
  const [fromDate, setFromDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [selectedItem, setSelectedItem] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [reportData, setReportData] = useState<ItemSalesReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch items for filter dropdown
  useEffect(() => {
    const fetchItems = async () => {
      try {
        const response = await api.get<{ success: boolean; data: Item[] }>('/items');
        if (response.data.success) {
          setItems(response.data.data || []);
        }
      } catch (err) {
        console.error('Failed to fetch items:', err);
      }
    };
    fetchItems();
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      let url = `/reports/item-sales?from=${fromDate}&to=${toDate}`;
      if (selectedItem) {
        url += `&itemId=${selectedItem}`;
      }

      const response = await api.get<ItemSalesReportData & { success: boolean }>(url);
      if (response.data.success) {
        setReportData(response.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [fromDate, toDate, selectedItem]);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const handleExport = () => {
    if (!reportData) return;

    const exportData = reportData.items.map((item) => ({
      Item: item.name,
      'Quantity Sold': item.qtySold,
      Revenue: item.revenue,
      'Tax Collected': item.taxCollected,
    }));

    const filename = `item-sales-${formatDateForFilename(new Date(fromDate))}-to-${formatDateForFilename(new Date(toDate))}.csv`;
    exportCSV(filename, exportData);
  };

  // Calculate totals
  const totals = reportData
    ? {
        totalQty: reportData.items.reduce((sum, item) => sum + item.qtySold, 0),
        totalRevenue: reportData.items.reduce((sum, item) => sum + item.revenue, 0),
        totalTax: reportData.items.reduce((sum, item) => sum + item.taxCollected, 0),
      }
    : null;

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div className="flex items-end gap-4 flex-wrap">
            <DateRangeFilter
              fromDate={fromDate}
              toDate={toDate}
              onFromChange={setFromDate}
              onToChange={setToDate}
            />
            <div className="w-64">
              <ItemFilter
                items={items.map((i) => ({ _id: i._id, name: i.name }))}
                selectedItem={selectedItem}
                onChange={setSelectedItem}
              />
            </div>
            <button
              onClick={fetchReport}
              disabled={loading}
              className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <button
            onClick={handleExport}
            disabled={!reportData || loading}
            className="flex items-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white font-medium rounded-xl transition-colors"
          >
            <Download className="w-5 h-5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="bg-slate-900 rounded-2xl p-12 border border-slate-800">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p>Loading report...</p>
          </div>
        </div>
      )}

      {/* Report Content */}
      {!loading && reportData && (
        <>
          {/* Summary Cards */}
          {totals && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                    <Package className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-white mb-1">{totals.totalQty}</p>
                <p className="text-sm text-slate-400">Total Items Sold</p>
              </div>

              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-white mb-1">
                  {formatPrice(totals.totalRevenue)}
                </p>
                <p className="text-sm text-slate-400">Total Revenue</p>
              </div>

              <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-white mb-1">
                  {formatPrice(totals.totalTax)}
                </p>
                <p className="text-sm text-slate-400">Tax Collected</p>
              </div>
            </div>
          )}

          {/* Items Table */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="p-6 border-b border-slate-800">
              <h3 className="text-lg font-semibold text-white">Item Sales Breakdown</h3>
              <p className="text-sm text-slate-400 mt-1">
                {new Date(reportData.range.from).toLocaleDateString('en-IN')} -{' '}
                {new Date(reportData.range.to).toLocaleDateString('en-IN')}
              </p>
            </div>

            {reportData.items.length === 0 ? (
              <div className="p-12 text-center">
                <Package className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No sales recorded for this period</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">
                        Item Name
                      </th>
                      <th className="text-right px-6 py-4 text-sm font-medium text-slate-400">
                        Qty Sold
                      </th>
                      <th className="text-right px-6 py-4 text-sm font-medium text-slate-400">
                        Revenue
                      </th>
                      <th className="text-right px-6 py-4 text-sm font-medium text-slate-400">
                        Tax Collected
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.items.map((item) => (
                      <tr
                        key={item.itemId}
                        className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                              <Package className="w-5 h-5 text-emerald-400" />
                            </div>
                            <span className="font-medium text-white">{item.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="text-slate-300">{item.qtySold}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="font-medium text-emerald-400">
                            {formatPrice(item.revenue)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="text-slate-300">
                            {formatPrice(item.taxCollected)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-800/50">
                      <td className="px-6 py-4 font-semibold text-white">Total</td>
                      <td className="px-6 py-4 text-right font-semibold text-white">
                        {totals?.totalQty}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-emerald-400">
                        {formatPrice(totals?.totalRevenue || 0)}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-white">
                        {formatPrice(totals?.totalTax || 0)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default ItemSalesReport;

