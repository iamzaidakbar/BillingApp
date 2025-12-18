import { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { navbarPreferences, NavbarPreferences } from '../lib/api';

interface SidebarContextType {
  isCollapsed: boolean;
  isHovered: boolean;
  isMobileOpen: boolean;
  isMobile: boolean;
  openOnHover: boolean;
  setHovered: (hovered: boolean) => void;
  toggleMobile: () => void;
  toggleSidebar: () => void;
  collapseSidebar: () => void;
  expandSidebar: () => void;
  sidebarRef: React.RefObject<HTMLElement>;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const sidebarRef = useRef<HTMLElement>(null);
  // Default to collapsed
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [openOnHover, setOpenOnHover] = useState(false);

  // Fetch navbar preferences on mount
  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        const prefs = await navbarPreferences.get();
        setOpenOnHover(prefs.openOnHover);
      } catch (error) {
        console.error('Failed to fetch navbar preferences:', error);
        // Default to false (click mode) on error
        setOpenOnHover(false);
      }
    };

    fetchPreferences();

    // Listen for preference changes
    const handlePreferenceChange = (event: CustomEvent<NavbarPreferences>) => {
      setOpenOnHover(event.detail.openOnHover);
    };

    window.addEventListener('navbarPreferenceChanged', handlePreferenceChange as EventListener);
    return () => {
      window.removeEventListener('navbarPreferenceChanged', handlePreferenceChange as EventListener);
    };
  }, []);

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setIsMobileOpen(false); // Close mobile menu on desktop
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const setHovered = useCallback((hovered: boolean) => {
    // Only allow hover behavior if openOnHover is true and not on mobile
    if (!isMobile && openOnHover) {
      setIsHovered(hovered);
    }
  }, [isMobile, openOnHover]);

  const toggleMobile = useCallback(() => {
    setIsMobileOpen((prev) => !prev);
  }, []);

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      toggleMobile();
    } else {
      // On desktop, toggle collapsed state when not using hover mode
      if (!openOnHover) {
        setIsCollapsed((prev) => !prev);
        setIsHovered(false); // Clear hover state when toggling
      }
    }
  }, [isMobile, toggleMobile, openOnHover]);

  const collapseSidebar = useCallback(() => {
    if (isMobile) {
      setIsMobileOpen(false);
    } else {
      if (openOnHover) {
        setIsHovered(false);
      } else {
        setIsCollapsed(true);
      }
    }
  }, [isMobile, openOnHover]);

  const expandSidebar = useCallback(() => {
    if (isMobile) {
      setIsMobileOpen(true);
    } else {
      if (openOnHover) {
        setIsHovered(true);
      } else {
        setIsCollapsed(false);
      }
    }
  }, [isMobile, openOnHover]);

  // Close sidebar on navigation
  useEffect(() => {
    // Close sidebar when navigating to a new page
    if (isMobile) {
      setIsMobileOpen(false);
    } else {
      if (openOnHover) {
        setIsHovered(false);
      } else {
        setIsCollapsed(true);
      }
    }
  }, [location.pathname, isMobile, openOnHover]);

  // Close sidebar when clicking outside (for click mode)
  useEffect(() => {
    if (isMobile || openOnHover) return; // Skip for mobile (has overlay) and hover mode

    const handleClickOutside = (event: MouseEvent) => {
      // Only close if sidebar is open (not collapsed)
      if (!isCollapsed && sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        // Check if click is not on the hamburger button
        const target = event.target as HTMLElement;
        const hamburgerButton = target.closest('button[aria-label="Toggle sidebar"]');
        if (!hamburgerButton) {
          setIsCollapsed(true);
        }
      }
    };

    // Add event listener when sidebar is open
    if (!isCollapsed) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCollapsed, isMobile, openOnHover]);

  // Calculate collapsed state based on mode
  const getCollapsedState = () => {
    if (isMobile) {
      return !isMobileOpen;
    }
    if (openOnHover) {
      // In hover mode, sidebar is collapsed unless hovered
      return !isHovered;
    } else {
      // In click mode, use the collapsed state directly
      return isCollapsed;
    }
  };

  return (
    <SidebarContext.Provider
      value={{ 
        isCollapsed: getCollapsedState(), 
        isHovered,
        isMobileOpen,
        isMobile,
        openOnHover,
        setHovered,
        toggleMobile,
        toggleSidebar, 
        collapseSidebar, 
        expandSidebar,
        sidebarRef
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (context === undefined) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}

export default useSidebar;
