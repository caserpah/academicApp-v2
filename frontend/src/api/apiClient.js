import axios from 'axios';

/**
 * API Client centralizado para la aplicación.
 * Configura una instancia de Axios con:
 *  - Base URL desde variables de entorno.
 *  - Interceptor de solicitud para adjuntar token JWT.
 *  - Interceptor de respuesta para manejar errores 401/403 globalmente.
 *
 * Uso:
 *   import apiClient from '@/api/ApiClient';
 *   apiClient.get('/colegios');
 */

// Define las URLs de la API
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Interceptor de Solicitudes: Adjunta el token JWT (userToken) a cada petición
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('userToken'); // Usamos la clave correcta

        // Adjunta el token solo si existe y la URL no es la de login, verificación de OTP o onboarding (rutas públicas)
        const rutasPublicas = ['/auth/login', '/auth/verify-otp', '/auth/onboarding'];
        const esRutaPublica = rutasPublicas.some(ruta => config.url?.endsWith(ruta));

        if (token && !esRutaPublica) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Interceptor de Respuestas: Maneja errores globales de autenticación (401)
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        // Cerrar sesión si el token expiró o no es válido (401)
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('userToken');
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        // Propaga el error para que los servicios o componentes puedan manejarlo también
        return Promise.reject(error);
    }
);

export default apiClient;