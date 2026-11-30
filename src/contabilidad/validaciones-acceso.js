import { CLAVES, inicializarEstadoContable, leerColeccion } from './almacenamiento.js';
import { normalizarRUT } from './usuarios.js';
import { obtenerRol } from './roles.js';

export function validarAcceso(rut, contraseña) {
  inicializarEstadoContable();
  const erroresVacios = { rut: '', contraseña: '' };
  const normalizado = normalizarRUT(rut);
  if (!normalizado) {
    const mensaje = 'El RUT no es válido.';
    return { valido: false, errores: { rut: mensaje, contraseña: '' }, mensaje };
  }
  const usuarios = leerColeccion(CLAVES.usuarios, []);
  const usuario = usuarios.find((registro) => (
    registro.rutNormalizado === normalizado || normalizarRUT(registro.rut) === normalizado
  ));
  if (!usuario || usuario.contraseña !== contraseña) {
    return {
      valido: false,
      errores: { rut: '', contraseña: 'Contraseña incorrecta.' },
      mensaje: 'RUT o contraseña incorrectos'
    };
  }
  if (usuario.activo === false) {
    return {
      valido: false,
      errores: { ...erroresVacios },
      mensaje: 'Usuario inactivo. Contacta al administrador.'
    };
  }
  const rolId = usuario.rol_id ?? usuario.rolId;
  const roles = leerColeccion(CLAVES.roles, []);
  const rolValido = roles.some((rol) => (rol.id ?? rol.rolId) === rolId) || obtenerRol(rolId) !== null;
  if (!rolValido) {
    return {
      valido: false,
      errores: { ...erroresVacios },
      mensaje: 'El usuario no tiene un rol válido asignado.'
    };
  }
  return { valido: true, errores: { ...erroresVacios }, mensaje: '' };
}
