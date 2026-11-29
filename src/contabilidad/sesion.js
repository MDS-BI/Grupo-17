import { cargarColeccion, leerSesion, guardarSesion, borrarSesion } from './almacenamiento.js';
import { fechaHoyISO } from './fechas.js';
import { crearUsuarios, normalizarRUT } from './usuarios.js';
import { crearRoles, PANEL_POR_ROL } from './roles.js';
import { validarCredenciales, mensajesAcceso } from './validaciones-acceso.js';
import {
  obtenerPermiso,
  obtenerPermisos as permisosDeSesion,
  puedeAcceder as accesoPermiso,
  puedeEjecutar as ejecutarPermiso
} from './permisos.js';

function usuariosDisponibles() {
  const usuarios = cargarColeccion('usuarios', crearUsuarios());
  return Array.isArray(usuarios) && usuarios.length > 0 ? usuarios : crearUsuarios();
}

function rolesDisponibles() {
  const roles = cargarColeccion('roles', crearRoles());
  return Array.isArray(roles) && roles.length > 0 ? roles : crearRoles();
}

function marcaInicial(fechaActual) {
  const texto = String(fechaActual ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(texto)) {
    const fecha = new Date(texto);
    if (!Number.isNaN(fecha.getTime())) return fecha.toISOString();
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return `${texto}T00:00:00.000Z`;
  return `${fechaHoyISO()}T00:00:00.000Z`;
}

export function crearSesion(usuario, rol, id = 'ses-1', fechaActual = fechaHoyISO()) {
  const permisos = Array.isArray(rol?.permisos)
    ? rol.permisos.map((permiso) => ({ ...permiso, acciones: Array.isArray(permiso?.acciones) ? [...permiso.acciones] : [] }))
    : [];
  return {
    id: String(id ?? 'ses-1'),
    usuarioRut: usuario?.rut ?? '',
    usuarioNombre: usuario?.nombre ?? '',
    rolId: rol?.id ?? '',
    permisos,
    panelInicio: rol?.panelInicio ?? PANEL_POR_ROL[rol?.id] ?? '',
    estado: 'autenticada',
    iniciadaEn: marcaInicial(fechaActual)
  };
}

export function iniciarSesion(rut, contraseña, fechaActual = fechaHoyISO()) {
  const validacion = validarCredenciales(rut, contraseña);
  if (!validacion.valido) return { error: validacion.mensaje, errores: validacion.errores };

  const normalizado = validacion.rutNormalizado ?? normalizarRUT(rut);
  const textoContraseña = String(contraseña ?? '');
  const usuario = usuariosDisponibles().find((entrada) => (
    normalizarRUT(entrada?.rutNormalizado ?? entrada?.rut) === normalizado
  ));
  if (!usuario || String(usuario.contraseña ?? '') !== textoContraseña) {
    return { error: mensajesAcceso.credencialesInvalidas, errores: {} };
  }
  if (usuario.activo === false) {
    return { error: mensajesAcceso.usuarioInactivo, errores: {} };
  }

  const rolId = usuario.rol_id ?? usuario.rolId;
  const rol = rolesDisponibles().find((entrada) => entrada?.id === rolId);
  if (!rol) {
    return { error: mensajesAcceso.rolInvalido, errores: {} };
  }

  const sesion = crearSesion(usuario, rol, 'ses-1', fechaActual);
  guardarSesion(sesion);
  return { sesion };
}

export function cerrarSesion() {
  borrarSesion();
  return true;
}

export function obtenerSesionActiva() {
  const sesion = leerSesion();
  if (!sesion || typeof sesion !== 'object') return null;
  if (sesion.estado && sesion.estado !== 'autenticada') return null;
  return sesion;
}

export function obtenerPanelInicio() {
  return obtenerSesionActiva()?.panelInicio ?? '';
}

export function obtenerPermisos(seccion) {
  const sesion = obtenerSesionActiva();
  if (seccion === undefined || seccion === null) return permisosDeSesion(sesion);
  return obtenerPermiso(seccion, sesion);
}

export function puedeAcceder(seccion) {
  return accesoPermiso(seccion, obtenerSesionActiva());
}

export function puedeEjecutar(accion, seccion = null) {
  return ejecutarPermiso(accion, obtenerSesionActiva(), seccion);
}
