function permiso(seccion, acceso, acciones = [], visibleEnMenu = false) {
  return Object.freeze({
    seccion,
    acceso,
    acciones: Object.freeze([...acciones]),
    visibleEnMenu
  });
}

export const PANEL_POR_ROL = Object.freeze({
  administrador: 'integral',
  contador: 'contable',
  tesorero: 'tesoreria',
  auditor: 'auditoria'
});

export const MATRIZ_PERMISOS = Object.freeze({
  administrador: Object.freeze([
    permiso('panel', 'ver', [], true),
    permiso('resumen', 'consultar', [], true),
    permiso('cuentas', 'gestionar', ['crear', 'editar', 'eliminar'], true),
    permiso('asientos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado'], true),
    permiso('pagos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado'], true),
    permiso('periodos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado', 'consultarCerrarPeriodo'], true),
    permiso('reportes', 'consultar', [], true),
    permiso('auditoria', 'ver', [], false),
    permiso('alertas', 'consultar', [], false),
    permiso('entidades', 'noDisponible', [], false),
    permiso('documentos', 'noDisponible', [], false),
    permiso('busqueda', 'noDisponible', [], false),
    permiso('datosDemo', 'gestionar', ['cargarDatos', 'restablecerDatos'], false)
  ]),
  contador: Object.freeze([
    permiso('panel', 'ver', [], true),
    permiso('resumen', 'consultar', [], true),
    permiso('cuentas', 'gestionar', ['crear', 'editar', 'eliminar'], true),
    permiso('asientos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado'], true),
    permiso('pagos', 'noDisponible', [], false),
    permiso('periodos', 'noDisponible', [], false),
    permiso('reportes', 'consultar', [], true),
    permiso('auditoria', 'noDisponible', [], false),
    permiso('alertas', 'noDisponible', [], false),
    permiso('entidades', 'noDisponible', [], false),
    permiso('documentos', 'noDisponible', [], false),
    permiso('busqueda', 'noDisponible', [], false),
    permiso('datosDemo', 'noDisponible', [], false)
  ]),
  tesorero: Object.freeze([
    permiso('panel', 'ver', [], true),
    permiso('resumen', 'noDisponible', [], false),
    permiso('cuentas', 'noDisponible', [], false),
    permiso('asientos', 'noDisponible', [], false),
    permiso('pagos', 'registrarConsultar', ['crear', 'editar', 'cambiarEstado'], true),
    permiso('periodos', 'noDisponible', [], false),
    permiso('reportes', 'noDisponible', [], false),
    permiso('auditoria', 'noDisponible', [], false),
    permiso('alertas', 'consultar', [], false),
    permiso('entidades', 'noDisponible', [], false),
    permiso('documentos', 'noDisponible', [], false),
    permiso('busqueda', 'noDisponible', [], false),
    permiso('datosDemo', 'noDisponible', [], false)
  ]),
  auditor: Object.freeze([
    permiso('panel', 'ver', [], true),
    permiso('resumen', 'noDisponible', [], false),
    permiso('cuentas', 'noDisponible', [], false),
    permiso('asientos', 'noDisponible', [], false),
    permiso('pagos', 'noDisponible', [], false),
    permiso('periodos', 'noDisponible', [], false),
    permiso('reportes', 'consultar', [], true),
    permiso('auditoria', 'consultar', [], false),
    permiso('alertas', 'noDisponible', [], false),
    permiso('entidades', 'noDisponible', [], false),
    permiso('documentos', 'noDisponible', [], false),
    permiso('busqueda', 'noDisponible', [], false),
    permiso('datosDemo', 'noDisponible', [], false)
  ])
});

const NOMBRES_ROL = Object.freeze({
  administrador: 'Administrador financiero',
  contador: 'Contador',
  tesorero: 'Tesorero',
  auditor: 'Auditor'
});

const ACCIONES_PANEL = Object.freeze({
  administrador: Object.freeze(['cargarDatos', 'restablecerDatos', 'cerrarSesion']),
  contador: Object.freeze(['cerrarSesion']),
  tesorero: Object.freeze(['cerrarSesion']),
  auditor: Object.freeze(['cerrarSesion'])
});

export const ROLES_SEMILLA = Object.freeze(Object.keys(MATRIZ_PERMISOS).map((id) => Object.freeze({
  id,
  nombre: NOMBRES_ROL[id],
  panelInicio: PANEL_POR_ROL[id],
  permisos: MATRIZ_PERMISOS[id],
  accionesPanel: ACCIONES_PANEL[id]
})));

export function crearRoles() {
  return ROLES_SEMILLA.map((rol) => ({
    ...rol,
    permisos: rol.permisos.map((entrada) => ({ ...entrada, acciones: [...entrada.acciones] })),
    accionesPanel: [...rol.accionesPanel]
  }));
}
