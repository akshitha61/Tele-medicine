// ============================================================
// src/utils/api.js - Centralized API Client
// ============================================================

import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' }
});

// ─── Request Interceptor: Attach JWT ─────────────────────────
API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}, error => Promise.reject(error));

// ─── Response Interceptor: Handle 401 ─────────────────────────
API.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ─────────────────────────────────────────────────
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  updateProfile:    (data) => API.put('/auth/profile', data),
  changePassword:   (data) => API.put('/auth/password', data)
};

// ─── Appointments API ─────────────────────────────────────────
export const appointmentsAPI = {
  getDoctors: (params) => API.get('/appointments/doctors', { params }),
  book: (data) => API.post('/appointments', data),
  getMyAppointments: (params) => API.get('/appointments/my', { params }),
  getAll: () => API.get('/appointments'),
  getById: (id) => API.get(`/appointments/${id}`),
  updateStatus: (id, status) => API.put(`/appointments/${id}/status`, { status }),
  sendChat: (id, message) => API.post(`/appointments/${id}/chat`, { message })
};

// ─── Prescriptions API ────────────────────────────────────────
export const prescriptionsAPI = {
  create: (data) => API.post('/prescriptions', data),
  getMy: () => API.get('/prescriptions/my'),
  getAll: () => API.get('/prescriptions'),
  getById: (id) => API.get(`/prescriptions/${id}`),
  getPatientHistory: (patientId) => API.get(`/prescriptions/patient/${patientId}`)
};

// ─── Pharmacy API ─────────────────────────────────────────────
export const pharmacyAPI = {
  getMedicines: (params) => API.get('/pharmacy/medicines', { params }),
  getMedicineById: (id) => API.get(`/pharmacy/medicines/${id}`),
  addMedicine: (data) => API.post('/pharmacy/medicines', data),
  updateMedicine: (id, data) => API.put(`/pharmacy/medicines/${id}`, data),
  updateStock: (id, data) => API.patch(`/pharmacy/medicines/${id}/stock`, data),
  deleteMedicine: (id) => API.delete(`/pharmacy/medicines/${id}`),
  placeOrder: (data) => API.post('/pharmacy/orders', data),
  getMyOrders: () => API.get('/pharmacy/orders/my'),
  getAllOrders: () => API.get('/pharmacy/orders'),
  updateOrderStatus: (id, status) => API.put(`/pharmacy/orders/${id}/status`, { status })
};

// ─── Blood Bank API ───────────────────────────────────────────
export const bloodBankAPI = {
  getAll: () => API.get('/bloodbank'),
  requestBlood: (data) => API.post('/bloodbank/request', data),
  getAllRequests: () => API.get('/bloodbank/admin/requests'),
  updateStock: (bloodGroup, data) => API.put(`/bloodbank/${encodeURIComponent(bloodGroup)}/stock`, data),
  updateRequest: (bloodGroup, requestId, status) =>
    API.patch(`/bloodbank/${encodeURIComponent(bloodGroup)}/requests/${requestId}`, { status })
};

// ─── Users API ────────────────────────────────────────────────
export const usersAPI = {
  getAll: (params) => API.get('/users', { params }),
  getStats: () => API.get('/users/stats'),
  toggleStatus: (id) => API.put(`/users/${id}/toggle`)
};

// ─── Video API ────────────────────────────────────────────────
export const videoAPI = {
  getRoomInfo: (appointmentId) => API.get(`/video/room/${appointmentId}`)
};

export default API;
