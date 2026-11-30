import { obtenerOpcionesMenu } from '../contabilidad/permisos.js';
import { renderEncabezado } from './encabezado.js';
import { renderMenu } from './menu.js';
import { atributos, escapeHtml } from './utiles.js';

const ETIQUETAS_VISTA = new Map([
  ['panel', 'Panel'],
  ['resumen', 'Resumen financiero'],
  ['cuentas', 'Cuentas contables'],
  ['asientos', 'Asientos contables'],
  ['pagos', 'Pagos y cobros'],
  ['periodos', 'Periodos contables'],
  ['reportes', 'Reportes financieros'],
  ['auditoria', 'Historial de auditoría'],
  ['datosDemo', 'Datos de ejemplo']
]);

function texto(valor) {
  return String(valor ?? '').trim();
}

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function contenidoDe(sesion, vista, estado, parametros) {
  if (parametros.contenido !== undefined) return String(parametros.contenido);
  if (parametros.contenidoHtml !== undefined) return String(parametros.contenidoHtml);
  if (estado.contenido !== undefined) return String(estado.contenido);
  if (estado.contenidoHtml !== undefined) return String(estado.contenidoHtml);
  if (estado.html !== undefined) return String(estado.html);
  const etiqueta = ETIQUETAS_VISTA.get(vista) || 'Sección';
  const usuario = texto(sesion?.usuarioNombre) || 'Usuario sin identificar';
  return `<section class="vista vista-inicial" data-vista-contenido="${escapeHtml(vista)}">
  <header class="cabecera-vista"><h1 id="titulo-vista">${escapeHtml(etiqueta)}</h1></header>
  <p class="estado-vacio" role="status">Hola, ${escapeHtml(usuario)}. Seleccione una opción del menú para continuar.</p>
</section>`;
}

export function renderShell(sesion, vista = 'panel', estado = {}, opciones = {}) {
  const parametros = objeto(estado);
  const configuracion = objeto(opciones);
  const vistaActiva = texto(vista) || 'panel';
  const ancho = texto(configuracion.ancho ?? parametros.ancho) === 'movil' ? 'movil' : 'escritorio';
  const esMovil = ancho === 'movil';
  const menuAbierto = configuracion.menuAbierto !== undefined
    ? Boolean(configuracion.menuAbierto)
    : !esMovil;
  const tamanoTexto = ['pequeno', 'normal', 'grande'].includes(texto(configuracion.tamanoTexto))
    ? texto(configuracion.tamanoTexto)
    : 'normal';
  const altoContraste = configuracion.altoContraste === true;
  const reducirMovimiento = configuracion.reducirMovimiento === true;
  const opcionesMenu = Array.isArray(configuracion.opcionesMenu)
    ? configuracion.opcionesMenu
    : (Array.isArray(parametros.opcionesMenu)
      ? parametros.opcionesMenu
      : obtenerOpcionesMenu(sesion, ancho).opciones);
  const clasesShell = [
    'shell-modulo',
    'contenedor-modulo',
    'interfaz-accesible',
    esMovil ? 'shell-movil' : 'shell-escritorio',
    altoContraste ? 'alta-contraste' : '',
    reducirMovimiento ? 'reducir-movimiento' : ''
  ].filter(Boolean).join(' ');
  const atributosShell = {
    id: 'shell-modulo',
    class: clasesShell,
    'data-alto-contraste': String(altoContraste),
    'data-reducir-movimiento': String(reducirMovimiento),
    'data-tamano-texto': tamanoTexto,
    'data-menu-abierto': String(menuAbierto),
    'data-ancho': ancho,
    'aria-label': 'Interfaz de Contabilidad y Finanzas'
  };
  const opcionesEncabezado = {
    ...configuracion,
    titulo: configuracion.titulo ?? ETIQUETAS_VISTA.get(vistaActiva) ?? 'Contabilidad y Finanzas',
    icono: configuracion.icono,
    ancho,
    esMovil,
    menuAbierto
  };

  return `<div${atributos(atributosShell)}>
  ${renderEncabezado(sesion, opcionesEncabezado)}
  <div class="cuerpo-shell">
    ${renderMenu(opcionesMenu, vistaActiva, esMovil)}
    <main id="contenido-principal" class="contenido-principal" tabindex="-1" data-vista="${escapeHtml(vistaActiva)}" aria-label="${escapeHtml(ETIQUETAS_VISTA.get(vistaActiva) || 'Contenido principal')}">
      ${contenidoDe(sesion, vistaActiva, parametros, configuracion)}
    </main>
  </div>
  <div id="modal-root" class="modal-root" aria-live="polite"></div>
  <div id="toast-root" class="toast-root" role="status" aria-live="polite"></div>
</div>`;
}
