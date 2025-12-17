import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { decodeJWT } from '../utils/jwt';

interface AuthUser {
  adminId?: string;
  username?: string;
  role?: 'admin' | 'staff';
}

interface AuthContextType {
  user: AuthUser | null;
  role: 'admin' | 'staff' | null;
  isAdmin: boolean;
  isStaff: boolean;
  isLoading: boolean;
  setUser: (user: AuthUser | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Get user info from token stored in localStorage
 */
function getUserFromToken(): AuthUser | null {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const decoded = decodeJWT(token);
    if (decoded) {
      return {
        adminId: decoded.adminId,
        username: decoded.username,
        role: decoded.role || 'admin', // Default to admin for backward compatibility
      };
    }
  } catch (error) {
    console.error('Error parsing token:', error);
  }

  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from token on mount
  useEffect(() => {
    const tokenUser = getUserFromToken();
    setUser(tokenUser);
    setIsLoading(false);

    // Listen for storage changes (e.g., logout in another tab)
    const handleStorageChange = () => {
      const newTokenUser = getUserFromToken();
      setUser(newTokenUser);
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const role = user?.role || null;
  const isAdmin = role === 'admin';
  const isStaff = role === 'staff';

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAdmin,
        isStaff,
        isLoading,
        setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
