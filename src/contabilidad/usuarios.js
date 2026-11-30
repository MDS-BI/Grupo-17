export function normalizarRUT(rut) {
  const limpio = String(rut ?? '')
    .replace(/[\s.-]/g, '')
    .toUpperCase();
  if (!/^\d{7,8}[0-9K]$/.test(limpio)) return '';
  const cuerpo = limpio.slice(0, -1).replace(/^0+/, '') || '0';
  return `${cuerpo}${limpio.slice(-1)}`;
}

function agruparCuerpoRUT(cuerpo) {
  const partes = [];
  let resto = cuerpo;
  while (resto.length > 3) {
    partes.unshift(resto.slice(-3));
    resto = resto.slice(0, -3);
  }
  partes.unshift(resto);
  return partes.join('.');
}

export function formatearRUT(rut) {
  const normalizado = normalizarRUT(rut);
  if (!normalizado) return '';
  const cuerpo = normalizado.slice(0, -1);
  const digito = normalizado.slice(-1);
  return `${agruparCuerpoRUT(cuerpo)}-${digito}`;
}

export function formatearRUTEnEdicion(rut) {
  const limpio = String(rut ?? '')
    .replace(/[^0-9kK]/g, '')
    .toUpperCase()
    .slice(0, 9);
  if (!limpio) return '';
  if (limpio.length === 1) return limpio;
  const cuerpo = limpio.slice(0, -1);
  const digito = limpio.slice(-1);
  return `${agruparCuerpoRUT(cuerpo)}-${digito}`;
}

export function validarFormatoRUT(rut) {
  return normalizarRUT(rut).length > 0;
}

export function formatearRUTVisible(rut) {
  return formatearRUT(rut);
}

export function obtenerUsuarios() {
  return USUARIOS_DEMO.map((usuario) => ({ ...usuario }));
}

export const USUARIOS_DEMO = [
  {
    id: 'usr-administrador',
    rut: '11.111.111-1',
    rutNormalizado: '111111111',
    nombre: 'María González',
    contraseña: 'Admin2026!',
    rolId: 'administrador',
    rol_id: 'administrador',
    activo: true
  },
  {
    id: 'usr-contador',
    rut: '22.222.222-2',
    rutNormalizado: '222222222',
    nombre: 'Carlos Muñoz',
    contraseña: 'Contador2026!',
    rolId: 'contador',
    rol_id: 'contador',
    activo: true
  },
  {
    id: 'usr-tesorero',
    rut: '33.333.333-3',
    rutNormalizado: '333333333',
    nombre: 'Ana Rojas',
    contraseña: 'Tesorero2026!',
    rolId: 'tesorero',
    rol_id: 'tesorero',
    activo: true
  },
  {
    id: 'usr-auditor',
    rut: '44.444.444-4',
    rutNormalizado: '444444444',
    nombre: 'Luis Fernández',
    contraseña: 'Auditor2026!',
    rolId: 'auditor',
    rol_id: 'auditor',
    activo: true
  }
];

export function OBTENER_USUARIO_POR_RUT(rut) {
  const normalizado = normalizarRUT(rut);
  if (!normalizado) return null;
  const usuario = USUARIOS_DEMO.find((registro) => registro.rutNormalizado === normalizado);
  return usuario ? { ...usuario } : null;
}

export const obtenerUsuarioPorRut = OBTENER_USUARIO_POR_RUT;
