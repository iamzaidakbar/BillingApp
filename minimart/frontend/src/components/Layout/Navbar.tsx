import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Menu, X, QrCode } from 'lucide-react';
import { useSidebar } from '../../hooks/useSidebar';
import showToast from '../../lib/toast';
import NotificationBell from '../NotificationBell';
import SilentCheckinQRModal from '../hotel/SilentCheckinQRModal';

interface NavbarProps {
  title?: string;
}

export function Navbar({ title = 'Dashboard' }: NavbarProps) {
  const navigate = useNavigate();
  const { isMobileOpen, toggleMobile, isMobile } = useSidebar();
  const [showQRModal, setShowQRModal] = useState(false);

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

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>

        {/* Admin Badge */}
        <div className="flex items-center gap-2 lg:gap-3 pl-2 lg:pl-4 border-l border-slate-700">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-white">Admin</p>
            <p className="text-xs text-slate-400">Super User</p>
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
    </header>
  );
}

export default Navbar;
