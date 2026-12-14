import React, { useState } from "react";
import CreatableSelect from "react-select/creatable";
import { municipiosColombia } from "../../data/municipiosColombia.js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faTrash, faTimes, faSave, faUserPlus, faCheckCircle, faIdCard, faEdit } from "@fortawesome/free-solid-svg-icons";
import { buscarAcudientePorDocumento, asignarAcudiente, desvincularAcudiente } from "../../api/acudientesService.js";
import { showSuccess, showApiAlert, showConfirm, showWarning } from "../../utils/notifications.js";

// Enums para el select de afinidad
const AFINIDADES = [
    "PADRE", "MADRE", "HERMANO", "HERMANA",
    "ABUELO", "ABUELA", "TIO", "TIA", "TUTOR", "OTRO"
];

// ESTADO INICIAL DEL FORMULARIO
const INITIAL_FORM = {
    tipoDocumento: 'CC', documento: '', nombres: '', apellidos: '', lugarExpedicion: '',
    telefono: '', direccion: '', email: '', fechaNacimiento: '', afinidad: ''
};

const AcudientesTab = ({ estudiante, onUpdate }) => {
    const [modoFormulario, setModoFormulario] = useState(false);
    const [loading, setLoading] = useState(false);
    const [buscandoDoc, setBuscandoDoc] = useState(false);

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [existeEnBD, setExisteEnBD] = useState(false);

    // --- MANEJO DEL FORMULARIO ---
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Autocompletar datos al perder foco en el campo documento
    const handleBlurDocumento = async () => {
        const doc = formData.documento?.trim();
        if (!doc || doc.length < 4) return;

        setBuscandoDoc(true);
        setExisteEnBD(false);
        try {
            const encontrado = await buscarAcudientePorDocumento(doc);

            if (encontrado) {
                setFormData(prev => ({
                    ...prev,
                    tipoDocumento: encontrado.tipoDocumento || 'CC',
                    direccion: encontrado.direccion || '',
                    documento: encontrado.documento || doc,
                    lugarExpedicion: encontrado.lugarExpedicion || '',
                    nombres: encontrado.nombres || '',
                    apellidos: encontrado.apellidos || '',
                    telefono: encontrado.telefono || '',
                    email: encontrado.email || '',
                    fechaNacimiento: encontrado.fechaNacimiento ? encontrado.fechaNacimiento.split('T')[0] : '',
                    afinidad: prev.afinidad // Mantenemos lo que el usuario haya seleccionado
                }));
                setExisteEnBD(true);
            } else {
                setFormData(prev => ({
                    ...INITIAL_FORM,
                    tipoDocumento: prev.tipoDocumento,
                    documento: prev.documento,
                    afinidad: prev.afinidad
                }));
            }
        } catch (error) {
            console.error(error);
        } finally {
            setBuscandoDoc(false);
        }
    };

    // --- CARGAR DATOS PARA EDITAR ---
    const handleEditarAsociacion = (acu) => {
        setFormData({
            tipoDocumento: acu.tipoDocumento || 'CC',
            documento: acu.documento || '',
            lugarExpedicion: acu.lugarExpedicion || '',
            nombres: acu.nombres || '',
            apellidos: acu.apellidos || '',
            telefono: acu.telefono || '',
            direccion: acu.direccion || '',
            email: acu.email || '',
            fechaNacimiento: acu.fechaNacimiento ? acu.fechaNacimiento.split('T')[0] : '',
            afinidad: acu.acudiente_estudiantes?.afinidad || '' // Carga el parentesco actual
        });
        setExisteEnBD(true); // Ya existe en la base de datos
        setModoFormulario(true);
    };

    // --- GUARDAR Y ASIGNAR/ACTUALIZAR ---
    const handleSubmit = async () => {
        const afinidad = formData.afinidad?.trim();
        const documento = formData.documento?.trim();
        const nombres = formData.nombres?.trim();
        const apellidos = formData.apellidos?.trim();

        if (!afinidad || !formData.tipoDocumento || !documento || !nombres || !apellidos) {
            showWarning(
                "Por favor completa el parentesco, tipo de documento, documento, nombres y apellidos del acudiente.",
                "Revisa los datos"
            );
            return;
        }

        setLoading(true);
        try {
            const payload = {
                estudianteId: estudiante.id,
                ...formData,
                afinidad,
                documento,
                nombres,
                apellidos,
                fechaNacimiento: formData.fechaNacimiento ? formData.fechaNacimiento : null
            };

            const response = await asignarAcudiente(payload);

            showSuccess(response.mensaje || "Acudiente asignado exitosamente.");

            setModoFormulario(false);
            setFormData(INITIAL_FORM);
            setExisteEnBD(false);

            if (onUpdate) onUpdate();

        } catch (error) {
            showApiAlert(error, "No se pudo asignar el acudiente al estudiante.");
        } finally {
            setLoading(false);
        }
    };

    // --- DESVINCULAR ACUDIENTE ---
    const handleDesvincular = async (acudienteId) => {
        const confirmar = await showConfirm(
            "¿Deseas desvincular este acudiente del estudiante?",
            "Confirmar desvinculación"
        );
        if (!confirmar) return;

        setLoading(true);
        try {
            await desvincularAcudiente(estudiante.id, acudienteId);
            showSuccess("Acudiente desvinculado exitosamente.");
            if (onUpdate) onUpdate();
        } catch (error) {
            showApiAlert(error, "No se pudo desvincular el acudiente.");
        } finally {
            setLoading(false);
        }
    };

    const getValueForSelect = (value) => {
        if (!value) return null;
        return { label: value, value: value };
    };

    const handleSelectChange = (newValue, actionMeta) => {
        const fieldName = actionMeta.name;
        const valueToSave = newValue ? newValue.value : '';
        setFormData(prev => ({ ...prev, [fieldName]: valueToSave }));
    };

    if (!estudiante || !estudiante.id) {
        return (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded text-yellow-700 animate-fade-in">
                <FontAwesomeIcon icon={faSave} className="mr-2" />
                Para gestionar acudientes, primero debe <strong>guardar</strong> la información básica del estudiante.
            </div>
        );
    }

    // --- VISTA: FORMULARIO ULTRA COMPACTO ---
    if (modoFormulario) {
        return (
            <div className="bg-gray-50 p-3 rounded border border-gray-200 shadow-inner animate-fade-in text-xs">
                <div className="flex justify-between items-center mb-2 border-b pb-1.5 border-gray-200">
                    <h3 className="text-sm text-gray-800 font-semibold flex items-center gap-2">
                        {existeEnBD ? <FontAwesomeIcon icon={faCheckCircle} className="text-green-500" /> : <FontAwesomeIcon icon={faUserPlus} className="text-blue-600" />}
                        {existeEnBD ? "Actualizar / Vincular Acudiente" : "Registrar Nuevo Acudiente"}
                    </h3>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault(); e.stopPropagation();
                            setModoFormulario(false);
                            setFormData(INITIAL_FORM);
                            setExisteEnBD(false);
                        }}
                        className="text-gray-500 hover:text-red-500 font-medium transition-colors"
                    >
                        <FontAwesomeIcon icon={faTimes} /> Cerrar
                    </button>
                </div>

                {existeEnBD && (
                    <div className="mb-2 bg-green-100 text-green-800 px-2.5 py-1.5 rounded flex items-center border border-green-200 text-xs">
                        <FontAwesomeIcon icon={faIdCard} className="mr-2" />
                        Acudiente encontrado. Puedes actualizar sus datos o parentesco y guardar.
                    </div>
                )}

                <div
                    className="space-y-2"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            handleSubmit();
                        }
                    }}
                >

                    {/* FILA 1: Parentesco, Tipo Doc y Documento (3 columnas) */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                        <div className="md:col-span-3">
                            <label className="block text-xs font-semibold text-blue-800 mb-0.5">Parentesco <span className="text-red-500">*</span></label>
                            <select name="afinidad" value={formData.afinidad} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500 outline-none" required>
                                <option value="">-- Seleccione --</option>
                                {AFINIDADES.map(a => <option key={a} value={a}>{a}</option>)}
                            </select>
                        </div>
                        <div className="md:col-span-3">
                            <label className="block text-xs text-gray-600 mb-0.5">Tipo Doc. <span className="text-red-500">*</span></label>
                            <select name="tipoDocumento" value={formData.tipoDocumento} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500 outline-none">
                                <option value="CC">Cédula de Ciudadanía</option>
                                <option value="CE">Cédula de Extranjería</option>
                                <option value="TI">Tarjeta de Identidad</option>
                                <option value="PA">Pasaporte</option>
                            </select>
                        </div>
                        <div className="md:col-span-3">
                            <label className="block text-xs text-gray-600 mb-0.5">Documento <span className="text-red-500">*</span></label>
                            <div className="relative">
                                <input type="text" name="documento" value={formData.documento} onChange={handleChange} onBlur={handleBlurDocumento} placeholder="Digite y TAB" className="w-full border border-gray-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500 outline-none" readOnly={existeEnBD} />
                                {buscandoDoc && <span className="absolute right-2 top-1 text-blue-500"><FontAwesomeIcon icon={faSearch} spin /></span>}
                            </div>
                        </div>
                        <div className="md:col-span-3">
                            <label className="block text-xs text-gray-600 mb-0.5">F. Nacimiento (Opc)</label>
                            <input type="date" name="fechaNacimiento" value={formData.fechaNacimiento} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                    </div>

                    {/* FILA 2: Nombres, Apellidos y Lugar de Expedición */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                        <div className="md:col-span-4">
                            <label className="block text-xs text-gray-600 mb-0.5">Nombres Completos <span className="text-red-500">*</span></label>
                            <input type="text" name="nombres" value={formData.nombres} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white uppercase focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="md:col-span-4">
                            <label className="block text-xs text-gray-600 mb-0.5">Apellidos Completos <span className="text-red-500">*</span></label>
                            <input type="text" name="apellidos" value={formData.apellidos} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white uppercase focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="md:col-span-4">
                            <label className="block text-xs text-gray-600 mb-0.5">Lugar de Expedición</label>
                            <CreatableSelect
                                name="lugarExpedicion"
                                className="w-full rounded focus:ring-blue-500 text-xs"
                                options={municipiosColombia}
                                value={getValueForSelect(formData.lugarExpedicion)}
                                onChange={handleSelectChange}
                                isClearable
                                placeholder="Buscar municipio..."
                                formatCreateLabel={(inputValue) => `Usar "${inputValue}"`}
                                styles={{
                                    control: (base) => ({
                                        ...base,
                                        minHeight: '28px',
                                        height: '28px',
                                        borderRadius: '0.25rem',
                                        borderColor: '#d1d5db'
                                    }),
                                    valueContainer: (base) => ({ ...base, padding: '0 6px' }),
                                    indicatorsContainer: (base) => ({ ...base, height: '26px' })
                                }}
                            />
                        </div>
                    </div>

                    {/* FILA 3: Teléfono, Email, Dirección y Botón Guardar */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                        <div className="md:col-span-3">
                            <label className="block text-xs text-gray-600 mb-0.5">Celular / Teléfono</label>
                            <input type="text" name="telefono" value={formData.telefono} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="md:col-span-3">
                            <label className="block text-xs text-gray-600 mb-0.5">Email</label>
                            <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white lowercase focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="md:col-span-4">
                            <label className="block text-xs text-gray-600 mb-0.5">Dirección</label>
                            <input type="text" name="direccion" value={formData.direccion} onChange={handleChange} className="w-full border border-gray-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="md:col-span-2 flex justify-end">
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={loading}
                                className="w-full bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 shadow-sm flex items-center justify-center gap-1.5 font-medium transition-colors disabled:opacity-50"
                            >
                                {loading ? "Guardando..." : <><FontAwesomeIcon icon={faSave} /> {existeEnBD ? "Actualizar" : "Guardar"}</>}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- VISTA: LISTA DE ACUDIENTES ---
    return (
        <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b border-gray-300 pb-2">
                <h3 className="font-semibold text-gray-800">Acudientes Asignados</h3>
                <button
                    type="button"
                    onClick={() => {
                        setFormData(INITIAL_FORM);
                        setExisteEnBD(false);
                        setModoFormulario(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm font-medium shadow-sm transition-all flex items-center gap-2"
                >
                    <FontAwesomeIcon icon={faUserPlus} /> Agregar
                </button>
            </div>

            {!estudiante.acudientes || estudiante.acudientes.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded border border-dashed border-gray-300">
                    <p className="text-gray-500 text-md">No hay acudientes asociados a este estudiante.</p>
                </div>
            ) : (
                <div className="grid gap-3 md:grid-cols-2">
                    {estudiante.acudientes.map((acu) => (
                        <div key={acu.id} className="flex flex-col justify-between p-3 bg-white border border-gray-200 rounded shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-700 font-bold text-xs border border-indigo-100">
                                        {acu.acudiente_estudiantes?.afinidad?.substring(0, 2) || "NA"}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-800 uppercase">
                                            {acu.apellidos} {acu.nombres}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {acu.tipoDocumento} {acu.documento}
                                        </p>
                                    </div>
                                </div>
                                <span className="text-[10px] font-bold tracking-wide text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                                    {acu.acudiente_estudiantes?.afinidad}
                                </span>
                            </div>

                            <div className="mt-3 pt-2 border-t border-gray-100 flex justify-between items-center">
                                <div className="text-xs text-gray-500 flex flex-col">
                                    <span>📞 {acu.telefono || "Sin teléfono"}</span>
                                    <span>📧 {acu.email || "Sin email"}</span>
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault(); e.stopPropagation();
                                            handleEditarAsociacion(acu);
                                        }}
                                        disabled={loading}
                                        className="text-gray-400 hover:text-blue-600 p-2 transition-colors rounded hover:bg-blue-50"
                                        title="Editar datos y parentesco"
                                    >
                                        <FontAwesomeIcon icon={faEdit} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault(); e.stopPropagation();
                                            handleDesvincular(acu.id);
                                        }}
                                        disabled={loading}
                                        className="text-gray-400 hover:text-red-600 p-2 transition-colors rounded hover:bg-red-50"
                                        title="Desvincular acudiente"
                                    >
                                        <FontAwesomeIcon icon={faTrash} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AcudientesTab;