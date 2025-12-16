import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Menu, X, QrCode, Search, Languages, Check } from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';
import { useLanguage, languageNames, type Language } from '../../hooks/useLanguage';
import showToast from '../../lib/toast';
import NotificationBell from '../NotificationBell';
import SilentCheckinQRModal from '../hotel/SilentCheckinQRModal';
import { CommandPalette } from '../ui/CommandPalette';

interface NavbarProps {
  title?: string;
}

export function Navbar({ title = 'Dashboard' }: NavbarProps) {
  const navigate = useNavigate();
  const { isMobileOpen, toggleMobile, isMobile } = useSidebar();
  const { language, setLanguage, t } = useLanguage();
  const [showQRModal, setShowQRModal] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const languageRef = useRef<HTMLDivElement>(null);

  // Handle Ctrl+K / Cmd+K to open command palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Ctrl+K (Windows/Linux) or Cmd+K (Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close language dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (languageRef.current && !languageRef.current.contains(event.target as Node)) {
        setIsLanguageOpen(false);
      }
    };

    if (isLanguageOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isLanguageOpen]);

  const handleLogout = () => {
    // Remove token
    localStorage.removeItem('token');
    
    // Show success message
    showToast.success('Logged out successfully');
    
    // Redirect to login
    navigate('/login', { replace: true });
  };

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700/50 flex items-center justify-between px-3 sm:px-4 lg:px-6 sticky top-0 z-30">
      {/* Left side - Hamburger + Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Hamburger Menu - Mobile Only */}
        {isMobile && (
          <button
            onClick={toggleMobile}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Toggle menu"
          >
            {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        )}
        <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-white">{title || t('navbar.dashboard')}</h2>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 lg:gap-4">
        {/* Search / Command Palette Button */}
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors border border-slate-700/50"
          title="Search (Ctrl+K)"
        >
          <Search className="w-4 h-4" />
          <span className="text-xs text-slate-500">Ctrl+K</span>
        </button>
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          className="sm:hidden p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          title={t('navbar.search')}
        >
          <Search className="w-5 h-5" />
        </button>

        {/* QR Code Button */}
        <button
          onClick={() => setShowQRModal(true)}
          className="p-2 rounded-lg text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-400 transition-colors"
          title={t('navbar.silentCheckin')}
        >
          <QrCode className="w-5 h-5" />
        </button>

        {/* Notifications */}
        <NotificationBell />

        {/* Language Selector */}
        <div className="relative" ref={languageRef}>
          <button
            onClick={() => setIsLanguageOpen(!isLanguageOpen)}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            title={t('navbar.language')}
          >
            <Languages className="w-5 h-5" />
          </button>

          {/* Language Dropdown */}
          {isLanguageOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 animate-fade-in overflow-hidden">
              <div className="p-1">
                {(['en', 'es', 'fr', 'hi', 'ar'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => {
                      setLanguage(lang);
                      setIsLanguageOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition-colors ${
                      language === lang ? 'bg-slate-700/50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{languageNames[lang]}</span>
                    </div>
                    {language === lang && (
                      <Check className="w-4 h-4 text-emerald-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          title={t('navbar.logout')}
        >
          <LogOut className="w-5 h-5" />
        </button>

        {/* Admin Badge */}
        <div className="flex items-center gap-2 lg:gap-3 pl-2 lg:pl-4 border-l border-slate-700">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-white">{t('navbar.admin')}</p>
            <p className="text-xs text-slate-400">{t('navbar.superUser')}</p>
          </div>
          <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
            <User className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
          </div>
        </div>
      </div>

      {/* QR Modal - Rendered via Portal to escape header constraints */}
      {typeof window !== 'undefined' && createPortal(
        <SilentCheckinQRModal isOpen={showQRModal} onClose={() => setShowQRModal(false)} />,
        document.body
      )}

      {/* Command Palette */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </header>
  );
}

export default Navbar;
