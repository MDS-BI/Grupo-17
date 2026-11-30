export const SECCIONES_DOMINIO = [
  'panel', 'resumen', 'cuentas', 'asientos', 'pagos', 'periodos',
  'reportes', 'entidades', 'documentos', 'busqueda', 'datosDemo'
];

export const MATRIZ_ACCESO = {
  administrador: {
    panel: 'ver', resumen: 'ver', cuentas: 'gestionar', asientos: 'gestionar',
    pagos: 'gestionar', periodos: 'gestionar', reportes: 'consultar',
    entidades: 'noDisponible', documentos: 'noDisponible', busqueda: 'noDisponible', datosDemo: 'gestionar'
  },
  contador: {
    panel: 'ver', resumen: 'ver', cuentas: 'gestionar', asientos: 'gestionar',
    pagos: 'noDisponible', periodos: 'noDisponible', reportes: 'consultar',
    entidades: 'noDisponible', documentos: 'noDisponible', busqueda: 'noDisponible', datosDemo: 'noDisponible'
  },
  tesorero: {
    panel: 'ver', resumen: 'noDisponible', cuentas: 'noDisponible', asientos: 'noDisponible',
    pagos: 'registrarConsultar', periodos: 'noDisponible', reportes: 'noDisponible',
    entidades: 'noDisponible', documentos: 'noDisponible', busqueda: 'noDisponible', datosDemo: 'noDisponible'
  },
  auditor: {
    panel: 'ver', resumen: 'noDisponible', cuentas: 'noDisponible', asientos: 'noDisponible',
    pagos: 'noDisponible', periodos: 'noDisponible', reportes: 'consultar',
    entidades: 'noDisponible', documentos: 'noDisponible', busqueda: 'noDisponible', datosDemo: 'noDisponible'
  }
};

export function accionesParaAcceso(acceso) {
  if (acceso === 'gestionar') return ['crear', 'editar', 'eliminar', 'cambiarEstado', 'consultarCerrarPeriodo'];
  if (acceso === 'registrarConsultar') return ['crear', 'editar', 'cambiarEstado'];
  return [];
}

export function construirPermisos(rolId) {
  const matriz = MATRIZ_ACCESO[rolId] || MATRIZ_ACCESO.auditor;
  return SECCIONES_DOMINIO.map((seccion) => {
    const acceso = matriz[seccion] || 'noDisponible';
    const visibleEnMenu = !['noDisponible', 'entidades', 'documentos', 'busqueda', 'datosDemo'].includes(seccion);
    return {
      seccion,
      acceso,
      acciones: accionesParaAcceso(acceso),
      visibleEnMenu
    };
  });
}

export function obtenerPermiso(seccion, sesion) {
  if (!sesion) return null;
  const permisos = sesion.permisos || construirPermisos(sesion.rolId);
  return permisos.find((permiso) => permiso.seccion === seccion) || null;
}

export function puedeAcceder(seccion, sesion) {
  const permiso = obtenerPermiso(seccion, sesion);
  return Boolean(permiso && permiso.acceso !== 'noDisponible');
}

export function puedeEjecutar(accion, sesion, seccion) {
  if (!sesion || sesion.estado !== 'autenticada') return false;
  if (accion === 'cargarDatos' || accion === 'restablecerDatos') {
    return sesion.rolId === 'administrador';
  }
  if (accion === 'verAuditoria') return ['auditor', 'administrador'].includes(sesion.rolId);
  if (accion === 'cerrarSesion') return true;
  const permiso = obtenerPermiso(seccion, sesion);
  if (!permiso || permiso.acceso === 'noDisponible') return false;
  if (accion === 'exportarPDF' || accion === 'exportarExcel' || accion === 'consultar') {
    return seccion === 'reportes' && permiso.acceso !== 'noDisponible';
  }
  if (accion === 'cerrarPeriodo') return sesion.rolId === 'administrador' && permiso.acciones.includes('consultarCerrarPeriodo');
  return permiso.acciones.includes(accion);
}

export function obtenerOpcionesMenu(sesion, ancho = 'escritorio') {
  const opciones = construirPermisos(sesion?.rolId || 'auditor')
    .filter((permiso) => permiso.visibleEnMenu && permiso.seccion !== 'datosDemo')
    .map((permiso) => ({
      seccion: permiso.seccion,
      etiqueta: etiquetasSeccion[permiso.seccion],
      destino: permiso.seccion,
      acceso: permiso.acceso,
      puedeAcceder: puedeAcceder(permiso.seccion, sesion),
      activo: false
    }));
  return { opciones, ancho, esMovil: ancho === 'movil' };
}

const etiquetasSeccion = {
  panel: 'Panel',
  resumen: 'Resumen financiero',
  cuentas: 'Cuentas contables',
  asientos: 'Asientos contables',
  pagos: 'Pagos y cobros',
  periodos: 'Periodos contables',
  reportes: 'Reportes financieros'
};
