import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request Interceptor ──────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('worker_token') || localStorage.getItem('contractor_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor ────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isGovt = url.startsWith('/govt/');
    if (error.response?.status === 401 && !isGovt) {
      localStorage.removeItem('worker_token');
      localStorage.removeItem('worker_data');
      localStorage.removeItem('contractor_token');
      localStorage.removeItem('contractor_data');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ── Workers ──────────────────────────────────────────────
export const workerAPI = {
  register: (data) => api.post('/workers/register', data),
  sendOTP: (phone) => api.post('/auth/send-otp', { phone }),
  verifyOTP: (phone, otp) => api.post('/auth/verify-otp', { phone, otp }),
  getByPhone: (phone) => api.get(`/workers/phone/${phone}`),
  getById: (id) => api.get(`/workers/${id}`),
  getPublic: (id) => api.get(`/workers/${id}/public`),
  updatePhone: (id, data) => api.put(`/workers/${id}/phone`, data),
  getCard: (id) => api.get(`/workers/${id}/card`, { responseType: 'blob' }),
};

// ── CSC ──────────────────────────────────────────────────
export const cscAPI = {
  register: (data) => api.post('/csc/register', data),
};

// ── Attendance ───────────────────────────────────────────
export const attendanceAPI = {
  missedCall: (data) => api.post('/attendance/missed-call', data),
  qrScan: (data) => api.post('/attendance/qr-scan', data),
  supervisorMark: (data) => api.post('/attendance/supervisor-mark', data),
  getToday: (siteId) => api.get(`/attendance/today/${siteId}`),
  getWorker: (workerId) => api.get(`/attendance/${workerId}`),
};

// ── Wages ────────────────────────────────────────────────
export const wageAPI = {
  getHistory: (workerId, page = 1) => api.get(`/wages/${workerId}?page=${page}`),
  getReceipt: (receiptId) => api.get(`/wages/receipt/${receiptId}`),
  getEarnedToday: (workerId) => api.get(`/wages/${workerId}/earned-today`),
};

// ── Disputes ─────────────────────────────────────────────
export const disputeAPI = {
  create: (data) => api.post('/disputes/create', data),
  get: (id) => api.get(`/disputes/${id}`),
  getByWorker: (workerId) => api.get(`/disputes/worker/${workerId}`),
  getBySite: (siteId) => api.get(`/disputes/site/${siteId}`),
  respond: (id, data) => api.put(`/disputes/${id}/respond`, data),
  advanceClock: (data) => api.post('/disputes/demo/advance-clock', data),
};

// ── Advances ─────────────────────────────────────────────
export const advanceAPI = {
  getEligibility: (workerId) => api.get(`/advance/${workerId}/eligible`),
  request: (data) => api.post('/advance/request', data),
  getHistory: (workerId) => api.get(`/advance/${workerId}/history`),
};

// ── BOCW ──────────────────────────────────────────────────
export const bocwAPI = {
  getWorker: (workerId) => api.get(`/bocw/worker/${workerId}`),
  getSite: (siteId) => api.get(`/bocw/site/${siteId}`),
  notifyApproaching: (siteId) => api.post(`/bocw/notify-approaching/${siteId}`),
};

// ── Schemes ──────────────────────────────────────────────
export const schemeAPI = {
  getEligible: (workerId) => api.get(`/schemes/eligible/${workerId}`),
  optOut: (workerId) => api.post(`/schemes/optout/${workerId}`),
  runCheck: () => api.post('/schemes/run-check'),
};

// ── SOS ──────────────────────────────────────────────────
export const sosAPI = {
  trigger: (data) => api.post('/sos/trigger', data),
  getLog: (workerId) => api.get(`/sos/log/${workerId}`),
  getSite: (siteId) => api.get(`/sos/site/${siteId}`),
};

// ── Jobs ──────────────────────────────────────────────────
export const jobAPI = {
  post: (data) => api.post('/jobs/post', data),
  match: (workerId) => api.get(`/jobs/match/${workerId}`),
  accept: (data) => api.post('/jobs/accept', data),
  fairRate: (district, skill) => api.get(`/jobs/fair-rate/${district}/${skill}`),
};

// ── Sites ─────────────────────────────────────────────────
export const siteAPI = {
  getQR: (siteId) => api.get(`/sites/${siteId}/qr`),
};

// ── Supervisor ───────────────────────────────────────────
export const supervisorAPI = {
  generateOTP: (data) => api.post('/supervisor/otp/generate', data),
  verifyOTP: (data) => api.post('/supervisor/otp/verify', data),
  getWorkers: (siteId) => api.get(`/supervisor/site/${siteId}/workers`),
  getWeather: (siteId) => api.get(`/supervisor/weather/${siteId}`),
  acknowledgeWeather: (data) => api.post('/supervisor/weather/acknowledge', data),
};

// ── Contractor ───────────────────────────────────────────
export const contractorAPI = {
  register: (data) => api.post('/contractor/register', data),
  login: (data) => api.post('/contractor/login', data),
  getDashboard: (id) => api.get(`/contractor/dashboard/${id}`),
  getAuditFlags: (id) => api.get(`/contractor/audit-flags/${id}`),
  resolveAuditFlag: (flagId, data) => api.put(`/contractor/audit-flags/${flagId}/resolve`, data),
  verifyGSTIN: (gstin) => api.get(`/contractor/verify-gstin/${gstin}`),
  uploadLicense: (formData) => api.post('/contractor/license/upload', formData),
  getInvoice: (siteId, date) => api.get(`/contractor/invoice/${siteId}/${date}`, { responseType: 'blob' }),
};

// ── Payments ─────────────────────────────────────────────
export const paymentAPI = {
  getToday: (siteId) => api.get(`/payments/today/${siteId}`),
  pay: (data) => api.post('/payments/pay', data),
  hold: (data) => api.post('/payments/hold', data),
};

// ── Government ───────────────────────────────────────────
const govtAxios = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});
govtAxios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('govt_token');
    if (token) config.headers['x-govt-token'] = token;
    return config;
  },
  (error) => Promise.reject(error)
);

