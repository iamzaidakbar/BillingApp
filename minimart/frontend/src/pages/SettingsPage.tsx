import { useNavigate } from 'react-router-dom';
import { Settings, UserCircle, Lock, Info, ArrowRight } from 'lucide-react';

export function SettingsPage() {
  const navigate = useNavigate();

  const settingsCards = [
    {
      title: 'Manage Profile',
      description: 'Manage your profile information, image, and social links',
      icon: UserCircle,
      route: '/admin/manage-profile',
      iconBg: 'bg-emerald-500/10 group-hover:bg-emerald-500/20',
      iconColor: 'text-emerald-400',
    },
    {
      title: 'Password & Security',
      description: 'Change your password and manage security settings',
      icon: Lock,
      route: '/admin/password-security',
      iconBg: 'bg-blue-500/10 group-hover:bg-blue-500/20',
      iconColor: 'text-blue-400',
    },
    {
      title: 'Account Information',
      description: 'View account details, statistics, and account history',
      icon: Info,
      route: '/admin/account-info',
      iconBg: 'bg-purple-500/10 group-hover:bg-purple-500/20',
      iconColor: 'text-purple-400',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Settings className="w-8 h-8 text-emerald-400" />
            Settings
          </h1>
          <p className="text-slate-400">Manage your account settings and preferences</p>
        </div>

        {/* Settings Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {settingsCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.route}
                onClick={() => navigate(card.route)}
                className="bg-slate-900 rounded-xl border border-slate-800 p-6 text-left hover:border-emerald-500/50 transition-all hover:shadow-lg hover:shadow-emerald-500/10 group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-lg ${card.iconBg} flex items-center justify-center transition-colors`}>
                    <Icon className={`w-6 h-6 ${card.iconColor}`} />
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{card.title}</h3>
                <p className="text-sm text-slate-400">{card.description}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
