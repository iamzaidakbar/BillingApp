import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface SidebarContextType {
  isCollapsed: boolean;
  isHovered: boolean;
  setHovered: (hovered: boolean) => void;
  toggleSidebar: () => void;
  collapseSidebar: () => void;
  expandSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: ReactNode }) {
  // Default to collapsed
  const [isCollapsed] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const setHovered = useCallback((hovered: boolean) => {
    setIsHovered(hovered);
  }, []);

  const toggleSidebar = useCallback(() => {
    // No-op - sidebar is controlled by hover now
  }, []);

  const collapseSidebar = useCallback(() => {
    setIsHovered(false);
  }, []);

  const expandSidebar = useCallback(() => {
    setIsHovered(true);
  }, []);

  return (
    <SidebarContext.Provider
      value={{ 
        isCollapsed: isCollapsed && !isHovered, 
        isHovered,
        setHovered,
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
