import { obtenerPermiso } from './permisos.js';

const MATRIZ_BASE = {
  asiento: {
    borrador: ['Editar', 'Aprobar', 'Eliminar', 'Historial'],
    aprobado: ['Ver detalle', 'Anular', 'Historial'],
    cancelado: ['Ver detalle', 'Historial'],
    anulado: ['Ver detalle', 'Historial']
  },
  pago: {
    pendiente: ['Editar', 'Marcar pagado', 'Anular', 'Historial'],
    vencido: ['Editar', 'Marcar pagado', 'Anular', 'Historial'],
    pagado: ['Ver detalle', 'Historial'],
    anulado: ['Ver detalle', 'Historial']
  },
  periodo: {
    abierto: ['Editar', 'Cerrar'],
    cerrado: []
  }
};

const ACCIONES_PERMISO = {
  'Editar': 'editar',
  'Aprobar': 'cambiarEstado',
  'Eliminar': 'eliminar',
  'Anular': 'cambiarEstado',
  'Marcar pagado': 'cambiarEstado',
  'Cerrar': 'consultarCerrarPeriodo',
  'Ver detalle': 'verDetalle',
  'Historial': 'historial'
};

const ACCIONES_NEUTRAS = new Set(['Ver detalle', 'Historial']);
const ACCIONES_PELIGRO = new Set(['Eliminar', 'Anular']);
const ACCIONES_PRIMARIAS = new Set(['Editar', 'Aprobar', 'Marcar pagado', 'Cerrar']);

function normalizar(valor) {
  return String(valor ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .replace(/s$/, '');
}

function accionesPermitidas(permisos, seccion) {
  if (!permisos) return null;
  if (Array.isArray(permisos)) return permisos;
  if (Array.isArray(permisos.acciones)) return permisos.acciones;
  if (permisos.sesion) return obtenerPermiso(seccion ?? permisos.seccion, permisos.sesion).acciones;
  if (permisos.rolId || permisos.rol_id || permisos.rol) {
    return obtenerPermiso(seccion ?? 'asientos', permisos).acciones;
  }
  return null;
}

export function filtrarAccionesPermitidas(acciones, permisos = null) {
  if (!Array.isArray(acciones)) return [];
  const permitidas = accionesPermitidas(permisos);
  if (!permitidas) return [...acciones];
  return acciones.filter((accion) => {
    if (ACCIONES_NEUTRAS.has(accion)) return true;
    const requerida = ACCIONES_PERMISO[accion] ?? 'verDetalle';
    return permitidas.includes(requerida);
  });
}

export function obtenerAcciones(tipo, estado, permisos = null) {
  const grupo = MATRIZ_BASE[normalizar(tipo)];
  if (!grupo) return [];
  const acciones = grupo[normalizar(estado)] ?? [];
  return filtrarAccionesPermitidas(acciones, permisos);
}

export function obtenerClaseAccion(accion) {
  if (ACCIONES_NEUTRAS.has(accion)) return 'neutro';
  if (ACCIONES_PELIGRO.has(accion)) return 'peligro';
  if (ACCIONES_PRIMARIAS.has(accion)) return 'primario';
  return 'neutro';
}

export function claseAccion(accion) {
  return obtenerClaseAccion(accion);
}

export const obtenerAccionesTabla = obtenerAcciones;

export function obtenerEtiquetasVisibles(tipo, estado, permisos = null) {
  return obtenerAcciones(tipo, estado, permisos);
}

export function puedeMostrarAccion(tipo, estado, etiqueta, permisos = null) {
  return obtenerAcciones(tipo, estado, permisos).includes(etiqueta);
}
