import axios from 'axios';

export function getOrCreateGuestCartId(): string {
  let guestCartId = localStorage.getItem('guestCartId');
  if (!guestCartId) {
    guestCartId = typeof crypto.randomUUID === 'function' 
      ? crypto.randomUUID() 
      : 'guest-' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('guestCartId', guestCartId);
  }
  return guestCartId;
}

export const apiClient = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const guestCartId = getOrCreateGuestCartId();
  config.headers['X-Guest-Cart-Id'] = guestCartId;

  const correlationId = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : 'req-' + Math.random().toString(36).substring(2, 15);
  config.headers['X-Correlation-ID'] = correlationId;

  return config;
});

// Refresh token interceptor
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/register')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => apiClient(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await apiClient.post('/auth/refresh');
        processQueue(null);
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        localStorage.removeItem('auth_user');
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
