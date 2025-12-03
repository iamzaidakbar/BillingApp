import { useState } from 'react';
import { Calendar, Package } from 'lucide-react';
import DailyReport from './DailyReport';
import ItemSalesReport from './ItemSalesReport';

type ReportTab = 'daily' | 'item-sales';

const tabs: { id: ReportTab; label: string; icon: React.ElementType }[] = [
  { id: 'daily', label: 'Daily Report', icon: Calendar },
  { id: 'item-sales', label: 'Item Sales', icon: Package },
];

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<ReportTab>('daily');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Reports</h1>
        <p className="text-slate-400 mt-1">View sales reports and export data</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-slate-900 rounded-xl border border-slate-800 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-3 rounded-lg font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-emerald-500 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Report Content */}
      {activeTab === 'daily' && <DailyReport />}
      {activeTab === 'item-sales' && <ItemSalesReport />}
    </div>
  );
}

export default ReportsPage;

