import { useState, useEffect } from 'react';
import {
  DollarSign,
  Receipt,
  TrendingUp,
  Percent,
  Download,
  RefreshCw,
  Package,
} from 'lucide-react';
import api from '../lib/api';
import { getLocalDateString, formatDate } from '../lib/date';
import { DateFilter } from './ReportFilters';
import { exportCSV, formatDateForFilename } from './ExportCSV';

interface DailySummary {
  totalSalesCount: number;
  totalRevenue: number;
  totalTax: number;
  totalDiscount: number;
}

interface TopItem {
  itemId: string;
  name: string;
  qtySold: number;
  revenue: number;
}

interface DailyReportData {
  date: string;
  summary: DailySummary;
  topItems: TopItem[];
}

export function DailyReport() {
  // Use local date (IST) for default
  const [date, setDate] = useState(() => getLocalDateString());
  const [reportData, setReportData] = useState<DailyReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<DailyReportData & { success: boolean }>(
        `/reports/daily?date=${date}`
      );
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
  }, [date]);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const handleExport = () => {
    if (!reportData) return;

    const exportData = reportData.topItems.map((item) => ({
      Item: item.name,
      'Quantity Sold': item.qtySold,
      Revenue: item.revenue,
    }));

    // Add summary row
    exportData.push({
      Item: '--- SUMMARY ---',
      'Quantity Sold': reportData.summary.totalSalesCount,
      Revenue: reportData.summary.totalRevenue,
    });

    exportCSV(`daily-report-${formatDateForFilename(new Date(date))}.csv`, exportData);
  };

  const stats = reportData
    ? [
        {
          label: 'Total Revenue',
          value: formatPrice(reportData.summary.totalRevenue),
          icon: DollarSign,
          color: 'from-emerald-500 to-teal-500',
        },
        {
          label: 'Total Transactions',
          value: reportData.summary.totalSalesCount.toString(),
          icon: Receipt,
          color: 'from-blue-500 to-cyan-500',
        },
        {
          label: 'Total Tax',
          value: formatPrice(reportData.summary.totalTax),
          icon: Percent,
          color: 'from-violet-500 to-purple-500',
        },
        {
          label: 'Discounts Given',
          value: formatPrice(reportData.summary.totalDiscount),
          icon: TrendingUp,
          color: 'from-amber-500 to-orange-500',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div className="flex items-end gap-4">
            <DateFilter label="Report Date" value={date} onChange={setDate} />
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="bg-slate-900 rounded-2xl p-6 border border-slate-800"
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}
                  >
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
                <p className="text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Top Items Table */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="p-6 border-b border-slate-800">
              <h3 className="text-lg font-semibold text-white">Top Selling Items</h3>
              <p className="text-sm text-slate-400 mt-1">
                Items sold on {formatDate(reportData.date + 'T00:00:00')}
              </p>
            </div>

            {reportData.topItems.length === 0 ? (
              <div className="p-12 text-center">
                <Package className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No sales recorded for this date</p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">
                      Rank
                    </th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-slate-400">
                      Item Name
                    </th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-slate-400">
                      Qty Sold
                    </th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-slate-400">
                      Revenue
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.topItems.map((item, index) => (
                    <tr
                      key={item.itemId}
                      className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold ${
                            index === 0
                              ? 'bg-amber-500/20 text-amber-400'
                              : index === 1
                              ? 'bg-slate-400/20 text-slate-300'
                              : index === 2
                              ? 'bg-orange-500/20 text-orange-400'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium text-white">{item.name}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-slate-300">{item.qtySold}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-medium text-emerald-400">
                          {formatPrice(item.revenue)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default DailyReport;
