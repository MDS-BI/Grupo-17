import { validarRUT, normalizarRUT } from './usuarios.js';

export const MENSAJE_CREDENCIALES = 'RUT o contraseña incorrectos';
export const MENSAJE_RUT_INVALIDO = 'El RUT ingresado no es válido';
export const MENSAJE_INACTIVO = 'Usuario inactivo. Contacta al administrador.';
export const MENSAJE_ROL_INVALIDO = 'El usuario no tiene un rol válido asignado.';
export const MENSAJE_ACCESO = 'Acceso no disponible';
export const MENSAJE_SECCION_NO_DISPONIBLE = 'Sección no disponible';

export function validarCredenciales(rut, contraseña) {
  const errores = {};
  if (!String(rut ?? '').trim()) errores.rut = 'Ingrese su RUT.';
  else if (!validarRUT(rut)) errores.rut = MENSAJE_RUT_INVALIDO;
  if (!String(contraseña ?? '')) errores.contraseña = 'Ingrese su contraseña.';
  return { valido: Object.keys(errores).length === 0, errores, rutNormalizado: normalizarRUT(rut) };
}

export function mensajeParaUsuarioInactivo() {
  return MENSAJE_INACTIVO;
}

export function mensajeParaRolInvalido() {
  return MENSAJE_ROL_INVALIDO;
}
