import { useState, useEffect } from 'react';
import { RefreshCw, Eye, User, Shield } from 'lucide-react';
import { auditLogs, AuditLog } from '../lib/api';
import showToast from '../lib/toast';
import { Loader } from '../components/ui/Loader';
import { DatePickerComponent } from '../components/ui/DatePicker';
import { FilterSection, FilterField, ActiveFilters } from '../components/ui/FilterSection';

export function AuditTrailPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    userId: '',
    userRole: '' as 'admin' | 'staff' | '',
    action: '',
    resourceType: '',
    resourceId: '',
    from: '',
    to: '',
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (filters.userId) params.userId = filters.userId;
      if (filters.userRole) params.userRole = filters.userRole;
      if (filters.action) params.action = filters.action;
      if (filters.resourceType) params.resourceType = filters.resourceType;
      if (filters.resourceId) params.resourceId = filters.resourceId;
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;

      const data = await auditLogs.getAll(params);
      setLogs(data.logs);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
      showToast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [pagination.page, pagination.limit]);

  const handleFilterChange = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleResetFilters = () => {
    setFilters({
      userId: '',
      userRole: '',
      action: '',
      resourceType: '',
      resourceId: '',
      from: '',
      to: '',
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  useEffect(() => {
    // Debounce filter changes
    const timer = setTimeout(() => {
      fetchLogs();
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.userId, filters.userRole, filters.action, filters.resourceType, filters.resourceId, filters.from, filters.to]);

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getActionColor = (action: string): string => {
    switch (action.toLowerCase()) {
      case 'create':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'update':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'delete':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const resourceTypes = ['Sale', 'Staff', 'Customer', 'Item', 'Category', 'Booking'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Audit Trail</h1>
          <p className="text-sm text-slate-400 mt-1">View system activity and changes</p>
        </div>
        <button
          onClick={fetchLogs}
          disabled={loading}
          className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
          title="Refresh"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filters */}
      <FilterSection
        title="Filters"
        activeFilterCount={
          (filters.userRole ? 1 : 0) +
          (filters.action ? 1 : 0) +
          (filters.resourceType ? 1 : 0) +
          (filters.resourceId ? 1 : 0) +
          (filters.from ? 1 : 0) +
          (filters.to ? 1 : 0) +
          (filters.userId ? 1 : 0)
        }
        onClear={handleResetFilters}
      >
        <ActiveFilters
          filters={[
            filters.userRole && {
              label: 'Role',
              value: filters.userRole.charAt(0).toUpperCase() + filters.userRole.slice(1),
              onRemove: () => handleFilterChange('userRole', ''),
              color: 'blue' as const,
            },
            filters.action && {
              label: 'Action',
              value: filters.action,
              onRemove: () => handleFilterChange('action', ''),
              color: 'emerald' as const,
            },
            filters.resourceType && {
              label: 'Resource Type',
              value: filters.resourceType,
              onRemove: () => handleFilterChange('resourceType', ''),
              color: 'purple' as const,
            },
            filters.resourceId && {
              label: 'Resource ID',
              value: filters.resourceId.slice(-8),
              onRemove: () => handleFilterChange('resourceId', ''),
              color: 'amber' as const,
            },
            filters.from && {
              label: 'From',
              value: new Date(filters.from).toLocaleDateString(),
              onRemove: () => handleFilterChange('from', ''),
              color: 'blue' as const,
            },
            filters.to && {
              label: 'To',
              value: new Date(filters.to).toLocaleDateString(),
              onRemove: () => handleFilterChange('to', ''),
              color: 'blue' as const,
            },
          ].filter(Boolean) as any}
          onClearAll={handleResetFilters}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <FilterField label="User Role">
            <select
              value={filters.userRole}
              onChange={(e) => handleFilterChange('userRole', e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
            </select>
          </FilterField>

          <FilterField label="Action">
            <input
              type="text"
              value={filters.action}
              onChange={(e) => handleFilterChange('action', e.target.value)}
              placeholder="create, update, delete..."
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            />
          </FilterField>

          <FilterField label="Resource Type">
            <select
              value={filters.resourceType}
              onChange={(e) => handleFilterChange('resourceType', e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            >
              <option value="">All Types</option>
              {resourceTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="Resource ID">
            <input
              type="text"
              value={filters.resourceId}
              onChange={(e) => handleFilterChange('resourceId', e.target.value)}
              placeholder="Enter resource ID..."
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 min-h-[44px]"
            />
          </FilterField>

          <FilterField label="Date From">
            <DatePickerComponent
              value={filters.from}
              onChange={(value) => handleFilterChange('from', value)}
              max={filters.to || undefined}
            />
          </FilterField>

          <FilterField label="Date To">
            <DatePickerComponent
              value={filters.to}
              onChange={(value) => handleFilterChange('to', value)}
              min={filters.from || undefined}
            />
          </FilterField>
        </div>
      </FilterSection>

      {/* Logs Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader text="Loading audit logs..." />
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <Eye className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No audit logs found</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Timestamp</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">User</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Action</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Resource</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Resource ID</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 text-slate-300 text-sm">{formatDate(log.timestamp)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          log.userRole === 'admin' 
                            ? 'bg-emerald-500/20 text-emerald-400' 
                            : 'bg-blue-500/20 text-blue-400'
                        }`}>
                          {log.userRole === 'admin' ? (
                            <Shield className="w-4 h-4" />
                          ) : (
                            <User className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-white text-sm font-medium">
                            {typeof log.userId === 'object' && log.userId ? (log.userId.nickname || log.userId.username) : 'Unknown'}
                          </p>
                          <p className="text-xs text-slate-500">{log.userRole}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-300 text-sm">{log.resourceType}</td>
                    <td className="px-4 py-3">
                      <code className="px-2 py-1 bg-slate-800 rounded text-xs text-slate-400 font-mono">
                        {log.resourceId.toString().slice(-8)}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{log.ipAddress || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-4 border-t border-slate-800">
            <div className="text-sm text-slate-400">
              Showing {logs.length} of {pagination.total} logs
            </div>
            <div className="flex items-center gap-4">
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
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-400">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuditTrailPage;
