import { userConfig } from '../module-config.js';
import { ROLES_DEMO, obtenerPermisosRol, obtenerRol } from './roles.js';

export const MATRIZ_PERMISOS = Object.fromEntries(
  ROLES_DEMO.map((rol) => [rol.id, { ...rol.accesos }])
);

export const ACCESO_SECCIONES = [
  { seccion: 'panel', etiqueta: userConfig.labels.panel, icono: 'layout-dashboard', ruta: '#panel', orden: 1 },
  { seccion: 'resumen', etiqueta: userConfig.labels.resumen, icono: 'chart-pie', ruta: '#resumen', orden: 2 },
  { seccion: 'cuentas', etiqueta: userConfig.labels.cuentas, icono: 'book-open', ruta: '#cuentas', orden: 3 },
  { seccion: 'asientos', etiqueta: userConfig.labels.asientos, icono: 'file-text', ruta: '#asientos', orden: 4 },
  { seccion: 'pagos', etiqueta: userConfig.labels.pagos, icono: 'banknote', ruta: '#pagos', orden: 5 },
  { seccion: 'periodos', etiqueta: userConfig.labels.periodos, icono: 'calendar', ruta: '#periodos', orden: 6 },
  { seccion: 'reportes', etiqueta: userConfig.labels.reportes, icono: 'bar-chart', ruta: '#reportes', orden: 7 }
];

function identificadorRol(sesion) {
  return sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? null;
}

export function obtenerPermiso(seccion, sesion) {
  const permisos = obtenerPermisosRol(identificadorRol(sesion));
  const permiso = permisos[seccion];
  if (!permiso) return { acceso: 'noDisponible', acciones: [] };
  return { acceso: permiso.acceso, acciones: [...permiso.acciones] };
}

export function tieneAcceso(seccion, sesion) {
  return obtenerPermiso(seccion, sesion).acceso !== 'noDisponible';
}

export function puedeAcceder(seccion, sesion) {
  return tieneAcceso(seccion, sesion);
}

export function puedeEditar(seccion, sesion) {
  const permiso = obtenerPermiso(seccion, sesion);
  return permiso.acciones.includes('editar') || permiso.acceso === 'gestionar';
}

export function puedeEliminar(seccion, sesion) {
  return obtenerPermiso(seccion, sesion).acciones.includes('eliminar');
}

export function puedeExportar(seccion, sesion) {
  const permiso = obtenerPermiso(seccion, sesion);
  return permiso.acciones.some((accion) => accion.startsWith('exportar')) || permiso.acceso === 'gestionar';
}

export function opcionesMenu(sesion, ancho = 'escritorio') {
  const opciones = ACCESO_SECCIONES.map((seccion) => ({
    ...seccion,
    puedeAcceder: tieneAcceso(seccion.seccion, sesion),
    activo: false
  }));
  Object.defineProperties(opciones, {
    opciones: { value: opciones, enumerable: false },
    ancho: { value: ancho, enumerable: false },
    menuAbierto: { value: ancho !== 'movil', enumerable: false },
    modulo: { value: userConfig.nombreModulo, enumerable: false },
    iconos: {
      value: Object.fromEntries(ACCESO_SECCIONES.map((opcion) => [opcion.seccion, opcion.icono])),
      enumerable: false
    },
    paleta: { value: { primario: '#17324d', acento: userConfig.colorAcento }, enumerable: false }
  });
  return opciones;
}
