import axios from 'axios';
import sesionService from './sesion.service';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const esPeticionDeLogin = error.config?.url?.includes('/login');
    if (error.response?.status === 401 && !esPeticionDeLogin) {
      sesionService.cerrarSesion();
    }
    return Promise.reject(error);
  },
);

export default api;
