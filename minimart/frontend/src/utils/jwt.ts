/**
 * Utility functions for JWT token handling
 */

export interface JWTPayload {
  adminId: string;
  username: string;
  role?: 'admin' | 'staff';
  iat?: number;
  exp?: number;
}

/**
 * Decode JWT token without verification
 * Returns null if token is invalid
 */
export function decodeJWT(token: string): JWTPayload | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;

    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload) as JWTPayload;
  } catch (error) {
    console.error('Error decoding JWT:', error);
    return null;
  }
}

/**
 * Get role from token stored in localStorage
 */
export function getRoleFromToken(): 'admin' | 'staff' | null {
  const token = localStorage.getItem('token');
  if (!token) return null;

  const decoded = decodeJWT(token);
  return decoded?.role || 'admin'; // Default to admin for backward compatibility
}
