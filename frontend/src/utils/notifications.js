import Swal from "sweetalert2";
import { parseError, parseBlobError } from "./errorHandler.js";

/**
 * Notificación genérica.
 */
export const showNotification = async (title, message, icon = "info", options = {}) => {
    // Soporte para listas de errores o texto plano
    const html = Array.isArray(message)
        ? `<ul style="list-style:none !important; padding:0; margin:0; text-align:left;">${message
            .map((msg) => `<li style="margin-bottom:4px;">• ${msg}</li>`)
            .join("")}</ul>`
        : message;

    const swalConfig = {
        icon,
        title,
        html,
        confirmButtonColor: "#4f46e5",
        confirmButtonText: options.confirmButtonText || "Aceptar",
        showCloseButton: true,
        allowOutsideClick: false,
        ...options,
    };

    return await Swal.fire(swalConfig);
};

/**
 * ✅ Alerta de éxito
 */
export const showSuccess = (message, title = "Éxito") =>
    showNotification(title, message, "success");

/**
 * ❌ Alerta de error
 */
export const showError = (message, title = "Error") =>
    showNotification(title, message, "error");

/**
 * ⚠️ Alerta de advertencia simple (sin botones de confirmación)
 */
export const showWarning = (message, title = "Advertencia") =>
    showNotification(title, message, "warning");

/**
 * ℹ️ Alerta informativa
 */
export const showInfo = (message, title = "Información") =>
    showNotification(title, message, "info");

/**
 * ❓ Diálogo de confirmación (para eliminar o acciones críticas)
 * Retorna una promesa con `result.isConfirmed`
 */
export const showConfirm = async (message, title = "¿Está seguro?") => {
    const result = await showNotification(title, message, "warning", {
        showCancelButton: true,
        confirmButtonText: "Sí, continuar",
        cancelButtonText: "Cancelar",
    });
    return result.isConfirmed;
};

/**
 * 🚦 Muestra automáticamente el tipo de alerta correcto según la respuesta del backend.
 * Soporta errores parseados, errores crudos de Axios y respuestas Blob fallidas.
 */
export const showApiAlert = async (error, fallbackMessage = "Ocurrió un error inesperado.") => {
    // Si viene un error crudo de Axios (con .response) y aún no tiene alertType en la raíz, lo normalizamos
    let normalized = error;

    if (error?.response && !error?.alertType) {
        normalized =
            error.response.data instanceof Blob
                ? await parseBlobError(error, fallbackMessage)
                : parseError(error, fallbackMessage);
    }

    const content =
        normalized?.validationList && normalized.validationList.length > 1
            ? normalized.validationList
            : normalized?.message || fallbackMessage;

    const alertType = normalized?.alertType || "error";

    if (alertType === "warning") {
        return showWarning(content, normalized?.title || "Atención");
    }

    if (alertType === "info") {
        return showInfo(content, normalized?.title || "Información");
    }

    return showError(content, normalized?.title || "Error");
};