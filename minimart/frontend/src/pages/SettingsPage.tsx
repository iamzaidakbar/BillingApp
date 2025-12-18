import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, UserCircle, Lock, Info, ArrowRight, Menu } from 'lucide-react';
import { navbarPreferences, NavbarPreferences } from '../lib/api';
import showToast from '../lib/toast';
import { FilterSection } from '../components/ui/FilterSection';

export function SettingsPage() {
  const navigate = useNavigate();
  const [navbarPrefs, setNavbarPrefs] = useState<NavbarPreferences>({ openOnHover: false });
  const [loadingPrefs, setLoadingPrefs] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Fetch navbar preferences on mount
  useEffect(() => {
    fetchNavbarPreferences();
  }, []);

  const fetchNavbarPreferences = async () => {
    try {
      setLoadingPrefs(true);
      const prefs = await navbarPreferences.get();
      setNavbarPrefs(prefs);
    } catch (error) {
      console.error('Failed to fetch navbar preferences:', error);
      showToast.error('Failed to load navbar preferences');
    } finally {
      setLoadingPrefs(false);
    }
  };

  const handleToggleOpenOnHover = async (checked: boolean) => {
    try {
      setSavingPrefs(true);
      const updated = await navbarPreferences.update({ openOnHover: checked });
      setNavbarPrefs(updated);
      showToast.success('Navbar preference updated successfully');
      
      // Trigger a custom event to notify the sidebar to update
      window.dispatchEvent(new CustomEvent('navbarPreferenceChanged', { detail: updated }));
    } catch (error) {
      console.error('Failed to update navbar preferences:', error);
      showToast.error('Failed to update navbar preference');
    } finally {
      setSavingPrefs(false);
    }
  };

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

        {/* Navbar Settings Section */}
        <div className="mb-8">
          <FilterSection
            title="Navbar Settings"
            activeFilterCount={0}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <Menu className="w-5 h-5 text-slate-400" />
                    <label htmlFor="openOnHover" className="text-sm font-semibold text-white cursor-pointer">
                      Open navbar on hover
                    </label>
                  </div>
                  <p className="text-xs text-slate-400 ml-8">
                    {navbarPrefs.openOnHover
                      ? 'Navbar will expand when you hover over it'
                      : 'Navbar will only open when you click the hamburger menu'}
                  </p>
                </div>
                <div className="flex items-center">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      id="openOnHover"
                      checked={navbarPrefs.openOnHover}
                      onChange={(e) => handleToggleOpenOnHover(e.target.checked)}
                      disabled={loadingPrefs || savingPrefs}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-500/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"></div>
                  </label>
                </div>
              </div>
            </div>
          </FilterSection>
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
