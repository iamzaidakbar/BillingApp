import { BarChart3 } from 'lucide-react';

export function ReportsPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-400">
      <div className="w-20 h-20 rounded-2xl bg-slate-800 flex items-center justify-center mb-6">
        <BarChart3 className="w-10 h-10 text-emerald-400" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">Reports</h2>
      <p className="text-slate-400 mb-6">Coming soon in Phase 6</p>
      <div className="px-6 py-3 bg-slate-800 rounded-xl text-sm text-slate-400">
        Daily and item-wise reports will be available here
      </div>
    </div>
  );
}

export default ReportsPage;

