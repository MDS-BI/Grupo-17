import { opcionesDeMenu, puedeAcceder } from '../contabilidad/permisos.js';
import { iconoSeccion, mostrarMensaje } from '../contabilidad/interfaz-config.js';

const ROLES_TODOS = Object.freeze(['administrador', 'contador', 'tesorero', 'auditor']);
const SECCIONES_PROHIBIDAS = new Set(['entidades', 'documentos', 'busqueda', 'datosDemo']);
const ACCIONES_RESERVADAS = new Set(['cargarDatos', 'restablecerDatos', 'cerrarSesion', 'cerrar-sesion']);

const DESTINOS = Object.freeze({
  panel: { seccion: 'panel', pantalla: 'dashboard', control: 'Panel', etiqueta: 'Panel principal', roles: ROLES_TODOS },
  resumen: { seccion: 'resumen', pantalla: 'resumen', control: 'Resumen financiero', etiqueta: 'Resumen financiero', roles: Object.freeze(['administrador', 'contador']) },
  cuentas: { seccion: 'cuentas', pantalla: 'cuentas', control: 'Cuentas contables', etiqueta: 'Cuentas contables', roles: Object.freeze(['administrador', 'contador']) },
  asientos: { seccion: 'asientos', pantalla: 'asientos', control: 'Asientos contables', etiqueta: 'Asientos contables', roles: Object.freeze(['administrador', 'contador']) },
  pagos: { seccion: 'pagos', pantalla: 'pagos', control: 'Pagos y cobros', etiqueta: 'Pagos y cobros', roles: Object.freeze(['administrador', 'tesorero']) },
  periodos: { seccion: 'periodos', pantalla: 'periodos', control: 'Gestión de periodos', etiqueta: 'Gestión de periodos', roles: Object.freeze(['administrador']) },
  reportes: { seccion: 'reportes', pantalla: 'reportes', control: 'Reportes financieros', etiqueta: 'Reportes financieros', roles: Object.freeze(['administrador', 'contador', 'auditor']) }
});

function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function destinoDe(seccion) {
  const nombre = texto(seccion);
  return nombre === 'dashboard' ? 'panel' : nombre;
}

function seccionDe(pantalla) {
  return destinoDe(pantalla);
}

function controlDe(destino) {
  return DESTINOS[destino]?.control ?? DESTINOS[destino === 'dashboard' ? 'panel' : '']?.control ?? '';
}

function crearElemento(etiqueta, atributos = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const nodo = doc.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, String(valor));
  }
  return nodo;
}

function emitir(doc, nombre, detalle) {
  if (!doc) return;
  const Constructor = typeof CustomEvent === 'function' ? CustomEvent : doc.defaultView?.CustomEvent;
  if (typeof Constructor !== 'function') return;
  doc.dispatchEvent(new Constructor(nombre, { detail: detalle, bubbles: true }));
}

export function obtenerMapaNavegacion() {
  const mapa = {};
  for (const [clave, destino] of Object.entries(DESTINOS)) {
    const entrada = Object.freeze({
      seccion: destino.seccion,
      pantalla: destino.pantalla,
      control: destino.control,
      etiqueta: destino.etiqueta,
      roles: Object.freeze([...destino.roles])
    });
    Object.defineProperty(mapa, clave, { value: entrada, enumerable: true, configurable: false, writable: false });
  }
  Object.defineProperty(mapa, 'dashboard', {
    value: Object.freeze({
      seccion: 'panel',
      pantalla: 'dashboard',
      control: 'Panel',
      etiqueta: 'Panel principal',
      roles: ROLES_TODOS
    }),
    enumerable: false,
    configurable: false,
    writable: false
  });
  return Object.freeze(mapa);
}

function crearOpcion(opcion, activa, sesion) {
  const destino = destinoDe(opcion.seccion);
  const boton = crearElemento('button', {
    type: 'button',
    class: 'opcion-menu',
    'data-menu': 'opcion',
    'data-destino': destino,
    'data-seccion': destino,
    'data-pantalla': DESTINOS[destino]?.pantalla ?? destino,
    'data-control': opcion.control ?? DESTINOS[destino]?.control ?? destino,
    'data-rol': texto(sesion?.rolId)
  });
  if (!boton) return null;
  if (destino === activa) boton.setAttribute('aria-current', 'page');
  const icono = crearElemento('span', { class: 'icono-menu', 'aria-hidden': 'true' }, iconoSeccion(opcion.seccion));
  const etiqueta = crearElemento('span', { class: 'texto-menu' }, opcion.etiqueta || DESTINOS[destino]?.etiqueta || destino);
  boton.append(icono, etiqueta);
  return boton;
}

