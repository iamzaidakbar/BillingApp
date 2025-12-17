import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Menu, X, QrCode, Search, Settings, ChevronDown, Github, Linkedin, Globe2 } from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';
import api from '../../lib/api';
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
  const [showQRModal, setShowQRModal] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [userInfo, setUserInfo] = useState({ 
    username: 'Admin', 
    role: 'Super User',
    github: '',
    linkedin: '',
    portfolio: '',
  });
  const profileRef = useRef<HTMLDivElement>(null);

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

  // Fetch user info on mount
  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const response = await api.get<{ 
          success: boolean; 
          admin: { 
            username: string;
            github?: string;
            linkedin?: string;
            portfolio?: string;
          } 
        }>('/auth/me');
        if (response.data.success && response.data.admin) {
          setUserInfo({
            username: response.data.admin.username || 'Admin',
            role: 'Super User',
            github: response.data.admin.github || '',
            linkedin: response.data.admin.linkedin || '',
            portfolio: response.data.admin.portfolio || '',
          });
        }
      } catch (error) {
        console.error('Failed to fetch user info:', error);
        // Keep default values on error
      }
    };

    fetchUserInfo();
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };

    if (isProfileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileOpen]);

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
        <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-white">{title}</h2>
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
          title="Search"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* QR Code Button */}
        <button
          onClick={() => setShowQRModal(true)}
          className="p-2 rounded-lg text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-400 transition-colors"
          title="Silent Check-In"
        >
          <QrCode className="w-5 h-5" />
        </button>

        {/* Notifications */}
        <NotificationBell />

        {/* User Profile Dropdown */}
        <div className="relative pl-2 lg:pl-4 border-l border-slate-700" ref={profileRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 lg:gap-3 px-2 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
            title="User Profile"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-white">{userInfo.username}</p>
              <p className="text-xs text-slate-400">{userInfo.role}</p>
            </div>
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform hidden sm:block ${isProfileOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Profile Dropdown Menu */}
          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 animate-fade-in overflow-hidden">
              {/* User Info Section */}
              <div className="p-4 border-b border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{userInfo.username}</p>
                    <p className="text-xs text-slate-400 truncate">{userInfo.role}</p>
                  </div>
                </div>
              </div>

              {/* Menu Items */}
              <div className="p-1">
                {/* Settings */}
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/admin/settings');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  <span className="text-sm font-medium">Settings</span>
                </button>

                {/* Social Links */}
                {(userInfo.github || userInfo.linkedin || userInfo.portfolio) && (
                  <>
                    <div className="h-px bg-slate-700 my-1" />
                    <div className="px-3 py-2">
                      <p className="text-xs text-slate-500 mb-2">Social Links</p>
                      <div className="flex items-center gap-2">
                        {userInfo.github && (
                          <a
                            href={userInfo.github}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => setIsProfileOpen(false)}
                            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                            title="GitHub"
                          >
                            <Github className="w-4 h-4" />
                          </a>
                        )}
                        {userInfo.linkedin && (
                          <a
                            href={userInfo.linkedin}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => setIsProfileOpen(false)}
                            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                            title="LinkedIn"
                          >
                            <Linkedin className="w-4 h-4" />
                          </a>
                        )}
                        {userInfo.portfolio && (
                          <a
                            href={userInfo.portfolio}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => setIsProfileOpen(false)}
                            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                            title="Portfolio"
                          >
                            <Globe2 className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Divider */}
                <div className="h-px bg-slate-700 my-1" />

                {/* Logout */}
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm font-medium">Logout</span>
                </button>
              </div>
            </div>
          )}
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
