import { Package, FolderTree, ShoppingCart, TrendingUp } from 'lucide-react';

const stats = [
  { label: 'Total Categories', value: '—', icon: FolderTree, color: 'from-blue-500 to-cyan-500' },
  { label: 'Total Items', value: '—', icon: Package, color: 'from-emerald-500 to-teal-500' },
  { label: 'Today\'s Sales', value: '—', icon: ShoppingCart, color: 'from-violet-500 to-purple-500' },
  { label: 'Revenue', value: '—', icon: TrendingUp, color: 'from-amber-500 to-orange-500' },
];

export function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-slate-900 rounded-2xl p-6 border border-slate-800 hover:border-slate-700 transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stat.value}</p>
            <p className="text-sm text-slate-400">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Welcome Card */}
      <div className="bg-gradient-to-br from-emerald-500/10 to-teal-500/10 rounded-2xl p-8 border border-emerald-500/20">
        <h3 className="text-2xl font-bold text-white mb-2">Welcome to MiniMart Admin</h3>
        <p className="text-slate-300 mb-6">
          Manage your inventory, process sales, and view reports from this dashboard.
        </p>
        <div className="flex gap-4">
          <a
            href="/admin/categories"
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors"
          >
            Manage Categories
          </a>
          <a
            href="/admin/items"
            className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors"
          >
            Manage Items
          </a>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;

