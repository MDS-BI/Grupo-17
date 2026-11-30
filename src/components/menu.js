import { ACCESO_SECCIONES, obtenerPermiso } from '../contabilidad/permisos.js';
import { ICONOS } from '../contabilidad/interfaz-config.js';
import { escapeHtml, renderIcono } from './utiles.js';

const ROLES_CON_ACCESO = Object.freeze({
  panel: Object.freeze(['administrador', 'contador', 'tesorero', 'auditor']),
  resumen: Object.freeze(['administrador', 'contador']),
  cuentas: Object.freeze(['administrador', 'contador']),
  asientos: Object.freeze(['administrador', 'contador']),
  pagos: Object.freeze(['administrador', 'tesorero']),
  periodos: Object.freeze(['administrador']),
  reportes: Object.freeze(['administrador', 'contador', 'auditor'])
});

const MAPA_BASE = Object.freeze(Object.fromEntries(ACCESO_SECCIONES.map((opcion) => [
  opcion.seccion,
  Object.freeze({
    destino: opcion.seccion,
    etiqueta: opcion.etiqueta,
    icono: ICONOS[opcion.seccion] ?? opcion.icono,
    visible: true,
    roles: ROLES_CON_ACCESO[opcion.seccion],
    control: `${opcion.etiqueta} en el menú`
  })
])));

export function obtenerMapaNavegacion() {
  return MAPA_BASE;
}

function identificadorRol(sesion, permisos) {
  const origen = sesion ?? permisos;
  return String(origen?.rolId ?? origen?.rol_id ?? origen?.rol ?? '').trim().toLowerCase();
}

function accesible(opcion, permisos, sesion) {
  const rolId = identificadorRol(sesion, permisos);
  const dominio = obtenerPermiso(opcion.destino, sesion ?? permisos);
  const permitidoDominio = dominio.acceso !== 'noDisponible';
  if (!rolId) return permitidoDominio;
  return permitidoDominio && opcion.roles.includes(rolId);
}

export function renderizarMenu(permisos, sesion, ancho = 'escritorio', vistaActiva = 'panel') {
  const opciones = ACCESO_SECCIONES.map((entrada) => {
    const opcion = MAPA_BASE[entrada.seccion];
    const permitido = accesible(opcion, permisos, sesion);
    const activa = entrada.seccion === vistaActiva;
    const atributos = [
      'type="button"',
      `class="opcion-menu${permitido ? '' : ' opcion-no-disponible'}${activa ? ' opcion-activa' : ''}"`,
      'data-menu="opcion"',
      `data-destino="${escapeHtml(opcion.destino)}"`,
      `data-rol="${escapeHtml(identificadorRol(sesion, permisos))}"`,
      `aria-label="${escapeHtml(opcion.etiqueta)}"`,
      activa ? 'aria-current="page"' : '',
      permitido ? '' : 'aria-disabled="true" title="Acceso no disponible"'
    ].filter(Boolean).join(' ');
    return `<button ${atributos}>${renderIcono(opcion.icono)}<span class="texto-opcion">${escapeHtml(opcion.etiqueta)}</span></button>`;
  }).join('');
  return `<nav class="menu-navegacion" data-ancho="${escapeHtml(ancho === 'movil' ? 'movil' : 'escritorio')}" aria-label="Menú principal del módulo">${opciones}</nav>`;
}

export function esAccion(control) {
  const nombre = typeof control === 'string'
    ? control
    : control?.dataset?.accion ?? control?.accion ?? control?.dataAccion ?? '';
  const normalizado = String(nombre ?? '').trim().toLowerCase().replace(/_/g, '-');
  return [
    'cargardatos',
    'cargar-datos',
    'restablecerdatos',
    'restablecer-datos',
    'cerrarsesion',
    'cerrar-sesion'
  ].includes(normalizado);
}

export function validarUnicidadControles(controles) {
  const destinos = (Array.isArray(controles) ? controles : []).map((control) => (
    typeof control === 'string'
      ? (control.startsWith('#') ? control.slice(1) : control)
      : control?.dataset?.destino ?? control?.destino ?? control?.dataDestino ?? ''
  )).filter((destino) => String(destino ?? '').trim() !== '');
  return new Set(destinos.map((destino) => String(destino))).size === destinos.length;
}
