import { normalizarRUT, validarDigitoVerificador } from './usuarios.js';

export const mensajesAcceso = Object.freeze({
  credencialesInvalidas: 'RUT o contraseña incorrectos',
  usuarioInactivo: 'Usuario inactivo. Contacta al administrador.',
  rolInvalido: 'El usuario no tiene un rol válido asignado.',
  camposObligatorios: 'Ingresa RUT y contraseña.',
  rutRequerido: 'Ingresa el RUT.',
  contraseñaRequerida: 'Ingresa la contraseña.',
  rutInvalido: 'El RUT ingresado no es válido'
});

export function validarFormatoRUT(rut) {
  return /^\d{7,8}[0-9k]$/.test(normalizarRUT(rut));
}

export function validarCredenciales(rut, contraseña) {
  const textoRUT = String(rut ?? '').trim();
  const textoContraseña = String(contraseña ?? '');
  const errores = {};

  if (textoRUT === '') errores.rut = mensajesAcceso.rutRequerido;
  else if (!validarFormatoRUT(textoRUT) || !validarDigitoVerificador(textoRUT)) errores.rut = mensajesAcceso.rutInvalido;
  if (textoContraseña.trim() === '') errores.contraseña = mensajesAcceso.contraseñaRequerida;

  if (Object.keys(errores).length > 0) {
    let mensaje = errores.rut ?? errores.contraseña;
    if (errores.rut === mensajesAcceso.rutInvalido) mensaje = mensajesAcceso.rutInvalido;
    else if (errores.rut && errores.contraseña) mensaje = mensajesAcceso.camposObligatorios;
    return { valido: false, mensaje, errores };
  }

  return { valido: true, mensaje: '', errores: {}, rutNormalizado: normalizarRUT(textoRUT) };
}
