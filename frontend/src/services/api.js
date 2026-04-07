import axios from 'axios';

let authTokenGetter = null;

export const setAuthTokenGetter = (getter) => {
  authTokenGetter = getter;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

api.interceptors.request.use(async (config) => {
  const token =
    (authTokenGetter ? await authTokenGetter() : null) ||
    localStorage.getItem('axisToken');

  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
