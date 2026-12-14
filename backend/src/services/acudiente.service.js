import { sequelize } from "../database/db.connect.js";
import { acudienteRepository } from "../repositories/acudiente.repository.js";
import { handleSequelizeError } from "../middleware/handleSequelizeError.js";
import { formatearErrorForaneo } from "../utils/dbUtils.js";
import { BusinessWarning, BusinessInfo } from "../utils/AppError.js";

export const acudienteService = {

    async list(params) {
        try {
            return await acudienteRepository.findAll(params);
        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    async get(id) {
        try {
            const acudiente = await acudienteRepository.findById(id);
            if (!acudiente) {
                throw new BusinessInfo("No se encontró el acudiente solicitado.", "Acudiente no encontrado", 404);
            }
            return acudiente;
        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Crear Acudiente (Independiente para Matrículas)
     */
    async create(data) {
        try {
            // --- Limpiamos la fecha antes de procesarla ---
            if (!data.fechaNacimiento || String(data.fechaNacimiento).trim() === "" || data.fechaNacimiento === "Invalid date") {
                data.fechaNacimiento = null;
            }

            // Verificar si el acudiente ya existe por documento
            const existente = await acudienteRepository.findByDocumento(data.documento);
            if (existente) {
                throw new BusinessWarning(
                    "Ya existe un acudiente registrado con este número de documento.",
                    "Acudiente duplicado",
                    409
                );
            }

            // Crear directamente en la tabla Acudientes (usuarioId quedará en NULL)
            const nuevoAcudiente = await acudienteRepository.create(data);
            return await acudienteRepository.findById(nuevoAcudiente.id);

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Actualizar Acudiente
     */
    async update(id, data) {
        try {
            const acudienteActual = await acudienteRepository.findById(id);

            // --- Limpiamos la fecha antes de procesarla ---
            if (!data.fechaNacimiento || String(data.fechaNacimiento).trim() === "" || data.fechaNacimiento === "Invalid date") {
                data.fechaNacimiento = null;
            }

            if (!acudienteActual) {
                throw new BusinessInfo("No se encontró el acudiente solicitado.", "Acudiente no encontrado", 404);
            }

            await acudienteRepository.update(id, data);
            return await acudienteRepository.findById(id);

        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Eliminar Acudiente (Solo elimina el registro de Acudientes)
     */
    async delete(id) {
        try {
            const actual = await acudienteRepository.findById(id);
            if (!actual) {
                throw new BusinessInfo("No se encontró el acudiente solicitado o ya fue eliminado.", "Acudiente no encontrado", 404);
            }

            await acudienteRepository.delete(id);
            return true;
        } catch (error) {
            const errTransformado = formatearErrorForaneo(
                error,
                "este acudiente",
                "estudiantes asociados"
            );
            throw handleSequelizeError(errTransformado);
        }
    },

    /**
     * LÓGICA DE NEGOCIO AVANZADA:
     * 1. Busca si el acudiente existe (por documento).
     * 2. Si no existe, lo crea.
     * 3. Si existe, actualiza sus datos básicos
     * 4. Crea la relación con el estudiante (si no existía ya).
     */
    async asignarEstudiante(data) {
        const t = await sequelize.transaction();

        try {
            let { estudianteId, afinidad, ...datosAcudiente } = data;

            // --- Limpiamos la fecha antes de procesarla ---
            if (!datosAcudiente.fechaNacimiento || String(datosAcudiente.fechaNacimiento).trim() === "" || datosAcudiente.fechaNacimiento === "Invalid date") {
                datosAcudiente.fechaNacimiento = null;
            }

            if (!estudianteId || !afinidad || !datosAcudiente.documento) {
                throw new BusinessWarning(
                    "Para asignar un acudiente debes indicar el estudiante, el parentesco y el número de documento.",
                    "Datos incompletos",
                    400
                );
            }

            let acudienteId;
            let esNuevoRegistro = false;

            // 1. Verificar si el acudiente ya existe por su número de documento
            const acudiente = await acudienteRepository.findByDocumento(datosAcudiente.documento, t);

            if (acudiente) {
                await acudienteRepository.update(acudiente.id, datosAcudiente, t);
                acudienteId = acudiente.id;
            } else {
                const nuevoPerfil = await acudienteRepository.create(datosAcudiente, t);
                acudienteId = nuevoPerfil.id;
                esNuevoRegistro = true;
            }

            // 2. Lógica de la Tabla Pivote

            // A) Verificar si el estudiante YA tiene a ALGUIEN MÁS asignado en ese parentesco (Ej: Ya tiene una "MADRE")
            const parentescoOcupado = await acudienteRepository.verificarParentesco(estudianteId, afinidad);

            if (parentescoOcupado && parentescoOcupado.acudienteId !== acudienteId) {
                throw new BusinessWarning(
                    `El estudiante ya tiene registrado a un acudiente con el parentesco de ${afinidad}. Desvincúlalo primero si deseas reemplazarlo.`,
                    "Parentesco ocupado",
                    409
                );
            }

            // B) Verificar si ESTA PERSONA ya está vinculada al estudiante
            const relacionExistente = await acudienteRepository.findRelacion(acudienteId, estudianteId);

            if (relacionExistente) {
                if (relacionExistente.afinidad !== afinidad) {
                    await acudienteRepository.updateRelacion(estudianteId, acudienteId, afinidad, t);
                    await t.commit();
                    return { mensaje: "Parentesco actualizado exitosamente.", acudienteId };
                } else {
                    await t.commit();
                    return { mensaje: "Datos del acudiente actualizados exitosamente.", acudienteId };
                }
            }

            // 3. Crear el vínculo
            await acudienteRepository.crearRelacion({ acudienteId, estudianteId, afinidad }, t);

            await t.commit();
            return {
                mensaje: esNuevoRegistro ? "Acudiente registrado y asignado exitosamente." : "Acudiente asignado exitosamente.",
                acudienteId
            };

        } catch (error) {
            await t.rollback();
            throw handleSequelizeError(error);
        }
    },

    async desvincularAcudiente(estudianteId, acudienteId) {
        try {
            const resultado = await acudienteRepository.desvincularAcudiente(estudianteId, acudienteId);
            if (!resultado) {
                throw new BusinessInfo(
                    "No se encontró el vínculo entre el estudiante y este acudiente.",
                    "Relación no encontrada",
                    404
                );
            }
            return true;
        } catch (error) {
            throw handleSequelizeError(error);
        }
    },

    /**
     * Habilitar Acceso Web (Crea el Usuario y lo vincula al Acudiente)
     */
    async habilitarAccesoWeb(acudienteId) {
        const t = await sequelize.transaction();

        try {
            const acudiente = await acudienteRepository.findById(acudienteId);

            if (!acudiente) {
                throw new BusinessInfo("No se encontró el acudiente seleccionado.", "Acudiente no encontrado", 404);
            }
            if (acudiente.usuarioId) {
                throw new BusinessWarning("Este acudiente ya tiene una cuenta web habilitada.", "Cuenta ya existente", 409);
            }

            // 1. Verificar si el documento ya existe en usuarios (ej: es un docente)
            let usuario = await acudienteRepository.findUsuarioByDocumento(acudiente.documento, t);

            // 2. Si no existe, crear su cuenta nueva desde el repositorio
            if (!usuario) {
                usuario = await acudienteRepository.createUsuario({
                    nombre: acudiente.nombres,
                    apellidos: acudiente.apellidos,
                    documento: acudiente.documento,
                    email: acudiente.email || null,
                    telefono: acudiente.telefono || null,
                    password: acudiente.documento,
                    role: 'acudiente',
                    requiereCambioPassword: true,
                    activo: true
                }, t);
            }

            // 3. Vincular el ID del usuario al acudiente
            await acudienteRepository.update(acudiente.id, { usuarioId: usuario.id }, t);

            await t.commit();
            return {
                mensaje: "Acceso web habilitado exitosamente.",
                usuarioId: usuario.id
            };

        } catch (error) {
            await t.rollback();
            throw handleSequelizeError(error);
        }
    }
};