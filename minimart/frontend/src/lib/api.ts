import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add admin secret to all requests
api.interceptors.request.use((config) => {
  const adminSecret = import.meta.env.VITE_ADMIN_SECRET;
  if (adminSecret) {
    config.headers['x-admin-secret'] = adminSecret;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'An error occurred';
    console.error('API Error:', message);
    return Promise.reject(error);
  }
);

export default api;