export function renderizarMenu(sesion, activa = 'panel') {
  const doc = documentoActivo();
  if (!doc) return null;
  const menu = doc.querySelector('[data-menu]') || doc.querySelector('#menu-principal');
  if (!menu) return null;
  let lista = menu.querySelector('ul.lista-menu');
  if (!lista) {
    lista = crearElemento('ul', { class: 'lista-menu' });
    if (!lista) return null;
    menu.appendChild(lista);
  }
  const permitidas = opcionesDeMenu(sesion).filter((opcion) => (
    !SECCIONES_PROHIBIDAS.has(opcion.seccion)
    && !SECCIONES_PROHIBIDAS.has(destinoDe(opcion.seccion))
    && puedeAcceder(opcion.seccion, sesion)
  ));
  const destinoActivo = destinoDe(activa);
  const nodos = permitidas.map((opcion) => crearOpcion(opcion, destinoActivo, sesion)).filter(Boolean);
  lista.replaceChildren(...nodos);
  return menu;
}

function listaControles(entrada) {
  if (entrada === null || entrada === undefined) return [];
  if (typeof entrada === 'string') {
    const doc = documentoActivo();
    return doc ? [...doc.querySelectorAll(entrada)] : [];
  }
  if (typeof entrada.length === 'number' && typeof entrada !== 'object') return [entrada];
  if (Array.isArray(entrada) || (typeof entrada.length === 'number' && typeof entrada.forEach === 'function')) {
    return [...entrada];
  }
  return [entrada];
}

function esVisible(control) {
  if (!control || typeof control !== 'object') return false;
  if (control.visible === false || control.oculto === true) return false;
  if (typeof control.nodeType !== 'number') return true;
  if (control.hidden === true || control.disabled === true) return false;
  if (control.getAttribute?.('aria-hidden') === 'true') return false;
  if (control.closest?.('[hidden]')) return false;
  const ventana = documentoActivo()?.defaultView;
  if (ventana && typeof ventana.getComputedStyle === 'function') {
    const estilo = ventana.getComputedStyle(control);
    if (estilo && (estilo.display === 'none' || estilo.visibility === 'hidden')) return false;
  }
  return true;
}

function destinoControl(control) {
  if (!control || typeof control !== 'object') return '';
  if (typeof control.nodeType === 'number') {
    const destino = texto(
      control.dataset?.destino
      ?? control.dataset?.seccion
      ?? control.dataset?.vista
      ?? control.dataset?.control
      ?? control.getAttribute?.('data-destino')
      ?? control.getAttribute?.('data-seccion')
      ?? control.getAttribute?.('data-vista')
      ?? control.getAttribute?.('data-control')
    );
    return destino === 'dashboard' ? 'panel' : destino;
  }
  const destino = texto(control.destino ?? control.seccion ?? control.pantalla ?? control.control?.destino);
  return destino === 'dashboard' ? 'panel' : destino;
}

export function validarUnicidadControles(controles) {
  const destinosVistos = new Set();
  for (const control of listaControles(controles)) {
    if (!esVisible(control)) continue;
    const destino = destinoControl(control);
    if (destino === '') continue;
    if (destinosVistos.has(destino)) return false;
    destinosVistos.add(destino);
  }
  return true;
}

export function esAccion(control) {
  if (typeof control === 'string') {
    const nombre = control.replace(/^data-accion=/, '').trim();
    return ACCIONES_RESERVADAS.has(nombre) || nombre.startsWith('accion:');
  }
  if (!control || typeof control !== 'object') return false;
  if (typeof control.nodeType === 'number') {
    const nombre = texto(control.dataset?.accion ?? control.getAttribute?.('data-accion'));
    return nombre !== '' || ACCIONES_RESERVADAS.has(texto(control.dataset?.destino));
  }
  const nombre = texto(control.accion ?? control.destino);
  return ACCIONES_RESERVADAS.has(nombre) || nombre.startsWith('accion:');
}

function bloquearNavegacion(doc, pantalla) {
  const mensaje = 'Sección no disponible';
  const aviso = doc?.querySelector('[data-mensaje="acceso"]');
  if (aviso) {
    aviso.textContent = mensaje;
    aviso.hidden = false;
  }
  mostrarMensaje(mensaje, 'error');
  emitir(doc, 'navegacion:acceso-bloqueado', { pantalla, mensaje });
}

export function navegar(pantalla, sesion) {
  const destino = destinoDe(pantalla);
  if (!puedeAcceder(seccionDe(destino), sesion)) {
    bloquearNavegacion(documentoActivo(), destino);
    return false;
  }
  const doc = documentoActivo();
  if (doc) {
    for (const vista of doc.querySelectorAll('[data-vista]')) {
      vista.hidden = texto(vista.getAttribute('data-vista')) !== destino;
    }
    renderizarMenu(sesion, destino);
  }
  emitir(doc, 'navegacion:seccion-cambiada', { pantalla: destino, control: controlDe(destino) });
  return true;
}
