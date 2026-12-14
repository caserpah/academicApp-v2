import apiClient from './apiClient.js';
import { parseError } from "../utils/errorHandler.js";

/**
 * Servicio de gestión de Áreas Académicas
 */

const AREAS_ENDPOINT = '/api/areas';
const VIGENCIAS_ENDPOINT = '/api/vigencias';

const crearAdvertenciaLocal = (message, title = "Configuración requerida") => {
    const warning = new Error(message);
    warning.alertType = "warning";
    warning.title = title;
    return warning;
};

/* -------------------------------------------------------------------------- */
/* Funciones principales del servicio                                      */
/* -------------------------------------------------------------------------- */

// Obtiene todas las áreas y la vigencia activa con PAGINACIÓN
export const fetchInitialData = async (params = {}) => {
    try {
        const vigenciasResponse = await apiClient.get(VIGENCIAS_ENDPOINT);
        const vigenciasApi = vigenciasResponse.data;

        if (vigenciasApi.status !== 'success' || !vigenciasApi.data) {
            throw crearAdvertenciaLocal(
                vigenciasApi.message || 'No fue posible consultar los años lectivos disponibles.'
            );
        }

        const vigenciasItems = vigenciasApi.data.items;

        if (!Array.isArray(vigenciasItems) || vigenciasItems.length === 0) {
            throw crearAdvertenciaLocal(
                "Aún no hay años lectivos registrados. Crea y activa una vigencia antes de gestionar las áreas.",
                "Sin año lectivo"
            );
        }

        // Buscar vigencia activa
        const vigenciaActiva = vigenciasItems.find(v => v.activa === true);

        if (!vigenciaActiva) {
            throw crearAdvertenciaLocal(
                "No hay un año lectivo activo en este momento. Activa una vigencia para continuar.",
                "Año lectivo inactivo"
            );
        }

        const { page = 1, limit = 10, search = '' } = params;

        // Obtener las áreas de esa vigencia pasando los params
        const areasResponse = await apiClient.get(AREAS_ENDPOINT, {
            params: {
                vigenciaId: vigenciaActiva.id,
                page,
                limit,
                search
            }
        });

        const areasApi = areasResponse.data;
        const responseData = (areasApi.status === 'success' && areasApi.data) ? areasApi.data : {};

        // Retornar estructura completa (items + pagination + vigencia)
        return {
            items: responseData.items || [],
            pagination: responseData.pagination || {},
            vigencia: vigenciaActiva
        };

    } catch (error) {
        if (error?.alertType) throw error;
        throw parseError(error, "No se pudieron cargar las áreas académicas.");
    }
};

/**
 * Crea una nueva área
 */
export const crearArea = async (areaData) => {
    try {
        const response = await apiClient.post(AREAS_ENDPOINT, areaData);
        const apiData = response.data;

        if (apiData.status !== 'success') {
            throw crearAdvertenciaLocal(apiData.message || 'No se pudo registrar el área.');
        }

        return apiData.data;
    } catch (error) {
        if (error?.alertType) throw error;
        throw parseError(error, "No se pudo registrar el área.");
    }
};

/**
 * Actualiza un área existente
 */
export const actualizarArea = async (id, areaData) => {
    try {
        const response = await apiClient.put(`${AREAS_ENDPOINT}/${id}`, areaData);
        const apiData = response.data;

        if (apiData.status !== 'success') {
            throw crearAdvertenciaLocal(apiData.message || 'No se pudieron guardar los cambios del área.');
        }

        return apiData.data;
    } catch (error) {
        if (error?.alertType) throw error;
        throw parseError(error, "No se pudieron guardar los cambios del área.");
    }
};

/**
 * Elimina un área
 */
export const eliminarArea = async (id) => {
    try {
        const response = await apiClient.delete(`${AREAS_ENDPOINT}/${id}`);
        const apiData = response.data;

        if (apiData.status !== 'success') {
            throw crearAdvertenciaLocal(apiData.message || 'No se pudo eliminar el área.');
        }

        return apiData.message || 'Área eliminada correctamente.';
    } catch (error) {
        if (error?.alertType) throw error;
        throw parseError(error, 'No se pudo eliminar el área.');
    }
};