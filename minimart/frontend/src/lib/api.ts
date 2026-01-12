import axios, { AxiosRequestConfig } from 'axios';
import { StayReport } from '../types/hotel';
import { Notification } from '../types/notification';
import { MiniMartCustomer, CreateMiniMartCustomerDTO, UpdateMiniMartCustomerDTO, Invoice, Purchase } from '../types/minimart';

// Auto-switch between LOCAL and PRODUCTION backend
const BASE_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:4000/api' // Local backend
    : import.meta.env.VITE_API_URL || 'http://localhost:4000/api'; // Production or fallback

// Log API URL only in development
if (import.meta.env.DEV) {
console.log('🌐 API Base URL:', BASE_URL);
console.log('📍 Hostname:', window.location.hostname);
}

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling and token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized (token expired or invalid)
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('token');
      // Only redirect if not already on login page or staff login page
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/staff/login') {
        window.location.href = '/login';
      }
    }

    const message = error.response?.data?.message || error.message || 'An error occurred';
    console.error('API Error:', message);
    return Promise.reject(error);
  }
);

// ============================================
// Simple Client-Side Cache Implementation
// ============================================

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  etag?: string;
}

interface CacheConfig {
  ttl: number; // Time to live in milliseconds
}

const cache = new Map<string, CacheEntry<unknown>>();

// Default cache TTL: 30 seconds for items, 60 seconds for categories
const DEFAULT_CACHE_TTL: Record<string, number> = {
  '/items': 30 * 1000,
  '/categories': 60 * 1000,
};

/**
 * Get cached data if valid
 */
function getCached<T>(key: string, ttl: number): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;

  const isExpired = Date.now() - entry.timestamp > ttl;
  if (isExpired) {
    cache.delete(key);
    return null;
  }

  return entry.data;
}

/**
 * Set cache entry
 */
function setCache<T>(key: string, data: T, etag?: string): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    etag,
  });
}

/**
 * Clear cache for a specific key or pattern
 */
export function clearCache(keyPattern?: string): void {
  if (!keyPattern) {
    cache.clear();
    return;
  }

  for (const key of cache.keys()) {
    if (key.includes(keyPattern)) {
      cache.delete(key);
    }
  }
}

/**
 * GET request with caching support (stale-while-revalidate pattern)
 */
export async function cachedGet<T>(
  url: string,
  config?: AxiosRequestConfig & { cacheConfig?: CacheConfig }
): Promise<T> {
  const cacheKey = url + (config?.params ? JSON.stringify(config.params) : '');
  const ttl = config?.cacheConfig?.ttl ?? DEFAULT_CACHE_TTL[url] ?? 30000;

  // Check cache first
  const cached = getCached<T>(cacheKey, ttl);
  if (cached) {
    // Return cached data immediately (stale-while-revalidate could refresh in background)
    return cached;
  }

  // Fetch fresh data
  const response = await api.get<T>(url, config);
  const etag = response.headers['etag'] as string | undefined;
  
  setCache(cacheKey, response.data, etag);
  return response.data;
}

// ============================================
// Hotel API Wrapper
// ============================================

import {
  Customer,
  CreateCustomerDTO,
  UpdateCustomerDTO,
  Room,
  CreateRoomDTO,
  UpdateRoomDTO,
  Booking,
  CheckInDTO,
  CheckOutDTO,
  HotelPayment,
  CreateHotelPaymentDTO,
} from '../types/hotel';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  count?: number;
}

