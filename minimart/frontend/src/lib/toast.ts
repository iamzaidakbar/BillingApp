import toast, { ToastOptions } from 'react-hot-toast';

// Default toast options
const defaultOptions: ToastOptions = {
  duration: 3000,
  position: 'top-right',
};

// Custom styled toasts for MiniMart
export const showToast = {
  /**
   * Success toast - for completed actions
   */
  success: (message: string, options?: ToastOptions) => {
    return toast.success(message, {
      ...defaultOptions,
      ...options,
      style: {
        background: '#064e3b',
        color: '#d1fae5',
        border: '1px solid #059669',
      },
      iconTheme: {
        primary: '#10b981',
        secondary: '#d1fae5',
      },
    });
  },

  /**
   * Error toast - for failed actions
   */
  error: (message: string, options?: ToastOptions) => {
    return toast.error(message, {
      ...defaultOptions,
      duration: 4000,
      ...options,
      style: {
        background: '#7f1d1d',
        color: '#fecaca',
        border: '1px solid #dc2626',
      },
      iconTheme: {
        primary: '#ef4444',
        secondary: '#fecaca',
      },
    });
  },

  /**
   * Warning toast - for cautionary messages
   */
  warning: (message: string, options?: ToastOptions) => {
    return toast(message, {
      ...defaultOptions,
      ...options,
      icon: '⚠️',
      style: {
        background: '#78350f',
        color: '#fef3c7',
        border: '1px solid #d97706',
      },
    });
  },

  /**
   * Info toast - for informational messages
   */
  info: (message: string, options?: ToastOptions) => {
    return toast(message, {
      ...defaultOptions,
      ...options,
      icon: 'ℹ️',
      style: {
        background: '#1e3a5f',
        color: '#bfdbfe',
        border: '1px solid #3b82f6',
      },
    });
  },

  /**
   * Loading toast - for async operations
   */
  loading: (message: string) => {
    return toast.loading(message, {
      ...defaultOptions,
      style: {
        background: '#1e293b',
        color: '#e2e8f0',
        border: '1px solid #475569',
      },
    });
  },

  /**
   * Dismiss a specific toast or all toasts
   */
  dismiss: (toastId?: string) => {
    if (toastId) {
      toast.dismiss(toastId);
    } else {
      toast.dismiss();
    }
  },

  /**
   * Promise toast - for async operations with automatic success/error
   */
  promise: <T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string;
      error: string;
    }
  ) => {
    return toast.promise(promise, messages, {
      ...defaultOptions,
      style: {
        background: '#1e293b',
        color: '#e2e8f0',
        border: '1px solid #475569',
      },
      success: {
        style: {
          background: '#064e3b',
          color: '#d1fae5',
          border: '1px solid #059669',
        },
      },
      error: {
        style: {
          background: '#7f1d1d',
          color: '#fecaca',
          border: '1px solid #dc2626',
        },
      },
    });
  },
};

export default showToast;

