import axios from 'axios';

// In production the API lives on another domain (Render). Set VITE_API_URL there, e.g. https://hireflow-api.onrender.com
// In local dev leave it unset: Vite proxies /api and /socket.io to localhost:5000.
export const SERVER_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const API_BASE = `${SERVER_URL}/api`;

let accessToken = null;
let onAuthFailure = () => {};

export const setAccessToken = (t) => { accessToken = t; };
export const getAccessToken = () => accessToken;
export const setAuthFailureHandler = (fn) => { onAuthFailure = fn; };

const api = axios.create({ baseURL: API_BASE, withCredentials: true });

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        // one shared refresh for all concurrent 401s
        refreshing = refreshing || axios.post(`${API_BASE}/auth/refresh`, null, { withCredentials: true }).finally(() => { refreshing = null; });
        const { data } = await refreshing;
        accessToken = data.accessToken;
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch {
        accessToken = null;
        onAuthFailure();
      }
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || (err?.request && !err?.response ? 'Cannot reach the server.' : fallback);

export const fieldErrors = (err) => {
  const out = {};
  (err?.response?.data?.details || []).forEach((d) => { if (d.field) out[d.field] = d.message; });
  return out;
};

export default api;