const hotelApi = {
  // Customers
  customers: {
    list: async (): Promise<Customer[]> => {
      const response = await api.get<ApiResponse<Customer[]>>('/hotel/customers/list');
      return response.data.data;
    },
    listPaginated: async (params?: {
      page?: number;
      limit?: number;
      search?: string;
    }): Promise<{
      data: Customer[];
      page: number;
      limit: number;
      totalCount: number;
      totalPages: number;
    }> => {
      const response = await api.get<ApiResponse<Customer[]> & {
        page: number;
        limit: number;
        totalCount: number;
        totalPages: number;
      }>('/hotel/customers/list', { params });
      return {
        data: response.data.data,
        page: response.data.page || 1,
        limit: response.data.limit || 25,
        totalCount: response.data.totalCount || 0,
        totalPages: response.data.totalPages || 1,
      };
    },
    getById: async (id: string): Promise<Customer> => {
      const response = await api.get<ApiResponse<Customer>>(`/hotel/customers/${id}`);
      return response.data.data;
    },
    create: async (data: CreateCustomerDTO): Promise<Customer> => {
      const response = await api.post<ApiResponse<Customer>>('/hotel/customers/create', data);
      return response.data.data;
    },
    update: async (id: string, data: UpdateCustomerDTO): Promise<Customer> => {
      const response = await api.put<ApiResponse<Customer>>(`/hotel/customers/${id}`, data);
      return response.data.data;
    },
    delete: async (id: string): Promise<Customer> => {
      const response = await api.delete<ApiResponse<Customer>>(`/hotel/customers/${id}`);
      return response.data.data;
    },
  },

  // Rooms
  rooms: {
    list: async (): Promise<Room[]> => {
      const response = await api.get<ApiResponse<Room[]>>('/hotel/rooms/list');
      return response.data.data;
    },
    listWithOccupants: async (): Promise<Room[]> => {
      const response = await api.get<ApiResponse<Room[]>>('/hotel/rooms/with-occupants');
      return response.data.data;
    },
    create: async (data: CreateRoomDTO): Promise<Room> => {
      const response = await api.post<ApiResponse<Room>>('/hotel/rooms/create', data);
      return response.data.data;
    },
    updateStatus: async (id: string, status: string): Promise<Room> => {
      const response = await api.patch<ApiResponse<Room>>(`/hotel/rooms/${id}/status`, { status });
      return response.data.data;
    },
    update: async (id: string, data: UpdateRoomDTO): Promise<Room> => {
      const response = await api.put<ApiResponse<Room>>(`/hotel/rooms/${id}`, data);
      return response.data.data;
    },
  },

  // Bookings
  bookings: {
    checkIn: async (data: CheckInDTO): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>('/hotel/bookings/checkin', data);
      return response.data.data;
    },
    checkOut: async (data: CheckOutDTO): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>('/hotel/bookings/checkout', data);
      return response.data.data;
    },
    earlyCheckout: async (id: string): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>(`/hotel/bookings/${id}/early-checkout`);
      return response.data.data;
    },
    getActive: async (): Promise<Booking[]> => {
      const response = await api.get<ApiResponse<Booking[]>>('/hotel/bookings/active');
      return response.data.data;
    },
    getHistory: async (): Promise<Booking[]> => {
      const response = await api.get<ApiResponse<Booking[]>>('/hotel/bookings/history');
      return response.data.data;
    },
    getAll: async (status?: 'ACTIVE' | 'CHECKED_OUT' | 'CANCELLED'): Promise<Booking[]> => {
      const params = status ? { status } : {};
      const response = await api.get<ApiResponse<Booking[]>>('/hotel/bookings', { params });
      return response.data.data;
    },
    getAllPaginated: async (params?: {
      status?: 'ACTIVE' | 'CHECKED_OUT' | 'CANCELLED';
      page?: number;
      limit?: number;
      search?: string;
      from?: string;
      to?: string;
    }): Promise<{
      data: Booking[];
      page: number;
      limit: number;
      totalCount: number;
      totalPages: number;
    }> => {
      const response = await api.get<ApiResponse<Booking[]> & {
        page: number;
        limit: number;
        totalCount: number;
        totalPages: number;
      }>('/hotel/bookings', { params });
      return {
        data: response.data.data,
        page: response.data.page || 1,
        limit: response.data.limit || 25,
        totalCount: response.data.totalCount || 0,
        totalPages: response.data.totalPages || 1,
      };
    },
    getById: async (id: string): Promise<Booking> => {
      const response = await api.get<ApiResponse<Booking>>(`/hotel/bookings/${id}`);
      return response.data.data;
    },
    getInvoice: async (id: string): Promise<any> => {
      const response = await api.get<ApiResponse<any>>(`/hotel/bookings/${id}/invoice`);
      return response.data.data;
    },
    addRoom: async (id: string, data: { roomId: string }): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>(`/hotel/bookings/${id}/add-room`, data);
      return response.data.data;
    },
    removeRoom: async (id: string, data: { roomId: string }): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>(`/hotel/bookings/${id}/remove-room`, data);
      return response.data.data;
    },
    addPayment: async (id: string, data: { amount: number; method: string; notes?: string }): Promise<Booking> => {
      const response = await api.post<ApiResponse<{ booking: Booking }>>(`/hotel/bookings/${id}/add-payment`, data);
      return response.data.data.booking;
    },
    addStayRating: async (id: string, data: { stars: number; notes?: string }): Promise<Booking> => {
      const response = await api.post<ApiResponse<{ booking: Booking }>>(`/hotel/bookings/${id}/rate-stay`, data);
      return response.data.data.booking;
    },
    cancel: async (id: string, reason: string): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>(`/hotel/bookings/${id}/cancel`, { reason });
      return response.data.data;
    },
    edit: async (id: string, data: { pricePerNight?: number; nights?: number; extraCharges?: number; customerId?: string; numberOfGuests?: number }): Promise<Booking> => {
      const response = await api.put<ApiResponse<Booking>>(`/hotel/bookings/${id}/edit`, data);
      return response.data.data;
    },
    generateInvoice: async (id: string): Promise<any> => {
      const response = await api.get<ApiResponse<any>>(`/hotel/bookings/${id}/invoice`);
      return response.data.data;
    },
    adjustStay: async (data: {
      bookingId: string;
      newCheckOutDate: string;
    }): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>('/hotel/bookings/adjust-stay', data);
      return response.data.data;
    },
  },

  // Payments
  payments: {
    add: async (data: CreateHotelPaymentDTO): Promise<HotelPayment> => {
      const response = await api.post<ApiResponse<HotelPayment>>('/hotel/payments/add', data);
      return response.data.data;
    },
    getByBookingId: async (bookingId: string): Promise<{ payments: HotelPayment[]; totalPaid: number }> => {
      const response = await api.get<ApiResponse<{ payments: HotelPayment[]; totalPaid: number }>>(
        `/hotel/payments/for-booking/${bookingId}`
      );
      return response.data.data;
    },
  },

  // Room Charges
  roomCharges: {
    add: async (data: {
      bookingId: string;
      customerName: string;
      items: Array<{ name: string; qty: number; price: number; total: number }>;
      total: number;
    }): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>('/hotel/bookings/add-room-charge', data);
      return response.data.data;
    },
  },

  // Invoice
  invoice: {
    get: async (bookingId: string): Promise<import('../types/hotel').InvoiceData> => {
      const response = await api.get<ApiResponse<import('../types/hotel').InvoiceData>>(`/hotel/bookings/${bookingId}/invoice`);
      return response.data.data;
    },
  },

  // Stay Reports
  stayReports: {
    getAll: async (params?: {
      page?: number;
      limit?: number;
      customerName?: string;
      roomNumber?: string;
      startDate?: string;
      endDate?: string;
    }): Promise<{ reports: StayReport[]; pagination: any }> => {
      const response = await api.get<ApiResponse<StayReport[]>>('/hotel/reports/stays', { params });
      return {
        reports: response.data.data,
        pagination: (response.data as any).pagination,
      };
    },
  },


  // Reports Summary
  reports: {
    getSummary: async (): Promise<any> => {
      const response = await api.get<ApiResponse<any>>('/hotel/reports/summary');
      return response.data.data;
    },
  },

  // Analytics
  analytics: {
    getV2: async (): Promise<any> => {
      const response = await api.get<ApiResponse<any>>('/hotel/reports/analytics/v2');
      return response.data.data;
    },
  },

  // Silent Check-In
  silentCheckin: {
    generateToken: async (): Promise<{ token: string; url: string }> => {
      const response = await api.get<ApiResponse<{ token: string; url: string }>>('/hotel/silent-checkin/generate-token');
      return response.data.data;
    },
    createRequest: async (data: {
      guestName: string;
      phone: string;
      aadhaar: string;
      address?: string;
      noOfGuests: number;
      reason: string;
      aadhaarImages: {
        frontUrl: string;
        backUrl?: string;
      };
    }): Promise<any> => {
      const response = await api.post<ApiResponse<any>>('/hotel/silent-checkin/request', data);
      return response.data.data;
    },
    getPending: async (): Promise<any[]> => {
      const response = await api.get<ApiResponse<any[]>>('/hotel/silent-checkin/pending');
      return response.data.data;
    },
    approve: async (id: string, data: {
      roomIds?: string[];
      roomId: string;
      expectedCheckOutAt: Date | string;
      pricePerNight?: number;
      notes?: string;
    }): Promise<any> => {
      const response = await api.post<ApiResponse<any>>(`/hotel/silent-checkin/${id}/approve`, data);
      return response.data.data;
    },
    reject: async (id: string): Promise<void> => {
      await api.post<ApiResponse<void>>(`/hotel/silent-checkin/${id}/reject`);
    },
  },

  // Manual Overrides (Admin Only) - Only ledger and room rate allowed
  override: {
    ledger: async (data: {
      bookingId: string;
      ledgerEntryId: string;
      newAmount: number;
      reason: string;
    }): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>('/hotel/override/ledger', data);
      return response.data.data;
    },
    roomRate: async (data: {
      bookingId: string;
      newPricePerNight: number;
      reason: string;
    }): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>('/hotel/override/room-rate', data);
      return response.data.data;
    },
  },

  // Checkout Manual Adjustment (Admin Only, Checkout Only)
  checkoutAdjustment: {
    apply: async (data: {
      bookingId: string;
      adjustmentType: 'discount' | 'adjustment';
      value: number;
      mode: 'flat' | 'percentage';
      direction?: 'increase' | 'decrease';
      reason: string;
    }): Promise<Booking> => {
      const response = await api.post<ApiResponse<Booking>>('/hotel/bookings/checkout/manual-adjustment', data);
      return response.data.data;
    },
  },

  // Booking adjustments
  reschedule: async (data: {
    bookingId: string;
    newCheckInDate: string;
    newCheckOutDate: string | null;
  }): Promise<Booking> => {
    const response = await api.post<ApiResponse<Booking>>('/hotel/bookings/reschedule', data);
    return response.data.data;
  },
};

