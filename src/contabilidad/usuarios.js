export function normalizarRUT(rut) {
  return String(rut ?? '').replace(/[.\-\s]/g, '').toLowerCase();
}

export function validarDigitoVerificador(rut) {
  const normalizado = normalizarRUT(rut);
  if (!/^\d{7,8}[0-9k]$/.test(normalizado)) return false;
  const cuerpo = normalizado.slice(0, -1);
  const digito = normalizado.slice(-1);
  let suma = 0;
  let factor = 2;
  for (let indice = cuerpo.length - 1; indice >= 0; indice -= 1) {
    suma += Number(cuerpo[indice]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = suma % 11;
  const esperado = resto === 0 ? '0' : resto === 1 ? 'k' : String(11 - resto);
  return esperado === digito;
}

export function formatearRUT(rut) {
  const normalizado = normalizarRUT(rut);
  if (normalizado === '') return '';
  const cuerpo = normalizado.slice(0, -1);
  const digito = normalizado.slice(-1);
  if (cuerpo.length < 7 || cuerpo.length > 8 || !/^\d+$/.test(cuerpo) || !/[0-9k]/.test(digito)) {
    return normalizado;
  }
  const agrupado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${agrupado}-${digito.toUpperCase()}`;
}

export function crearUsuario(datos = {}) {
  const rut = String(datos.rut ?? '').trim();
  return {
    rut: rut === '' ? '' : (formatearRUT(rut) || rut),
    rutNormalizado: normalizarRUT(datos.rutNormalizado ?? rut),
    nombre: String(datos.nombre ?? '').trim(),
    contraseña: String(datos.contraseña ?? ''),
    rol_id: String(datos.rol_id ?? datos.rolId ?? '').trim(),
    activo: datos.activo !== false
  };
}

export const USUARIOS_SEMILLA = Object.freeze([
  Object.freeze({
    rut: '11.111.111-1',
    rutNormalizado: '111111111',
    nombre: 'Administrador financiero',
    contraseña: 'Admin2026!',
    rol_id: 'administrador',
    activo: true
  }),
  Object.freeze({
    rut: '22.222.222-2',
    rutNormalizado: '222222222',
    nombre: 'Contador',
    contraseña: 'Contador2026!',
    rol_id: 'contador',
    activo: true
  }),
  Object.freeze({
    rut: '33.333.333-3',
    rutNormalizado: '333333333',
    nombre: 'Tesorero',
    contraseña: 'Tesorero2026!',
    rol_id: 'tesorero',
    activo: true
  }),
  Object.freeze({
    rut: '44.444.444-4',
    rutNormalizado: '444444444',
    nombre: 'Auditor',
    contraseña: 'Auditor2026!',
    rol_id: 'auditor',
    activo: true
  })
]);

export function crearUsuarios() {
  return USUARIOS_SEMILLA.map((usuario) => ({ ...usuario }));
}
