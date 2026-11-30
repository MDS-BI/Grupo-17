import { USUARIOS_SEMILLA } from './semilla.js';

const LIMPIAR_RUT = /[^0-9kK]/g;

export function normalizarRUT(rut) {
  return String(rut ?? '').replace(LIMPIAR_RUT, '').toLowerCase();
}

export function formatearRUT(rut) {
  const normalizado = normalizarRUT(rut);
  if (normalizado.length < 2) return normalizado.toUpperCase();
  const cuerpo = normalizado.slice(0, -1);
  const digito = normalizado.slice(-1).toUpperCase();
  const grupos = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grupos}-${digito}`;
}

export function calcularDigitoVerificador(cuerpo) {
  let suma = 0;
  let multiplicador = 2;
  for (let indice = cuerpo.length - 1; indice >= 0; indice -= 1) {
    suma += Number(cuerpo[indice]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'k';
  return String(resto);
}

export function validarRUT(rut) {
  const normalizado = normalizarRUT(rut);
  if (!/^\d{7,8}[0-9k]$/.test(normalizado)) return false;
  return calcularDigitoVerificador(normalizado.slice(0, -1)) === normalizado.slice(-1);
}

export function validarFormatoRUT(rut) {
  return validarRUT(rut);
}

export function obtenerUsuarios() {
  return USUARIOS_SEMILLA.map((usuario) => ({ ...usuario }));
}

export function buscarUsuarioPorRUT(rut, usuarios = obtenerUsuarios()) {
  const normalizado = normalizarRUT(rut);
  const cuerpo = normalizado.slice(0, -1);
  return usuarios.find((usuario) => {
    const guardado = normalizarRUT(usuario.rut ?? usuario.rutNormalizado ?? '');
    return guardado === normalizado || guardado === cuerpo;
  }) || null;
}
