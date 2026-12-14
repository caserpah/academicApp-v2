import { asignaturaRepository } from "../repositories/asignatura.repository.js";
import { areaRepository } from "../repositories/area.repository.js";
import { handleSequelizeError } from "../middleware/handleSequelizeError.js";
import { formatearErrorForaneo } from "../utils/dbUtils.js";
import { BusinessWarning, BusinessInfo } from "../utils/AppError.js";

/**
 * Service: Asignatura
 * Encapsula la lógica de negocio para las asignaturas.
 */
export const asignaturaService = {

    /**
     * Listado con filtros, paginación y ordenamiento.
     */
    async list(params, vigenciaId) {
        try {
            const page = Number(params.page) || 1;
            const limit = Number(params.limit) || 10;

            return await asignaturaRepository.findAll({
                ...params,
                page,
                limit,
                search: params.nombre || params.search,
                vigenciaId,
                includeArea: true,
                includeVigencia: true,
            });
        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Obtener detalle de un asignatura.
     */
    async get(id, vigenciaId) {
        try {
            const asignatura = await asignaturaRepository.findById(id, {
                includeVigencia: true,
            });

            if (!asignatura || asignatura.vigenciaId !== vigenciaId) {
                throw new BusinessInfo(
                    "No se encontró la asignatura solicitada para el año lectivo actual.",
                    "Asignatura no encontrada",
                    404
                );
            }

            return asignatura;

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Crear nueva asignatura (usa la vigencia activa).
     */
    async create(data, vigenciaId) {
        try {
            const {
                codigo,
                nombre,
                nombreCorto,
                abreviatura,
                promociona,
                porcentual,
                areaId,
            } = data;

            // Validar área
            const area = await areaRepository.findById(areaId);
            if (!area || area.vigenciaId !== vigenciaId) {
                throw new BusinessWarning(
                    "El área seleccionada no pertenece al año lectivo actual.",
                    "Área no válida",
                    400
                );
            }

            // Validar porcentual (0–100)
            if (porcentual < 0 || porcentual > 100) {
                throw new BusinessWarning(
                    "El peso porcentual de la asignatura debe estar entre 0 y 100.",
                    "Porcentaje fuera de rango",
                    400
                );
            }

            const asignatura = await asignaturaRepository.create({
                codigo,
                nombre,
                nombreCorto,
                abreviatura,
                promociona,
                porcentual,
                areaId,
                vigenciaId,
            });

            return await asignaturaRepository.findById(asignatura.id);

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Actualizar área existente.
     */
    async update(id, data, vigenciaId) {
        try {
            const asignatura = await asignaturaRepository.findById(id);

            if (!asignatura || asignatura.vigenciaId !== vigenciaId) {
                throw new BusinessInfo(
                    "No se encontró la asignatura solicitada para el año lectivo actual.",
                    "Asignatura no encontrada",
                    404
                );
            }

            const {
                codigo,
                nombre,
                nombreCorto,
                abreviatura,
                promociona,
                porcentual,
                areaId,
            } = data;

            // Validar área si viene en el payload
            if (areaId) {
                const area = await areaRepository.findById(areaId);

                if (!area || area.vigenciaId !== vigenciaId) {
                    throw new BusinessWarning(
                        "El área seleccionada no pertenece al año lectivo actual.",
                        "Área no válida",
                        400
                    );
                }
            }

            // Validar porcentual (0–100)
            if (porcentual !== undefined && (porcentual < 0 || porcentual > 100)) {
                throw new BusinessWarning(
                    "El peso porcentual de la asignatura debe estar entre 0 y 100.",
                    "Porcentaje fuera de rango",
                    400
                );
            }

            await asignatura.update({
                codigo,
                nombre,
                nombreCorto,
                abreviatura,
                promociona,
                porcentual,
                areaId,
            });

            return await asignaturaRepository.findById(id);

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Eliminar asignatura.
     */
    async remove(id, vigenciaId) {
        try {
            const asignatura = await asignaturaRepository.findById(id);

            if (!asignatura || asignatura.vigenciaId !== vigenciaId) {
                throw new BusinessInfo(
                    "No se encontró la asignatura solicitada o ya fue eliminada.",
                    "Asignatura no encontrada",
                    404
                );
            }

            await asignaturaRepository.deleteById(id);
            return { message: "La asignatura fue eliminada exitosamente." };

        } catch (error) {
            const errTransformado = formatearErrorForaneo(
                error,
                "esta asignatura",
                "cargas académicas o juicios asociados"
            );
            throw handleSequelizeError(errTransformado);
        }
    },
};