export const govtAPI = {
  getOverview: () => govtAxios.get('/govt/overview'),
  getWorkersByDistrict: () => govtAxios.get('/govt/workers/by-district'),
  getBOCWFunnel: () => govtAxios.get('/govt/bocw/funnel'),
  getDisputesByContractor: () => govtAxios.get('/govt/disputes/by-contractor'),
  getSchemes: () => govtAxios.get('/govt/schemes/enrollment'),
  exportCSV: () => `${BASE_URL}/govt/export/csv`,
  getAllAuditFlags: () => govtAxios.get('/audit/all-flags'),
};

// ── Ratings / Reviews ─────────────────────────────────────
export const ratingAPI = {
  submitRating: (data) => api.post('/ratings/submit', data),
  getRatings: (contractorId) => api.get(`/ratings/contractor/${contractorId}`),
  leaderboard: () => api.get('/ratings/leaderboard'),
};

// ── Demo ──────────────────────────────────────────────────
export const demoAPI = {
  simulateMissedCall: (data) => api.post('/demo/simulate-missed-call', data, {
    headers: { 'x-demo-password': import.meta.env.VITE_DEMO_PASSWORD || 'laborlink2024' }
  }),
  simulateCheckout: (data) => api.post('/demo/simulate-checkout', data, {
    headers: { 'x-demo-password': import.meta.env.VITE_DEMO_PASSWORD || 'laborlink2024' }
  }),
  triggerBOCW90: (data) => api.post('/demo/trigger-bocw-90', data, {
    headers: { 'x-demo-password': import.meta.env.VITE_DEMO_PASSWORD || 'laborlink2024' }
  }),
  reset: () => api.post('/demo/reset', {}, {
    headers: { 'x-demo-password': import.meta.env.VITE_DEMO_PASSWORD || 'laborlink2024' }
  }),
};

export default api;
export { govtAxios };
