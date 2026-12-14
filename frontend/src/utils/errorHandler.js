/**
 * Construye una instancia uniforme de Error con metadatos de alerta
 * a partir del JSON devuelto por el backend.
 */
const buildParsedError = (apiError, status, rawError, defaultMessage) => {
    let message = defaultMessage;
    let validationList = null;

    if (apiError?.errors && Array.isArray(apiError.errors) && apiError.errors.length > 0) {
        const extracted = apiError.errors
            .map((e) => e.message || e.msg || (typeof e === "string" ? e : null))
            .filter(Boolean);

        if (extracted.length > 1) {
            message = extracted[0];
            validationList = extracted;
        } else if (extracted.length === 1) {
            message = extracted[0];
        }
    } else if (apiError?.message) {
        message = apiError.message;
    } else if (status === 403) {
        message = "No tienes permisos para realizar esta acción.";
    } else if (status === 404) {
        message = "No se encontró la información solicitada.";
    } else if (status >= 500) {
        message = "Ocurrió un inconveniente en el servidor. Intenta nuevamente en unos momentos.";
    } else {
        message = rawError?.message || defaultMessage;
    }

    const inferredType = status >= 400 && status < 500 ? "warning" : "error";

    const parsed = new Error(message);
    parsed.alertType = apiError?.alertType || rawError?.alertType || inferredType;
    parsed.title = apiError?.title || rawError?.title || null;
    parsed.validationList = validationList;
    parsed.status = status;

    return parsed;
};

/**
 * Extrae mensajes de error para peticiones JSON estándar (síncrono).
 */
export const parseError = (error, defaultMessage = "Ocurrió un error inesperado.") => {
    if (!error?.response) {
        const isTimeout = error?.code === "ECONNABORTED" || /timeout/i.test(error?.message || "");
        const networkMsg = isTimeout
            ? "La solicitud tardó demasiado en responder. Por favor, intenta nuevamente."
            : "No se pudo conectar con el servidor. Verifica tu conexión a internet e intenta nuevamente.";

        const parsed = new Error(networkMsg);
        parsed.alertType = "warning";
        parsed.title = "Problema de conexión";
        return parsed;
    }

    const status = error.response.status;
    const apiError = error.response?.data instanceof Blob ? null : error.response?.data;

    return buildParsedError(apiError, status, error, defaultMessage);
};

/**
 * Extrae mensajes de error cuando Axios recibe responseType: 'blob' (PDF/Excel).
 */
export const parseBlobError = async (error, defaultMessage = "No se pudo generar el archivo solicitado.") => {
    if (!error?.response) {
        return parseError(error, defaultMessage);
    }

    const status = error.response.status;
    let apiError = error.response?.data;

    if (apiError instanceof Blob) {
        try {
            const text = await apiError.text();
            apiError = JSON.parse(text);
        } catch {
            apiError = null;
        }
    }

    return buildParsedError(apiError, status, error, defaultMessage);
};