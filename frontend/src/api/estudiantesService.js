import apiClient from "./apiClient.js";
import { parseError } from "../utils/errorHandler.js";

const ENDPOINT = "/api/estudiantes";

const crearAdvertenciaLocal = (message, title = "Atención") => {
    const warning = new Error(message);
    warning.alertType = "warning";
    warning.title = title;
    return warning;
};

/**
 * Listar Estudiantes (Buscador)
 * Permite buscar por documento, nombre, código, etc.
 */
export const listarEstudiantes = async (params = {}) => {
    try {
        const response = await apiClient.get(ENDPOINT, { params });
        const apiData = response.data;

        if (apiData.status !== "success") {
            throw crearAdvertenciaLocal(
                apiData.message || "No se pudo obtener el listado de estudiantes."
            );
        }

        return apiData.data; // Retorna { items: [...], total: ... }
    } catch (error) {
        if (error?.alertType) throw error;
        throw parseError(error, "No se pudo cargar el listado de estudiantes.");
    }
};

/**
 * Obtener Estudiante por ID
 * Útil para validar o mostrar detalles antes de matricular.
 */
export const obtenerEstudiante = async (id, params = {}) => {
    try {
        const response = await apiClient.get(`${ENDPOINT}/${id}`, { params });
        const apiData = response.data;
        return apiData.data;
    } catch (error) {
        throw parseError(error, "No se pudieron cargar los datos del estudiante.");
    }
};

/**
 * Crear Estudiante
 */
export const crearEstudiante = async (data) => {
    try {
        const response = await apiClient.post(ENDPOINT, data);
        return response.data;
    } catch (error) {
        throw parseError(error, "No se pudo registrar el estudiante.");
    }
};

/**
 * Actualizar Estudiante
 */
export const actualizarEstudiante = async (id, data) => {
    try {
        const response = await apiClient.put(`${ENDPOINT}/${id}`, data);
        return response.data;
    } catch (error) {
        throw parseError(error, "No se pudieron guardar los cambios del estudiante.");
    }
};

/**
 * Eliminar Estudiante
 */
export const eliminarEstudiante = async (id) => {
    try {
        const response = await apiClient.delete(`${ENDPOINT}/${id}`);
        return response.data;
    } catch (error) {
        throw parseError(error, "No se pudo eliminar el estudiante.");
    }
};