// ============================================
// Notifications API
// ============================================

export const notifications = {
  getAll: async (limit?: number): Promise<{ notifications: Notification[]; unreadCount: number }> => {
    const response = await api.get<ApiResponse<Notification[]> & { unreadCount: number }>('/notifications', {
      params: { limit },
    });
    return {
      notifications: response.data.data,
      unreadCount: response.data.unreadCount || 0,
    };
  },
  getFiltered: async (params?: {
    page?: number;
    limit?: number;
    type?: string;
    severity?: string;
    isRead?: boolean;
    startDate?: string;
    endDate?: string;
  }): Promise<{ notifications: Notification[]; pagination: any }> => {
    const response = await api.get<ApiResponse<Notification[]>>('/notifications/filtered', { params });
    return {
      notifications: response.data.data,
      pagination: (response.data as any).pagination,
    };
  },
  markAsRead: async (id: string): Promise<Notification> => {
    const response = await api.patch<ApiResponse<Notification>>(`/notifications/${id}/read`);
    return response.data.data;
  },
  markAllAsRead: async (): Promise<{ modifiedCount: number }> => {
    const response = await api.patch<ApiResponse<{ modifiedCount: number }>>('/notifications/read-all');
    return response.data.data;
  },
  delete: async (id: string): Promise<void> => {
    await api.delete(`/notifications/${id}`);
  },
  checkOverdue: async (): Promise<void> => {
    await api.post<ApiResponse<void>>('/notifications/check-overdue');
  },
};

