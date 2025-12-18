import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'admin' | 'staff';
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const location = useLocation();
  const { role, isLoading } = useAuth();
  const token = localStorage.getItem('token');

  // Show loader while checking auth
  if (isLoading) {
    return null; // Or a loading spinner
  }

  // If no token, redirect to appropriate login
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If role is required and doesn't match, redirect
  if (requiredRole && role !== requiredRole) {
    // Redirect staff trying to access admin routes to staff dashboard
    if (requiredRole === 'admin' && role === 'staff') {
      return <Navigate to="/staff" replace />;
    }
    // Redirect admin trying to access staff routes to admin dashboard
    if (requiredRole === 'staff' && role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default ProtectedRoute;

