import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import CreatableSelect from "react-select/creatable";
import { municipiosColombia } from "../../data/municipiosColombia.js";
import { crearAcudiente, actualizarAcudiente } from "../../api/acudientesService.js";
import { showSuccess, showApiAlert, showWarning } from "../../utils/notifications.js";
import { faTimes, faSave, faUserCheck } from "@fortawesome/free-solid-svg-icons";

// Estado inicial del formulario
const INITIAL_STATE = {
    tipoDocumento: "CC",
    documento: "",
    lugarExpedicion: "",
    nombres: "",
    apellidos: "",
    telefono: "",
    email: "",
    direccion: "",
    fechaNacimiento: ""
};

// --- COMPONENTE PRINCIPAL ---
const AcudientesForm = ({ registro, onClose, onSuccess }) => {
    const [formData, setFormData] = useState(INITIAL_STATE);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (registro) {
            setFormData({
                id: registro.id,
                tipoDocumento: registro.tipoDocumento || "CC",
                direccion: registro.direccion || "",
                documento: registro.documento || "",
                lugarExpedicion: registro.lugarExpedicion || "",
                nombres: registro.nombres || "",
                apellidos: registro.apellidos || "",
                telefono: registro.telefono || "",
                email: registro.email || "",
                fechaNacimiento: registro.fechaNacimiento ? registro.fechaNacimiento.split('T')[0] : ""
            });
        } else {
            setFormData(INITIAL_STATE);
        }
    }, [registro]);

    // Manejo de cambios en inputs
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const documento = formData.documento?.trim() || "";
        const nombres = formData.nombres?.trim() || "";
        const apellidos = formData.apellidos?.trim() || "";

        if (!formData.tipoDocumento || !documento || !nombres || !apellidos) {
            showWarning(
                "Por favor completa todos los campos obligatorios (<span class='text-[#e74c3c]'>*</span>) antes de guardar.",
                "Revisa los datos"
            );
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                documento,
                nombres,
                apellidos,
                fechaNacimiento: formData.fechaNacimiento ? formData.fechaNacimiento : null
            };

            if (registro || formData.id) {
                await actualizarAcudiente(formData.id, payload);
                showSuccess("Los datos del acudiente se actualizaron exitosamente.");
            } else {
                await crearAcudiente(payload);
                showSuccess("El acudiente fue registrado exitosamente.");

                setTimeout(() => {
                    document.querySelector('[name="tipoDocumento"]')?.focus();
                }, 100);
            }
            onSuccess();
        } catch (error) {
            showApiAlert(error, "No se pudo guardar el acudiente.");
        } finally {
            setLoading(false);
        }
    };

    // Helpers para react-select
    const getValueForSelect = (value) => {
        if (!value) return null;
        return { label: value, value: value };
    };

    const handleSelectChange = (newValue, actionMeta) => {
        const fieldName = actionMeta.name;
        const valueToSave = newValue ? newValue.value : '';
        setFormData(prev => ({ ...prev, [fieldName]: valueToSave }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-full max-h-[83vh] flex flex-col">
                <div className="flex justify-between items-center p-5 border-b border-gray-300 bg-gray-50 rounded-t-lg">
                    <h2 className="text-xl font-bold flex items-center text-slate-800 gap-2">
                        <FontAwesomeIcon icon={faUserCheck} className="text-blue-600" />
                        {registro ? "Editar Acudiente" : "Registrar Nuevo Acudiente"}
                    </h2>
                    <button type="button" onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors">
                        <FontAwesomeIcon icon={faTimes} size="lg" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar">
                    <form id="acudienteForm" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">

                        {/* --- FILA 1:  Identidad --- */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1 required">Tipo Documento <span className="text-red-500">*</span></label>
                            <select name="tipoDocumento" value={formData.tipoDocumento} onChange={handleChange} className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                                <option value="CC">Cédula de Ciudadanía</option>
                                <option value="CE">Cédula de Extranjería</option>
                                <option value="TI">Tarjeta de Identidad</option>
                                <option value="PA">Pasaporte</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1 required">Número de Documento <span className="text-red-500">*</span></label>
                            <input type="text" name="documento" value={formData.documento} onChange={handleChange} required className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="Máx. 20 dígitos" />
                        </div>

                        {/* --- FILA 2: Origen y Nacimiento --- */}
                            <div>
                                <label className="block text-sm text-gray-500 mb-1">Lugar de Expedición</label>
                                <CreatableSelect
                                    name="lugarExpedicion"
                                    className="w-full rounded focus:ring-blue-500 text-sm"
                                    options={municipiosColombia}
                                    value={getValueForSelect(formData.lugarExpedicion)}
                                    onChange={handleSelectChange}
                                    isClearable
                                    placeholder="Buscar municipio..."
                                    formatCreateLabel={(inputValue) => `Usar "${inputValue}"`}
                                    styles={{ control: (base) => ({ ...base, minHeight: '43px', borderRadius: '0.25rem' }) }}
                                />
                            </div>

                        {/* --- FILA 3: Nombres y Apellidos --- */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nombres Completos <span className="text-red-500">*</span></label>
                            <input type="text" name="nombres" value={formData.nombres} onChange={handleChange} required className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Apellidos Completos <span className="text-red-500">*</span></label>
                            <input type="text" name="apellidos" value={formData.apellidos} onChange={handleChange} required className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de Nacimiento (Opcional)</label>
                            <input type="date" name="fechaNacimiento" value={formData.fechaNacimiento} onChange={handleChange} className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                        </div>

                        {/* --- FILA 4: Contacto --- */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono (Opcional)</label>
                            <input type="text" name="telefono" value={formData.telefono} onChange={handleChange} className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="Número de contacto" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico (Opcional)</label>
                            <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none lowercase" placeholder="ejemplo@correo.com" />
                        </div>

                        {/* --- FILA 5: Dirección --- */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Dirección de Residencia</label>
                            <input type="text" name="direccion" value={formData.direccion} onChange={handleChange} className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="Ej: Calle 10 # 5-20" />
                        </div>
                    </form>
                </div>

                <div className="p-5 border-t border-gray-300 rounded-b-lg flex justify-end gap-3">
                    <button type="submit" form="acudienteForm" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-md flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-50">
                        {loading ? "Guardando..." : (
                            <>
                                <FontAwesomeIcon icon={faSave} />
                                {registro ? "Guardar Cambios" : "Guardar"}
                            </>
                        )}
                    </button>
                    <button type="button" onClick={onClose} className="bg-red-500 text-white px-5 py-2 rounded-lg hover:bg-red-600 transition flex items-center shadow-md">
                        <FontAwesomeIcon icon={faTimes} className="mr-2" /> Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AcudientesForm;