// Export hotel API
export const hotel = hotelApi;

// User Favorites API
export const favorites = {
  get: async (): Promise<string[]> => {
    const response = await api.get<ApiResponse<string[]>>('/user/favorites');
    return response.data.data;
  },
  add: async (routeId: string): Promise<string[]> => {
    const response = await api.post<ApiResponse<string[]>>('/user/favorites/add', { routeId });
    return response.data.data;
  },
  remove: async (routeId: string): Promise<string[]> => {
    const response = await api.post<ApiResponse<string[]>>('/user/favorites/remove', { routeId });
    return response.data.data;
  },
};

// ============================================
// Navbar Preferences API
// ============================================

export interface NavbarPreferences {
  openOnHover: boolean;
}

export const navbarPreferences = {
  get: async (): Promise<NavbarPreferences> => {
    const response = await api.get<ApiResponse<NavbarPreferences>>('/user/navbar-preferences');
    return response.data.data;
  },
  update: async (preferences: Partial<NavbarPreferences>): Promise<NavbarPreferences> => {
    const response = await api.put<ApiResponse<NavbarPreferences>>('/user/navbar-preferences', preferences);
    return response.data.data;
  },
};

// ============================================
// MiniMart Customers API
// ============================================

export const minimart = {
  customers: {
    list: async (): Promise<MiniMartCustomer[]> => {
      const response = await api.get<ApiResponse<MiniMartCustomer[]>>('/minimart/customers/list');
      return response.data.data;
    },
    listPaginated: async (params?: {
      page?: number;
      limit?: number;
      search?: string;
    }): Promise<{
      data: MiniMartCustomer[];
      page: number;
      limit: number;
      totalCount: number;
      totalPages: number;
    }> => {
      const response = await api.get<ApiResponse<MiniMartCustomer[]> & {
        page: number;
        limit: number;
        totalCount: number;
        totalPages: number;
      }>('/minimart/customers/list', { params });
      return {
        data: response.data.data,
        page: response.data.page || 1,
        limit: response.data.limit || 25,
        totalCount: response.data.totalCount || 0,
        totalPages: response.data.totalPages || 1,
      };
    },
    getById: async (id: string): Promise<MiniMartCustomer> => {
      const response = await api.get<ApiResponse<MiniMartCustomer>>(`/minimart/customers/${id}`);
      return response.data.data;
    },
    create: async (data: CreateMiniMartCustomerDTO): Promise<MiniMartCustomer> => {
      const response = await api.post<ApiResponse<MiniMartCustomer>>('/minimart/customers/create', data);
      return response.data.data;
    },
    update: async (id: string, data: UpdateMiniMartCustomerDTO): Promise<MiniMartCustomer> => {
      const response = await api.put<ApiResponse<MiniMartCustomer>>(`/minimart/customers/${id}`, data);
      return response.data.data;
    },
    delete: async (id: string): Promise<MiniMartCustomer> => {
      const response = await api.delete<ApiResponse<MiniMartCustomer>>(`/minimart/customers/${id}`);
      return response.data.data;
    },
  },
  purchases: {
    getAll: async (): Promise<Purchase[]> => {
      const response = await api.get<ApiResponse<Purchase[]>>('/minimart/purchases');
      return response.data.data;
    },
    getAllPaginated: async (params?: {
      page?: number;
      limit?: number;
      search?: string;
      from?: string;
      to?: string;
      status?: string;
    }): Promise<{
      data: Purchase[];
      page: number;
      limit: number;
      totalCount: number;
      totalPages: number;
    }> => {
      const response = await api.get<ApiResponse<Purchase[]> & {
        page: number;
        limit: number;
        totalCount: number;
        totalPages: number;
      }>('/minimart/purchases', { params });
      return {
        data: response.data.data,
        page: response.data.page || 1,
        limit: response.data.limit || 25,
        totalCount: response.data.totalCount || 0,
        totalPages: response.data.totalPages || 1,
      };
    },
    getById: async (id: string): Promise<Purchase> => {
      const response = await api.get<ApiResponse<Purchase>>(`/minimart/purchases/${id}`);
      return response.data.data;
    },
    getByCustomerId: async (customerId: string): Promise<Purchase[]> => {
      const response = await api.get<ApiResponse<Purchase[]>>(`/minimart/purchases/customer/${customerId}`);
      return response.data.data;
    },
  },
};

