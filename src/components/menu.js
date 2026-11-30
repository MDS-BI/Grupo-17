import { SECCIONES_MENU } from '../module-config.js';
import { atributos, escapeHtml } from './utiles.js';

const TRAZOS_ICONO = {
  'layout-dashboard': '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect>',
  'chart-pie': '<path d="M12 3a9 9 0 1 0 9 9h-9z"></path><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"></path>',
  'book-open': '<path d="M12 5c-2.5-2-5.5-2-9-1v15c3.5-1 6.5-1 9 1 2.5-2 5.5-2 9-1V4c-3.5-1-6.5-1-9 1z"></path><path d="M12 5v15"></path>',
  'list-checks': '<path d="M8 6h13M8 12h13M8 18h13"></path><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"></path>',
  banknote: '<rect x="2" y="6" width="20" height="12" rx="2"></rect><circle cx="12" cy="12" r="3"></circle><path d="M6 12h.01M18 12h.01"></path>',
  'calendar-range': '<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M8 3v4M16 3v4M3 10h18"></path>',
  'file-chart': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6M8 17v-4M12 17v-7M16 17v-2"></path>'
};

function iconoDe(clave) {
  const trazo = TRAZOS_ICONO[clave] || '<circle cx="12" cy="12" r="9"></circle>';
  return `<svg class="icono-opcion" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${trazo}</svg>`;
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function destinoDe(opcion) {
  return texto(opcion?.destino ?? opcion?.seccion ?? opcion?.pantalla ?? opcion?.id) || 'panel';
}

function configuracionDe(destino) {
  return SECCIONES_MENU.find((seccion) => seccion.id === destino || seccion.destino === destino) || null;
}

export function renderOpcionMenu(opcion, vistaActiva = 'panel') {
  const destino = destinoDe(opcion);
  const configuracion = configuracionDe(destino);
  const etiqueta = texto(opcion?.etiqueta ?? opcion?.control) || configuracion?.etiqueta || destino;
  const icono = texto(opcion?.icono) || configuracion?.icono || 'layout-dashboard';
  const activa = opcion?.activo === true || destino === texto(vistaActiva);
  const puedeAcceder = opcion?.puedeAcceder !== false && opcion?.acceso !== 'noDisponible';
  const atributosEnlace = {
    id: `enlace-menu-${destino}`,
    href: `#${destino}`,
    class: `enlace-menu${activa ? ' activo' : ''}${puedeAcceder ? '' : ' sin-acceso'}`,
    'data-menu': 'opcion',
    'data-vista': destino,
    'data-destino': destino,
    'data-rol': opcion?.rolId ?? opcion?.rol ?? configuracion?.rol ?? '',
    'data-puede-acceder': String(puedeAcceder),
    'aria-current': activa ? 'page' : undefined,
    'aria-disabled': puedeAcceder ? undefined : 'true'
  };

  return `<a${atributos(atributosEnlace)}>${iconoDe(icono)}<span class="etiqueta-opcion">${escapeHtml(etiqueta)}</span></a>`;
}

export function renderMenu(opcionesMenu = [], vistaActiva = 'panel', esMovil = false) {
  const opcionesBase = SECCIONES_MENU.map((seccion) => ({
    seccion: seccion.id,
    destino: seccion.destino,
    etiqueta: seccion.etiqueta,
    icono: seccion.icono,
    puedeAcceder: true
  }));
  const proporcionadas = Array.isArray(opcionesMenu) ? opcionesMenu : [];
  const opcionesFinales = opcionesBase.map((opcion) => {
    const externa = proporcionadas.find((candidata) => destinoDe(candidata) === opcion.destino);
    return externa ? { ...opcion, ...externa, destino: opcion.destino } : opcion;
  });
  const enlaces = opcionesFinales.map((opcion) => renderOpcionMenu(opcion, vistaActiva)).join('');
  const atributosNav = {
    id: 'menu-principal',
    class: `menu-principal ${esMovil ? 'menu-movil' : 'menu-lateral'}`,
    'aria-label': 'Menú principal',
    'data-menu-lateral': true,
    'data-menu-movil': esMovil ? 'true' : undefined,
    'data-vista-activa': vistaActiva
  };

  return `<nav${atributos(atributosNav)}>${enlaces}</nav>`;
}
