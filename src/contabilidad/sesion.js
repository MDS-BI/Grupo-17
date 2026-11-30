import { CLAVES, guardarSesion, inicializarEstadoContable, leerColeccion, leerSesion } from './almacenamiento.js';
import { validarAcceso } from './validaciones-acceso.js';
import { formatearRUT, normalizarRUT } from './usuarios.js';
import { obtenerRol } from './roles.js';
import { obtenerPermiso, puedeAcceder as tieneAcceso, puedeExportar } from './permisos.js';

function despacharEvento(nombre, detalle) {
  if (typeof globalThis.window === 'undefined' || typeof globalThis.window.dispatchEvent !== 'function') return;
  const ventana = globalThis.window;
  const evento = typeof ventana.CustomEvent === 'function'
    ? new ventana.CustomEvent(nombre, { detail: detalle })
    : new ventana.Event(nombre);
  ventana.dispatchEvent(evento);
}

function rolDeSesion(sesion) {
  return sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? null;
}

function usuarioPorRut(rut) {
  const normalizado = normalizarRUT(rut);
  return leerColeccion(CLAVES.usuarios, []).find((usuario) => (
    usuario.rutNormalizado === normalizado || normalizarRUT(usuario.rut) === normalizado
  )) ?? null;
}

export function iniciarSesion(rut, contraseña) {
  inicializarEstadoContable();
  const resultado = validarAcceso(rut, contraseña);
  if (!resultado.valido) {
    guardarSesion(null);
    const fallido = {
      sesion: null,
      errores: resultado.errores,
      mensaje: resultado.mensaje
    };
    return Object.defineProperty(fallido, 'ok', { value: false, enumerable: false });
  }
  const usuario = usuarioPorRut(rut);
  const rolId = usuario?.rol_id ?? usuario?.rolId;
  const rol = obtenerRol(rolId);
  const sesion = {
    id: 'ses-1',
    estado: 'autenticada',
    usuarioId: usuario?.id ?? null,
    rut: normalizarRUT(rut),
    rutVisible: formatearRUT(rut),
    nombre: usuario?.nombre ?? '',
    rolId,
    rolIdNormalizado: rolId,
    rolNombre: rol?.nombre ?? '',
    panelInicio: rol?.panelInicio ?? 'integral',
    iniciadaEn: new Date().toISOString()
  };
  guardarSesion(sesion);
  despacharEvento('acceso:sesion-iniciada', sesion);
  return Object.defineProperty({ sesion, errores: resultado.errores, mensaje: '' }, 'ok', {
    value: true,
    enumerable: false
  });
}

export function cerrarSesion() {
  const sesion = leerSesion();
  guardarSesion(null);
  despacharEvento('acceso:sesion-cerrada', sesion);
  return true;
}

export function obtenerSesion() {
  inicializarEstadoContable();
  return leerSesion();
}

export const obtenerSesionActiva = obtenerSesion;

export function obtenerPermisos(seccion, sesion = obtenerSesion()) {
  if (!seccion) return sesion?.permisos ?? [];
  return obtenerPermiso(seccion, sesion);
}

export function puedeAcceder(seccion, sesion = obtenerSesion()) {
  return tieneAcceso(seccion, sesion);
}

export function puedeEjecutar(accion, seccion = null, sesion = null) {
  let seccionEfectiva = seccion;
  let sesionEfectiva = sesion ?? obtenerSesion();
  if (seccion && typeof seccion === 'object' && seccion.rolId) {
    sesionEfectiva = seccion;
    seccionEfectiva = sesion;
  }
  if (!sesionEfectiva || sesionEfectiva.estado !== 'autenticada') return false;
  if (!accion) return false;
  const rolId = rolDeSesion(sesionEfectiva);
  if (accion === 'cargarDatos' || accion === 'restablecerDatos') {
    return rolId === 'administrador' && (!seccionEfectiva || seccionEfectiva === 'datosDemo');
  }
  if (accion === 'verAuditoria') {
    if (rolId !== 'auditor' && rolId !== 'administrador') return false;
    return !seccionEfectiva || ['reportes', 'auditoria'].includes(seccionEfectiva);
  }
  if (accion === 'exportarExcel' || accion === 'exportarPdf' || accion === 'imprimir') {
    return puedeExportar(seccionEfectiva ?? 'reportes', sesionEfectiva);
  }
  const secciones = seccionEfectiva
    ? [seccionEfectiva]
    : ['panel', 'resumen', 'cuentas', 'asientos', 'pagos', 'periodos', 'reportes', 'auditoria', 'datosDemo'];
  return secciones.some((nombre) => obtenerPermiso(nombre, sesionEfectiva).acciones.includes(accion));
}

export function obtenerPanelInicio(sesion = obtenerSesion()) {
  return obtenerRol(rolDeSesion(sesion))?.panelInicio ?? 'integral';
}
