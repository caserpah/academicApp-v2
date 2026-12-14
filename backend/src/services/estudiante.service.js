import { estudianteRepository } from "../repositories/estudiante.repository.js";
import { handleSequelizeError } from "../middleware/handleSequelizeError.js";
import { formatearErrorForaneo } from "../utils/dbUtils.js";
import { BusinessWarning, BusinessInfo } from "../utils/AppError.js";

export const estudianteService = {
    /**
     * Listar estudiantes con filtros avanzados.
     */
    async list(params) {
        try {
            const {
                page = Number(params.page) || 1,
                limit = Number(params.limit) || 10,
                orderBy = params.orderBy || "primerApellido",
                order = params.order || "ASC",
                search = params.search || params.busqueda || null,
                sexo,
                barrio,
                estrato,
                discapacidad,
                etnia,
                victimas,
                subsidiado,
                sisben,
                includeMatriculas,
            } = params;

            const vigenciaId = params.vigenciaId;

            return await estudianteRepository.findAll({
                page,
                limit,
                orderBy,
                order,
                search,
                sexo,
                barrio,
                estrato,
                discapacidad,
                etnia,
                victimas,
                subsidiado,
                sisben,
                includeMatriculas,
                vigenciaId,
            });
        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Obtener un estudiante por ID (con matrículas opcionales).
     */
    async get(id, { includeMatriculas = false, vigenciaId = null } = {}) {
        try {
            const registro = await estudianteRepository.findById(id, {
                includeMatriculas,
                vigenciaId,
            });

            if (!registro) {
                throw new BusinessInfo(
                    "No se encontró el estudiante solicitado.",
                    "Estudiante no encontrado",
                    404
                );
            }
            return registro;
        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Crear un estudiante.
     */
    async create(data) {
        try {
            const {
                tipoDocumento,
                documento,
                primerNombre,
                segundoNombre,
                primerApellido,
                segundoApellido,
                fechaNacimiento,
                sexo,
                rh,
                direccion,
                barrio,
                contacto,
                estrato,
                sisben,
                subsidiado,
                eps,
                victimas,
                discapacidad,
                capacidades,
                etnia,
                lugarExpedicion,
                lugarNacimiento,
                municipioResidencia,
                zona
            } = data;

            const nuevo = await estudianteRepository.create({
                tipoDocumento,
                documento,
                primerNombre,
                segundoNombre,
                primerApellido,
                segundoApellido,
                fechaNacimiento,
                sexo,
                rh,
                direccion,
                barrio,
                contacto,
                estrato,
                sisben,
                subsidiado,
                eps,
                victimas,
                discapacidad,
                capacidades,
                etnia,
                lugarExpedicion,
                lugarNacimiento,
                municipioResidencia,
                zona: zona === "" ? undefined : zona
            });

            return nuevo;

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Actualizar un estudiante.
     */
    async update(id, data) {
        try {
            const actual = await estudianteRepository.findById(id);

            if (!actual) {
                throw new BusinessInfo(
                    "No se encontró el estudiante solicitado.",
                    "Estudiante no encontrado",
                    404
                );
            }

            // Si el cliente envía zona como cadena vacía, se interpreta como null (sin cambio)
            if (data.zona === "") {
                data.zona = null;
            }

            const camposActualizables = {};

            const campos = [
                "tipoDocumento", "documento",
                "primerNombre", "segundoNombre",
                "primerApellido", "segundoApellido",
                "fechaNacimiento", "sexo", "rh",
                "direccion", "barrio", "contacto",
                "estrato", "sisben", "subsidiado",
                "eps", "victimas", "discapacidad",
                "capacidades", "etnia", "lugarExpedicion",
                "lugarNacimiento", "municipioResidencia",
                "zona"
            ];

            for (const campo of campos) {
                if (data[campo] !== undefined) {
                    camposActualizables[campo] = data[campo];
                }
            }

            if (Object.keys(camposActualizables).length === 0) {
                throw new BusinessWarning(
                    "Debes modificar o enviar al menos un dato para actualizar el estudiante.",
                    "Sin cambios para guardar",
                    400
                );
            }

            await estudianteRepository.updateById(id, camposActualizables);

            return await estudianteRepository.findById(id);

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Eliminar estudiante.
     * Bloqueado por FK si tiene matrículas, calificaciones o acudientes asociados.
     */
    async remove(id) {
        try {
            const registro = await estudianteRepository.findById(id);

            if (!registro) {
                throw new BusinessInfo(
                    "No se encontró el estudiante solicitado o ya fue eliminado.",
                    "Estudiante no encontrado",
                    404
                );
            }

            const eliminado = await estudianteRepository.deleteById(id);

            if (!eliminado) {
                throw new BusinessWarning(
                    "No fue posible eliminar el registro del estudiante.",
                    "No se pudo eliminar",
                    400
                );
            }

            return true;

        } catch (error) {
            const errTransformado = formatearErrorForaneo(
                error,
                "este estudiante",
                "matrículas, calificaciones o acudientes asociados"
            );
            throw handleSequelizeError(errTransformado);
        }
    },
};