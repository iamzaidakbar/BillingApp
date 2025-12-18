import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Menu, X, QrCode, Search, Settings, ChevronDown, Github, Linkedin, Globe2, UserCircle, Lock, Mail, Phone, Info } from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';
import { auth } from '../../lib/api';
import showToast from '../../lib/toast';
import NotificationBell from '../NotificationBell';
import SilentCheckinQRModal from '../hotel/SilentCheckinQRModal';
import { CommandPalette } from '../ui/CommandPalette';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  title?: string;
}

export function Navbar({ title = 'Dashboard' }: NavbarProps) {
  const navigate = useNavigate();
  const { role, logout: logoutAuth } = useAuth();
  const { isMobileOpen, isMobile, toggleSidebar, openOnHover, isCollapsed } = useSidebar();
  const [showQRModal, setShowQRModal] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profile, setProfile] = useState<{
    username: string;
    nickname?: string;
    email?: string;
    phone?: string;
    profileImage?: string;
    github?: string;
    linkedin?: string;
    portfolio?: string;
  } | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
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

  // Fetch user profile on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoadingProfile(true);
        const data = await auth.getProfile();
        setProfile({
          username: data.username,
          nickname: data.nickname,
          email: data.email,
          phone: data.phone,
          profileImage: data.profileImage,
          github: data.github,
          linkedin: data.linkedin,
          portfolio: data.portfolio,
        });
      } catch (error) {
        console.error('Failed to fetch profile:', error);
        // Set default values on error
        setProfile({
          username: 'Admin',
        });
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchProfile();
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
    // Use auth context logout (removes token and clears user state)
    logoutAuth();
    
    // Show success message
    showToast.success('Logged out successfully');
    
    // Redirect to appropriate login page based on role
    const loginPath = role === 'staff' ? '/staff/login' : '/login';
    navigate(loginPath, { replace: true });
  };

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700/50 flex items-center justify-between px-3 sm:px-4 lg:px-6 sticky top-0 z-30">
      {/* Left side - Hamburger + Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Hamburger Menu - Mobile or Desktop (when hover mode is off) */}
        {(isMobile || !openOnHover) && (
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Toggle sidebar"
          >
            {(isMobile ? isMobileOpen : !isCollapsed) ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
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
              <div className="flex items-center gap-2 justify-end">
                <p className="text-sm font-medium text-white">
                  {profile?.nickname || profile?.username || 'Admin'}
                </p>
                {role && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      role === 'admin'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    }`}
                  >
                    {role === 'admin' ? 'Admin' : 'Staff'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">{profile?.email || 'User'}</p>
            </div>
            {profile?.profileImage ? (
              <img
                src={profile.profileImage}
                alt={profile.nickname || profile.username}
                className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl object-cover border-2 border-slate-700"
              />
            ) : (
              <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
              </div>
            )}
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform hidden sm:block ${isProfileOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Profile Dropdown Menu */}
          {isProfileOpen && !loadingProfile && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
              {/* User Info Section */}
              <div className="p-4 bg-gradient-to-br from-slate-800 to-slate-900 border-b border-slate-700">
                <div className="flex items-center gap-3">
                  {profile?.profileImage ? (
                    <img
                      src={profile.profileImage}
                      alt={profile.nickname || profile.username}
                      className="w-14 h-14 rounded-xl object-cover border-2 border-slate-600 shadow-lg"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-lg">
                      <UserCircle className="w-7 h-7 text-white" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-white truncate">
                        {profile?.nickname || profile?.username || 'Admin'}
                      </p>
                      {role && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium flex-shrink-0 ${
                            role === 'admin'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          }`}
                        >
                          {role === 'admin' ? 'Admin' : 'Staff'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate">
                      {profile?.email || profile?.username || 'User'}
                    </p>
                    {profile?.phone && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">{profile.phone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Menu Items */}
              <div className="py-2">
                {/* Profile Section */}
                <div className="px-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                    Profile
                  </p>
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate('/admin/profile');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors group"
                  >
                    <UserCircle className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                    <span className="text-sm font-medium">View Profile</span>
                  </button>
                </div>

                {/* Settings Section */}
                {role === 'admin' && (
                  <div className="px-2 mt-1">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                      Settings
                    </p>
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        navigate('/admin/settings');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors group"
                    >
                      <Settings className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                      <span className="text-sm font-medium">General Settings</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        navigate('/admin/password-security');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors group"
                    >
                      <Lock className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                      <span className="text-sm font-medium">Password & Security</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        navigate('/admin/account-info');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors group"
                    >
                      <Info className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                      <span className="text-sm font-medium">Account Information</span>
                    </button>
                  </div>
                )}

                {/* Contact & Social Section */}
                {(profile?.email || profile?.phone || profile?.github || profile?.linkedin || profile?.portfolio) && (
                  <div className="px-2 mt-1">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                      Contact & Social
                    </p>
                    <div className="space-y-1">
                      {profile?.email && (
                        <a
                          href={`mailto:${profile.email}`}
                          onClick={() => setIsProfileOpen(false)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors group"
                        >
                          <Mail className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                          <span className="text-sm font-medium truncate">{profile.email}</span>
                        </a>
                      )}
                      {profile?.phone && (
                        <a
                          href={`tel:${profile.phone}`}
                          onClick={() => setIsProfileOpen(false)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors group"
                        >
                          <Phone className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                          <span className="text-sm font-medium">{profile.phone}</span>
                        </a>
                      )}
                      {(profile?.github || profile?.linkedin || profile?.portfolio) && (
                        <div className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            {profile.github && (
                              <a
                                href={profile.github}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => setIsProfileOpen(false)}
                                className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                                title="GitHub"
                              >
                                <Github className="w-4 h-4" />
                              </a>
                            )}
                            {profile.linkedin && (
                              <a
                                href={profile.linkedin}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => setIsProfileOpen(false)}
                                className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                                title="LinkedIn"
                              >
                                <Linkedin className="w-4 h-4" />
                              </a>
                            )}
                            {profile.portfolio && (
                              <a
                                href={profile.portfolio}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => setIsProfileOpen(false)}
                                className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                                title="Portfolio"
                              >
                                <Globe2 className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Divider */}
                <div className="h-px bg-slate-700/50 my-2" />

                {/* Logout */}
                <div className="px-2">
                  <button
                    onClick={() => {
                      setIsProfileOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-red-500/10 hover:text-red-400 transition-colors group"
                  >
                    <LogOut className="w-4 h-4 group-hover:text-red-400 transition-colors" />
                    <span className="text-sm font-medium">Logout</span>
                  </button>
                </div>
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
