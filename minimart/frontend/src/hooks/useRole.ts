import { useAuth } from '../context/AuthContext';

/**
 * Hook to get role information from auth context
 * This is a convenience wrapper around useAuth
 */
export function useRole() {
  const { role, isAdmin, isStaff } = useAuth();
  return { role, isAdmin, isStaff };
}
