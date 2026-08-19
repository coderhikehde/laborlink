import api from './api';

export const sendOTP = async (phone) => {
  const { data } = await api.post('/auth/send-otp', { phone });
  return data;
};

export const verifyOTP = async (phone, otp) => {
  const { data } = await api.post('/auth/verify-otp', { phone, otp });
  return data;
};

export const generateSiteOTP = async (siteId, contractorId) => {
  const { data } = await api.post('/supervisor/otp/generate', { siteId, contractorId });
  return data;
};

export const verifySiteOTP = async (siteId, otp, workerId) => {
  const { data } = await api.post('/supervisor/otp/verify', { siteId, otp, workerId, verifiedBy: 'otp' });
  return data;
};
