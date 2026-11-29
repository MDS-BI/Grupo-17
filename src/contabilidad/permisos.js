import { obtenerOpcionesMenu } from './interfaz-config.js';
import { ROLES_SEMILLA } from './roles.js';

const SECCIONES_EXCLUIDAS = new Set(['entidades', 'documentos', 'busqueda']);
const SECCIONES_NAVEGABLES = new Set(['panel', 'resumen', 'cuentas', 'asientos', 'pagos', 'periodos', 'reportes']);
const ACCIONES_EXPORTAR = new Set(['exportar', 'exportarPDF', 'exportarExcel', 'descargarPDF', 'descargarExcel']);
const ACCIONES_AUDITORIA = new Set(['verAuditoria', 'consultarAuditoria', 'auditoria', 'verHistorial']);
const ACCIONES_ALERTAS = new Set(['verAlertas', 'alertas', 'verAlertasVencimientos']);
const ACCIONES_CIERRE = new Set(['cerrarPeriodo', 'consultarCerrarPeriodo']);

function listaPermisos(sesion) {
  if (!sesion || typeof sesion !== 'object') return [];
  if (Array.isArray(sesion.permisos)) return sesion.permisos;
  if (sesion.permisos && typeof sesion.permisos === 'object') return Object.values(sesion.permisos);
  return [];
}

function sesionVigente(sesion) {
  return Boolean(sesion && typeof sesion === 'object' && (!sesion.estado || sesion.estado === 'autenticada'));
}

export function obtenerPermisos(sesion) {
  return listaPermisos(sesion).map((permiso) => ({
    ...permiso,
    acciones: Array.isArray(permiso?.acciones) ? [...permiso.acciones] : []
  }));
}

export function obtenerPermiso(seccion, sesion) {
  const nombre = String(seccion ?? '');
  const permiso = listaPermisos(sesion).find((entrada) => entrada?.seccion === nombre);
  if (!permiso) return null;
  return {
    ...permiso,
    acciones: Array.isArray(permiso.acciones) ? [...permiso.acciones] : []
  };
}

export function puedeAcceder(seccion, sesion) {
  const nombre = String(seccion ?? '');
  if (!sesionVigente(sesion) || !SECCIONES_NAVEGABLES.has(nombre) || SECCIONES_EXCLUIDAS.has(nombre)) return false;
  const permiso = obtenerPermiso(nombre, sesion);
  if (!permiso || permiso.visibleEnMenu !== true) return false;
  return Boolean(permiso.acceso) && permiso.acceso !== 'noDisponible' && permiso.acceso !== 'ninguno';
}

export function puedeCerrarPeriodo(sesion) {
  if (!sesionVigente(sesion) || sesion.rolId !== 'administrador') return false;
  if (!puedeAcceder('periodos', sesion)) return false;
  const permiso = obtenerPermiso('periodos', sesion);
  return Array.isArray(permiso?.acciones) && permiso.acciones.some((accion) => ACCIONES_CIERRE.has(accion));
}

export function puedeVerAuditoria(sesion) {
  return sesionVigente(sesion) && sesion.rolId === 'auditor' && puedeAcceder('reportes', sesion);
}

export function puedeExportar(sesion) {
  if (!puedeAcceder('reportes', sesion)) return false;
  const acceso = obtenerPermiso('reportes', sesion)?.acceso;
  return ['consultar', 'gestionar', 'ver', 'registrarConsultar'].includes(acceso);
}

export function puedeVerAlertas(sesion) {
  return sesionVigente(sesion) && sesion.rolId === 'tesorero' && puedeAcceder('pagos', sesion);
}

export function puedeEjecutar(accion, sesion, seccion = null) {
  const nombre = String(accion ?? '');
  if (nombre === '' || !sesionVigente(sesion)) return false;
  if (ACCIONES_EXPORTAR.has(nombre)) return puedeExportar(sesion);
  if (ACCIONES_AUDITORIA.has(nombre)) return puedeVerAuditoria(sesion);
  if (ACCIONES_ALERTAS.has(nombre)) return puedeVerAlertas(sesion);
  if (ACCIONES_CIERRE.has(nombre)) return puedeCerrarPeriodo(sesion);

  const rol = ROLES_SEMILLA.find((entrada) => entrada.id === sesion.rolId);
  const accionesPanel = Array.isArray(sesion.accionesPanel)
    ? sesion.accionesPanel
    : (rol?.accionesPanel ?? []);
  if (accionesPanel.includes(nombre)) return true;

  const permisos = obtenerPermisos(sesion);
  if (seccion !== null && seccion !== undefined && seccion !== '') {
    const destino = String(seccion);
    if (!puedeAcceder(destino, sesion)) return false;
    const permiso = permisos.find((entrada) => entrada.seccion === destino);
    return Boolean(permiso && permiso.acciones.includes(nombre));
  }
  return permisos.some((permiso) => (
    permiso.acceso !== 'noDisponible'
    && Array.isArray(permiso.acciones)
    && permiso.acciones.includes(nombre)
  ));
}

export function opcionesDeMenu(sesion) {
  if (!sesionVigente(sesion)) return [];
  const permisos = obtenerPermisos(sesion);
  return obtenerOpcionesMenu(permisos, sesion.rolId ?? '').filter((opcion) => (
    opcion.seccion !== 'datosDemo'
    && !SECCIONES_EXCLUIDAS.has(opcion.seccion)
    && puedeAcceder(opcion.seccion, sesion)
  ));
}