// ============================================
// Invoices API
// ============================================

export const invoices = {
  list: async (): Promise<Invoice[]> => {
    const response = await api.get<ApiResponse<Invoice[]>>('/invoices/list');
    return response.data.data;
  },
  listPaginated: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    type?: 'hotel' | 'minimart';
    from?: string;
    to?: string;
  }): Promise<{
    data: Invoice[];
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  }> => {
    const response = await api.get<ApiResponse<Invoice[]> & {
      page: number;
      limit: number;
      totalCount: number;
      totalPages: number;
    }>('/invoices/list', { params });
    return {
      data: response.data.data,
      page: response.data.page || 1,
      limit: response.data.limit || 25,
      totalCount: response.data.totalCount || 0,
      totalPages: response.data.totalPages || 1,
    };
  },
  getById: async (id: string): Promise<Invoice> => {
    const response = await api.get<ApiResponse<Invoice>>(`/invoices/${id}`);
    return response.data.data;
  },
};

// ============================================
// Audit Log API
// ============================================

export interface AuditLog {
  _id: string;
  userId: {
    _id: string;
    username: string;
    nickname?: string;
  };
  userRole: 'admin' | 'staff';
  action: string;
  resourceType: string;
  resourceId: string;
  changes?: {
    before?: any;
    after?: any;
  };
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
  createdAt: string;
}

