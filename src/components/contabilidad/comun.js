import { formatearCLP } from '../../contabilidad/dinero.js';
import { PALETA_ESTADOS, estadoVista } from '../../contabilidad/interfaz-config.js';

const ETIQUETAS_ESTADO = Object.freeze({
  activo: 'Activo',
  activa: 'Activa',
  inactivo: 'Inactivo',
  inactiva: 'Inactiva',
  abierto: 'Abierto',
  cerrado: 'Cerrado',
  borrador: 'Borrador',
  aprobado: 'Aprobado',
  anulado: 'Anulado',
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  vencido: 'Vencido',
  cancelado: 'Cancelado',
  crear: 'Creación',
  editar: 'Edición',
  eliminar: 'Eliminación',
  cerrar: 'Cierre'
});

function texto(valor) {
  return String(valor ?? '').trim();
}

export function estadoChip(estado) {
  if (typeof document === 'undefined') return null;
  const dato = texto(estado).toLowerCase();
  const clase = PALETA_ESTADOS[dato] || 'estado-aviso';
  const etiqueta = ETIQUETAS_ESTADO[dato]
    || (dato === '' ? 'Sin estado' : `${dato.charAt(0).toUpperCase()}${dato.slice(1)}`);
  const chip = document.createElement('span');
  chip.className = `estado-chip ${clase}`;
  chip.dataset.estado = dato || 'sin-estado';
  chip.textContent = etiqueta;
  return chip;
}

export function celdaMonto(centavos) {
  if (typeof document === 'undefined') return null;
  let valor = 0;
  if (Number.isSafeInteger(centavos)) valor = centavos;
  else if (typeof centavos === 'string' && /^-?\d+$/.test(centavos.trim())) valor = Number(centavos.trim());
  const celda = document.createElement('td');
  celda.className = 'numero';
  celda.dataset.centavos = String(valor);
  celda.textContent = formatearCLP(valor);
  return celda;
}

export function renderizarEstados(raiz) {
  if (typeof document === 'undefined') return null;
  const nodo = typeof raiz === 'string' ? document.querySelector(raiz) : raiz;
  if (!nodo) return null;
  const estado = nodo.matches?.('[data-estado-vista]') ? nodo : nodo.querySelector('[data-estado-vista]');
  if (!estado) return null;
  const filas = typeof nodo.querySelectorAll === 'function'
    ? nodo.querySelectorAll('tbody tr[data-registro], tbody tr:not([data-vacio])')
    : [];
  const vacio = filas.length === 0;
  const nombre = estado.dataset.vista || estado.getAttribute('data-estado-vista') || '';
  return estadoVista(nombre, vacio, vacio ? 'No hay registros para mostrar.' : '');
}

export function textoVacio(mensaje, colspan = 1) {
  const contenido = texto(mensaje) || 'No hay registros para mostrar.';
  if (typeof document === 'undefined') return contenido;
  const fila = document.createElement('tr');
  fila.className = 'fila-vacia';
  fila.dataset.vacio = 'true';
  const celda = document.createElement('td');
  celda.colSpan = Math.max(1, Number(colspan) || 1);
  celda.textContent = contenido;
  fila.append(celda);
  return fila;
}
