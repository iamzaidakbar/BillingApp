import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';

interface SidebarContextType {
  isCollapsed: boolean;
  isHovered: boolean;
  isMobileOpen: boolean;
  isMobile: boolean;
  setHovered: (hovered: boolean) => void;
  toggleMobile: () => void;
  toggleSidebar: () => void;
  collapseSidebar: () => void;
  expandSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: ReactNode }) {
  // Default to collapsed
  const [isCollapsed] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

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
    if (!isMobile) {
      setIsHovered(hovered);
    }
  }, [isMobile]);

  const toggleMobile = useCallback(() => {
    setIsMobileOpen((prev) => !prev);
  }, []);

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      toggleMobile();
    }
  }, [isMobile, toggleMobile]);

  const collapseSidebar = useCallback(() => {
    if (isMobile) {
      setIsMobileOpen(false);
    } else {
      setIsHovered(false);
    }
  }, [isMobile]);

  const expandSidebar = useCallback(() => {
    if (isMobile) {
      setIsMobileOpen(true);
    } else {
      setIsHovered(true);
    }
  }, [isMobile]);

  return (
    <SidebarContext.Provider
      value={{ 
        isCollapsed: isCollapsed && !isHovered && !isMobileOpen, 
        isHovered,
        isMobileOpen,
        isMobile,
        setHovered,
        toggleMobile,
        toggleSidebar, 
        collapseSidebar, 
        expandSidebar 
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