export const auditLogs = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    userId?: string;
    userRole?: 'admin' | 'staff';
    action?: string;
    resourceType?: string;
    resourceId?: string;
    from?: string;
    to?: string;
  }): Promise<{
    logs: AuditLog[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }> => {
    const response = await api.get<ApiResponse<AuditLog[]> & {
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>('/audit-logs', { params });
    return {
      logs: response.data.data,
      pagination: response.data.pagination,
    };
  },
  getByResource: async (resourceType: string, resourceId: string): Promise<AuditLog[]> => {
    const response = await api.get<ApiResponse<AuditLog[]>>(`/audit-logs/${resourceType}/${resourceId}`);
    return response.data.data;
  },
};

// ============================================
// Staff Management API
// ============================================

export interface Staff {
  _id: string;
  username: string;
  nickname?: string;
  email?: string;
  phone?: string;
  role: 'admin' | 'staff';
  isActive: boolean;
  createdBy?: { _id: string; username: string } | null;
  deletedBy?: { _id: string; username: string } | null;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffData {
  username: string;
  password: string;
  confirmPassword?: string;
  nickname?: string;
  email?: string;
  phone?: string;
}

export interface UpdateStaffData {
  nickname?: string;
  email?: string;
  phone?: string;
}

export const staff = {
  getAll: async (): Promise<Staff[]> => {
    const response = await api.get<{ success: boolean; staff: Staff[] }>('/auth/staff');
    return response.data.staff;
  },
  getById: async (id: string): Promise<Staff> => {
    const response = await api.get<{ success: boolean; staff: Staff }>(`/auth/staff/${id}`);
    return response.data.staff;
  },
  create: async (data: CreateStaffData): Promise<Staff> => {
    const response = await api.post<{ success: boolean; staff: Staff; message?: string }>('/auth/staff/create', {
      username: data.username,
      password: data.password,
      nickname: data.nickname,
      email: data.email,
      phone: data.phone,
    });
    return response.data.staff;
  },
  update: async (id: string, data: UpdateStaffData): Promise<Staff> => {
    const response = await api.put<{ success: boolean; staff: Staff; message?: string }>(`/auth/staff/${id}`, data);
    return response.data.staff;
  },
  delete: async (id: string): Promise<void> => {
    await api.delete<{ success: boolean; message?: string }>(`/auth/staff/${id}`);
  },
};

// ============================================
// Auth API (Profile & Password Reset)
// ============================================

export const auth = {
  // Get current user profile
  getProfile: async (): Promise<{
    _id: string;
    username: string;
    nickname?: string;
    email?: string;
    phone?: string;
    gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
    bio?: string;
    profileImage?: string;
    github?: string;
    linkedin?: string;
    portfolio?: string;
    favorites: string[];
    createdAt: string;
    updatedAt: string;
  }> => {
    const response = await api.get<{
      success: boolean;
      admin: {
        _id: string;
        username: string;
        nickname?: string;
        email?: string;
        phone?: string;
        gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
        bio?: string;
        profileImage?: string;
        github?: string;
        linkedin?: string;
        portfolio?: string;
        favorites: string[];
        createdAt: string;
        updatedAt: string;
      };
    }>('/auth/me');
    return response.data.admin;
  },

  // Update profile
  updateProfile: async (data: {
    nickname?: string;
    email?: string;
    phone?: string;
    gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
    bio?: string;
    profileImage?: string;
    github?: string;
    linkedin?: string;
    portfolio?: string;
  }): Promise<{
    _id: string;
    username: string;
    nickname?: string;
    email?: string;
    phone?: string;
    gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
    bio?: string;
    profileImage?: string;
    github?: string;
    linkedin?: string;
    portfolio?: string;
    favorites: string[];
    createdAt: string;
    updatedAt: string;
  }> => {
    const response = await api.put<{
      success: boolean;
      admin: {
        _id: string;
        username: string;
        nickname?: string;
        email?: string;
        phone?: string;
        gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
        bio?: string;
        profileImage?: string;
        github?: string;
        linkedin?: string;
        portfolio?: string;
        favorites: string[];
        createdAt: string;
        updatedAt: string;
      };
    }>('/auth/profile', data);
    return response.data.admin;
  },

  // Forgot password
  forgotPassword: async (username: string): Promise<void> => {
    await api.post<ApiResponse<void>>('/auth/forgot-password', { username });
  },

  // Reset password
  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    await api.post<ApiResponse<void>>('/auth/reset-password', { token, newPassword });
  },
};

export default api;
