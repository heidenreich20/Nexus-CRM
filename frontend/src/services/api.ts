import axios from 'axios';
import type { Property, Tenant, Payment, DashboardStats } from '../types';

const api = axios.create({
  baseURL: 'http://localhost:4000/api/v1',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const user = localStorage.getItem('crm_user');
  if (user) {
    const token = localStorage.getItem('crm_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('crm_user');
      localStorage.removeItem('crm_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ success: boolean; data: { token: string; agent: { id: string; name: string; email: string; role: string } } }>('/auth/login', { email, password }),
  me: () =>
    api.get<{ success: boolean; data: { sub: string; email: string; role: string; name: string } }>('/auth/me'),
};

export const dashboardApi = {
  stats: () =>
    api.get<{ success: boolean; data: DashboardStats }>('/dashboard/stats'),
};

export const propertiesApi = {
  list: (params?: { status?: string; city?: string; search?: string }) =>
    api.get<{ success: boolean; data: Property[] }>('/properties', { params }),
  get: (id: string) =>
    api.get<{ success: boolean; data: Property }>(`/properties/${id}`),
  create: (data: Partial<Property>) =>
    api.post<{ success: boolean; data: Property }>('/properties', data),
  update: (id: string, data: Partial<Property>) =>
    api.put<{ success: boolean; data: Property }>(`/properties/${id}`, data),
  remove: (id: string) =>
    api.delete(`/properties/${id}`),
};

export const tenantsApi = {
  list: (params?: { status?: string; search?: string }) =>
    api.get<{ success: boolean; data: Tenant[] }>('/tenants', { params }),
  get: (id: string) =>
    api.get<{ success: boolean; data: Tenant }>(`/tenants/${id}`),
  create: (data: Partial<Tenant>) =>
    api.post<{ success: boolean; data: Tenant }>('/tenants', data),
  update: (id: string, data: Partial<Tenant>) =>
    api.put<{ success: boolean; data: Tenant }>(`/tenants/${id}`, data),
  terminate: (id: string, data: { reason: string }) => 
  api.post(`/tenants/${id}/terminate`, data),
};

export const paymentsApi = {
  list: (params?: { status?: string; tenantId?: string; propertyId?: string }) =>
    api.get<{ success: boolean; data: Payment[] }>('/payments', { params }),
  updateStatus: (id: string, status: string, paidDate?: string) =>
    api.patch(`/payments/${id}/status`, { status, paidDate }),
  stats: () =>
    api.get('/payments/stats'),
};

export default api;