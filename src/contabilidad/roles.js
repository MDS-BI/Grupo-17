const ACCESO_NO_DISPONIBLE = 'noDisponible';
const ACCIONES_POR_ACCESO = {
  gestionar: ['crear', 'editar', 'eliminar', 'cambiarEstado', 'consultarCerrarPeriodo', 'verDetalle', 'historial', 'exportarExcel', 'exportarPdf', 'imprimir'],
  registrarConsultar: ['crear', 'editar', 'cambiarEstado', 'verDetalle', 'historial', 'exportarExcel', 'exportarPdf', 'imprimir'],
  consultar: ['verDetalle', 'historial', 'imprimir'],
  ver: [],
  [ACCESO_NO_DISPONIBLE]: []
};

const ACCIONES_ESPECIALES = {
  administrador: {
    reportes: ['verAuditoria', 'exportarExcel', 'exportarPdf', 'imprimir'],
    datosDemo: ['cargarDatos', 'restablecerDatos']
  },
  auditor: {
    reportes: ['verAuditoria', 'exportarExcel', 'exportarPdf', 'imprimir'],
    auditoria: ['verAuditoria', 'exportarExcel', 'imprimir']
  }
};

function construirPermisos(accesos, rolId) {
  return Object.fromEntries(Object.entries(accesos).map(([seccion, acceso]) => {
    const accionesBase = ACCIONES_POR_ACCESO[acceso] ?? [];
    const accionesEspeciales = ACCIONES_ESPECIALES[rolId]?.[seccion] ?? [];
    const acciones = Array.from(new Set([...accionesBase, ...accionesEspeciales]));
    return [seccion, { acceso, acciones }];
  }));
}

export const ROLES_DEMO = [
  {
    id: 'administrador',
    rolId: 'administrador',
    nombre: 'Administrador',
    nombreVisible: 'Administrador',
    panelInicio: 'integral',
    accesos: {
      panel: 'gestionar',
      resumen: 'gestionar',
      cuentas: 'gestionar',
      asientos: 'gestionar',
      pagos: 'gestionar',
      periodos: 'gestionar',
      reportes: 'gestionar',
      auditoria: 'consultar',
      entidades: ACCESO_NO_DISPONIBLE,
      documentos: ACCESO_NO_DISPONIBLE,
      busqueda: ACCESO_NO_DISPONIBLE,
      datosDemo: 'gestionar'
    }
  },
  {
    id: 'contador',
    rolId: 'contador',
    nombre: 'Contador',
    nombreVisible: 'Contador',
    panelInicio: 'contable',
    accesos: {
      panel: 'consultar',
      resumen: 'consultar',
      cuentas: 'gestionar',
      asientos: 'gestionar',
      pagos: 'consultar',
      periodos: 'registrarConsultar',
      reportes: 'consultar',
      auditoria: ACCESO_NO_DISPONIBLE,
      entidades: ACCESO_NO_DISPONIBLE,
      documentos: ACCESO_NO_DISPONIBLE,
      busqueda: ACCESO_NO_DISPONIBLE,
      datosDemo: ACCESO_NO_DISPONIBLE
    }
  },
  {
    id: 'tesorero',
    rolId: 'tesorero',
    nombre: 'Tesorero',
    nombreVisible: 'Tesorero',
    panelInicio: 'tesoreria',
    accesos: {
      panel: 'consultar',
      resumen: 'consultar',
      cuentas: 'consultar',
      asientos: 'consultar',
      pagos: 'gestionar',
      periodos: 'consultar',
      reportes: 'consultar',
      auditoria: ACCESO_NO_DISPONIBLE,
      entidades: ACCESO_NO_DISPONIBLE,
      documentos: ACCESO_NO_DISPONIBLE,
      busqueda: ACCESO_NO_DISPONIBLE,
      datosDemo: ACCESO_NO_DISPONIBLE
    }
  },
  {
    id: 'auditor',
    rolId: 'auditor',
    nombre: 'Auditor',
    nombreVisible: 'Auditor',
    panelInicio: 'auditoria',
    accesos: {
      panel: 'consultar',
      resumen: 'consultar',
      cuentas: 'consultar',
      asientos: 'consultar',
      pagos: 'consultar',
      periodos: 'consultar',
      reportes: 'registrarConsultar',
      auditoria: 'consultar',
      entidades: ACCESO_NO_DISPONIBLE,
      documentos: ACCESO_NO_DISPONIBLE,
      busqueda: ACCESO_NO_DISPONIBLE,
      datosDemo: ACCESO_NO_DISPONIBLE
    }
  }
].map((rol) => ({
  ...rol,
  permisos: construirPermisos(rol.accesos, rol.id),
  acciones: Object.values(construirPermisos(rol.accesos, rol.id)).flatMap((permiso) => permiso.acciones)
}));

export const ROLES = ROLES_DEMO;

export function obtenerRol(identificador) {
  if (!identificador) return null;
  const clave = String(identificador).toLowerCase();
  return ROLES_DEMO.find((rol) => rol.id === clave || rol.rolId === clave) ?? null;
}

export function obtenerRoles() {
  return ROLES_DEMO.map((rol) => ({ ...rol }));
}

export function obtenerPermisosRol(identificador) {
  const rol = obtenerRol(identificador);
  return rol ? rol.permisos : {};
}

export const OBTENER_ROL = obtenerRol;
export const OBTENER_PERMISOS_ROL = obtenerPermisosRol;
