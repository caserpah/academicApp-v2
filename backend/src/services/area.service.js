import { areaRepository } from "../repositories/area.repository.js";
import { handleSequelizeError } from "../middleware/handleSequelizeError.js";
import { formatearErrorForaneo } from "../utils/dbUtils.js";
import { BusinessWarning } from "../utils/AppError.js";

/**
 * Service: Area
 * Encapsula la lógica de negocio para las áreas académicas.
 */
export const areaService = {

    async list(params, vigenciaId) {
        try {
            const page = Number(params.page) || 1;
            const limit = Number(params.limit) || 10;
            const search = params.nombre || params.search;

            return await areaRepository.findAll({
                ...params,
                page,
                limit,
                search,
                vigenciaId,
                includeVigencia: true,
            });
        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Obtener detalle de un área.
     */
    async get(id, vigenciaId) {
        try {
            const area = await areaRepository.findById(id, {
                includeVigencia: true,
            });

            if (!area || area.vigenciaId !== vigenciaId) {
                throw new BusinessWarning(
                    "No se encontró el área solicitada para el año lectivo actual.",
                    "Área no encontrada",
                    404
                );
            }

            return area;

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Crear nueva área (usa la vigencia activa).
     */
    async create(data, vigenciaId) {
        try {
            const {
                codigo,
                nombre,
                abreviatura,
                promociona,
            } = data;

            const area = await areaRepository.create({
                codigo,
                nombre,
                abreviatura,
                promociona,
                vigenciaId,
            });

            return await areaRepository.findById(area.id, {
                includeVigencia: true,
            });

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Actualizar área existente.
     */
    async update(id, data, vigenciaId) {
        try {
            const area = await areaRepository.findById(id);

            if (!area || area.vigenciaId !== vigenciaId) {
                throw new BusinessWarning(
                    "No se encontró el área solicitada para el año lectivo actual.",
                    "Área no encontrada",
                    404
                );
            }

            const camposActualizables = {};

            if (data.codigo !== undefined) camposActualizables.codigo = data.codigo;
            if (data.nombre !== undefined) camposActualizables.nombre = data.nombre;
            if (data.abreviatura !== undefined) camposActualizables.abreviatura = data.abreviatura;
            if (data.promociona !== undefined) camposActualizables.promociona = data.promociona;

            const actualizado = await areaRepository.updateById(id, camposActualizables);

            if (!actualizado) {
                const err = new Error("No se pudo completar la actualización del área.");
                err.status = 500;
                throw err;
            }

            return await areaRepository.findById(id, {
                includeVigencia: true,
            });

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },
    /**

     * Eliminar área.
     */
    async remove(id, vigenciaId) {
        try {
            const area = await areaRepository.findById(id);

            if (!area || area.vigenciaId !== vigenciaId) {
                throw new BusinessWarning(
                    "No se encontró el área solicitada o ya fue eliminada.",
                    "Área no encontrada",
                    404
                );
            }

            const eliminadas = await areaRepository.deleteById(id);

            if (eliminadas === 0) {
                const err = new Error("No se pudo completar la eliminación del área.");
                err.status = 500;
                throw err;
            }

            return { message: "El área fue eliminada exitosamente." };

        } catch (error) {
            const errTransformado = formatearErrorForaneo(
                error,
                "esta área",
                "asignaturas asociadas"
            );
            throw handleSequelizeError(errTransformado);
        }
    }
};