import { useState, useEffect } from 'react';
import { FileText, Filter, Eye } from 'lucide-react';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';

interface AuditLog {
  _id: string;
  actionType: string;
  entityType: string;
  entityId: string;
  bookingId: string | {
    _id: string;
  } | null;
  before: Record<string, any>;
  after: Record<string, any>;
  reason: string;
  performedBy: string | {
    _id: string;
    username: string;
  } | null;
  performedAt: string;
  ipAddress?: string;
}

interface AuditLogDetailsModalProps {
  log: AuditLog | null;
  isOpen: boolean;
  onClose: () => void;
}

function AuditLogDetailsModal({ log, isOpen, onClose }: AuditLogDetailsModalProps) {
  if (!isOpen || !log) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl w-full max-w-2xl border border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-slate-700 flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-white">Audit Log Details</h2>
            <p className="text-sm text-slate-400 mt-1">Immutable audit record</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-slate-400 mb-1">Action Type</p>
              <p className="text-white font-medium">{log.actionType}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">Entity Type</p>
              <p className="text-white font-medium">{log.entityType}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">Booking ID</p>
              <p className="text-white font-mono text-sm">
                {log.bookingId && typeof log.bookingId === 'object' && log.bookingId._id
                  ? log.bookingId._id.slice(-8)
                  : typeof log.bookingId === 'string'
                  ? log.bookingId.slice(-8)
                  : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">Performed By</p>
              <p className="text-white font-medium">
                {log.performedBy && typeof log.performedBy === 'object' && log.performedBy.username
                  ? log.performedBy.username
                  : typeof log.performedBy === 'string'
                  ? log.performedBy
                  : 'Unknown'}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">Date & Time</p>
              <p className="text-white text-sm">
                {new Date(log.performedAt).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            {log.ipAddress && (
              <div>
                <p className="text-sm text-slate-400 mb-1">IP Address</p>
                <p className="text-white font-mono text-sm">{log.ipAddress}</p>
              </div>
            )}
          </div>

          <div>
            <p className="text-sm text-slate-400 mb-2">Reason</p>
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <p className="text-white">{log.reason}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-slate-400 mb-2">BEFORE</p>
              <div className="bg-red-500/10 rounded-lg p-3 border border-red-500/30">
                <pre className="text-xs text-red-300 whitespace-pre-wrap">
                  {JSON.stringify(log.before, null, 2)}
                </pre>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-2">AFTER</p>
              <div className="bg-emerald-500/10 rounded-lg p-3 border border-emerald-500/30">
                <pre className="text-xs text-emerald-300 whitespace-pre-wrap">
                  {JSON.stringify(log.after, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    actionType: '',
    bookingId: '',
    performedBy: '',
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 0,
  });

  useEffect(() => {
    fetchAuditLogs();
  }, [filters, pagination.page]);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.actionType) params.actionType = filters.actionType;
      if (filters.bookingId) params.bookingId = filters.bookingId;
      if (filters.performedBy) params.performedBy = filters.performedBy;

      const data = await hotel.auditLogs.getAll(params);
      setAuditLogs(data.auditLogs);
      setPagination((prev) => ({
        ...prev,
        ...data.pagination,
      }));
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
      showToast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (log: AuditLog) => {
    setSelectedLog(log);
    setShowDetailsModal(true);
  };

  const formatActionType = (actionType: string): string => {
    return actionType.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase());
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <FileText className="w-7 h-7 text-emerald-400" />
            Audit Logs
          </h1>
          <p className="text-slate-400 mt-1">Immutable record of all manual overrides</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-slate-400" />
          <h3 className="font-semibold text-white">Filters</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Action Type</label>
            <select
              value={filters.actionType}
              onChange={(e) => setFilters({ ...filters, actionType: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">All</option>
              <option value="LEDGER_OVERRIDE">Ledger Override</option>
              <option value="RATE_CHANGE">Rate Change</option>
              <option value="CHECKOUT_MANUAL_ADJUSTMENT">Checkout Manual Adjustment</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Booking ID</label>
            <input
              type="text"
              value={filters.bookingId}
              onChange={(e) => setFilters({ ...filters, bookingId: e.target.value })}
              placeholder="Booking ID"
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Performed By</label>
            <input
              type="text"
              value={filters.performedBy}
              onChange={(e) => setFilters({ ...filters, performedBy: e.target.value })}
              placeholder="Username"
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={() => {
              setFilters({
                startDate: '',
                endDate: '',
                actionType: '',
                bookingId: '',
                performedBy: '',
              });
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400 mt-2">Loading audit logs...</p>
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No audit logs found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-900 border-b border-slate-700">
                  <tr>
                    <th className="text-left px-4 py-3 text-slate-400 font-medium text-xs">Date & Time</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-medium text-xs">Action Type</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-medium text-xs">Booking ID</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-medium text-xs">Entity Type</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-medium text-xs">Performed By</th>
                    <th className="text-left px-4 py-3 text-slate-400 font-medium text-xs">Reason</th>
                    <th className="text-center px-4 py-3 text-slate-400 font-medium text-xs">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log._id} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                      <td className="px-4 py-3 text-slate-300 text-sm">
                        {new Date(log.performedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          {formatActionType(log.actionType)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 text-sm font-mono">
                        {log.bookingId
                          ? typeof log.bookingId === 'object' && log.bookingId._id
                            ? log.bookingId._id.slice(-8)
                            : typeof log.bookingId === 'string'
                            ? log.bookingId.slice(-8)
                            : 'N/A'
                          : 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-slate-300 text-sm capitalize">
                        {log.entityType}
                      </td>
                      <td className="px-4 py-3 text-slate-300 text-sm">
                        {log.performedBy && typeof log.performedBy === 'object' && log.performedBy.username
                          ? log.performedBy.username
                          : typeof log.performedBy === 'string'
                          ? log.performedBy
                          : 'Unknown'}
                      </td>
                      <td className="px-4 py-3 text-slate-300 text-sm max-w-xs truncate">
                        {log.reason}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleViewDetails(log)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-700 hover:text-emerald-400 transition-colors"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="p-4 border-t border-slate-700 flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  Page {pagination.page} of {pagination.pages} ({pagination.total} total)
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page === pagination.pages}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Details Modal */}
      <AuditLogDetailsModal
        log={selectedLog}
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedLog(null);
        }}
      />
    </div>
  );
}

export default AuditLogsPage;

