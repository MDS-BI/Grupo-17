import { CLAVES, cargarColeccion, guardarColeccion } from './almacenamiento.js';
import { ROLES_SEMILLA } from './semilla.js';
import { buscarUsuarioPorRUT } from './usuarios.js';
import {
  validarCredenciales, MENSAJE_CREDENCIALES, MENSAJE_INACTIVO, MENSAJE_ROL_INVALIDO
} from './validaciones-acceso.js';
import {
  construirPermisos, puedeAcceder as verificarAcceso, puedeEjecutar as verificarEjecucion
} from './permisos.js';

export function obtenerSesionActiva() {
  const sesion = cargarColeccion(CLAVES.sesion, null);
  if (!sesion || sesion.estado !== 'autenticada') return null;
  return sesion;
}

export function iniciarSesion(rut, contraseña) {
  const validacion = validarCredenciales(rut, contraseña);
  if (!validacion.valido) {
    return { ok: false, errores: validacion.errores };
  }
  const usuarios = cargarColeccion(CLAVES.usuarios, []);
  const usuario = buscarUsuarioPorRUT(rut, usuarios.length ? usuarios : undefined);
  const rolId = usuario?.rol_id || usuario?.rolId;
  if (!usuario || usuario.contraseña !== contraseña) {
    return { ok: false, mensaje: MENSAJE_CREDENCIALES };
  }
  if (usuario.activo === false) {
    return { ok: false, mensaje: MENSAJE_INACTIVO };
  }
  const rolesGuardados = cargarColeccion(CLAVES.roles, []);
  const roles = rolesGuardados.length ? rolesGuardados : ROLES_SEMILLA;
  const rol = roles.find((registro) => registro.id === rolId);
  if (!rol) {
    return { ok: false, mensaje: MENSAJE_ROL_INVALIDO };
  }
  const sesion = {
    id: `ses-${Date.now()}`,
    usuarioRut: usuario.rut,
    usuarioNombre: usuario.nombre,
    rolId,
    rolNombre: rol.nombre,
    permisos: (rol.permisos || construirPermisos(rolId)).map((permiso) => ({ ...permiso })),
    panelInicio: rol.panelInicio,
    estado: 'autenticada',
    iniciadaEn: new Date().toISOString()
  };
  guardarColeccion(CLAVES.sesion, sesion);
  return { ok: true, sesion };
}

export function cerrarSesion() {
  guardarColeccion(CLAVES.sesion, null);
  return true;
}

export function obtenerPermisos(seccion, sesion = obtenerSesionActiva()) {
  if (!sesion) return null;
  return (sesion.permisos || construirPermisos(sesion.rolId)).find((permiso) => permiso.seccion === seccion) || null;
}

export function puedeAcceder(seccion, sesion = obtenerSesionActiva()) {
  return verificarAcceso(seccion, sesion);
}

export function puedeEjecutar(accion, sesion = obtenerSesionActiva(), seccion) {
  return verificarEjecucion(accion, sesion, seccion);
}

export function obtenerPanelInicio(sesion = obtenerSesionActiva()) {
  return sesion?.panelInicio || null;
}

export function obtenerSesionParaEvento() {
  const sesion = obtenerSesionActiva();
  if (!sesion) return null;
  return {
    usuarioRut: sesion.usuarioRut,
    usuarioNombre: sesion.usuarioNombre,
    rolId: sesion.rolId,
    rolNombre: sesion.rolNombre
  };
}
