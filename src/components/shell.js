import { NOMBRE_EMPRESA, ICONOS } from '../contabilidad/interfaz-config.js';
import { renderizarEncabezado } from './encabezado.js';
import { renderizarMenu } from './menu.js';
import { escapeHtml, renderIcono, renderizarBoton } from './utiles.js';

export function renderizarMensajeGlobal() {
  return '<div id="mensaje-global" class="mensaje-global" data-mensaje="global" role="status" hidden></div>';
}

export function renderizarShell({
  sesion = null,
  vistaActiva = 'panel',
  contenido = '',
  ancho = 'escritorio',
  menuAbierto = true
} = {}) {
  const esEscritorio = ancho !== 'movil' && ancho !== 'mobile' && ancho !== 'small';
  const destinoVista = ACCESO_SECCIONES_VALIDAS.includes(vistaActiva) ? vistaActiva : 'panel';
  const menu = renderizarMenu(sesion, sesion, esEscritorio ? 'escritorio' : 'movil', destinoVista);
  const icono = ICONOS[destinoVista] ?? 'informacion';
  const encabezado = sesion ? renderizarEncabezado(destinoVista, icono, sesion) : '';
  const botonMenu = esEscritorio
    ? ''
    : renderizarBoton({
        etiqueta: 'Menú',
        accion: 'menu',
        modificador: 'neutro',
        extra: `aria-controls="menu-movil" aria-expanded="${menuAbierto ? 'true' : 'false'}"`
      });
  return `<div class="shell" data-ancho="${escapeHtml(esEscritorio ? 'escritorio' : 'movil')}" data-menu-abierto="${menuAbierto ? 'true' : 'false'}">
    <header class="encabezado-principal" aria-label="Identidad corporativa">
      <div class="marca-empresa">
        <span class="logo-empresa">${renderIcono('logo')}</span>
        <span class="nombre-empresa">${escapeHtml(NOMBRE_EMPRESA)}</span>
        <span class="nombre-modulo">Contabilidad y Finanzas</span>
      </div>
      ${botonMenu}
    </header>
    ${encabezado}
    <div class="estructura-modulo">
      <aside id="menu-lateral" class="menu-lateral" data-menu-lateral ${esEscritorio ? '' : 'hidden'}>${esEscritorio ? menu : ''}</aside>
      <aside id="menu-movil" class="menu-movil" data-menu-movil ${!esEscritorio && menuAbierto ? '' : 'hidden'}>${esEscritorio ? '' : menu}</aside>
      <main id="contenido-principal" class="contenido-principal" data-contenido-principal>
        ${renderizarMensajeGlobal()}
        <div class="estado-vista" data-estado-vista role="status">Listo.</div>
        ${contenido ?? ''}
      </main>
    </div>
  </div>`;
}

const ACCESO_SECCIONES_VALIDAS = ['panel', 'resumen', 'cuentas', 'asientos', 'pagos', 'periodos', 'reportes'];
