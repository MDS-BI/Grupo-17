import { listarAsientos, totalDebe } from '../../contabilidad/asientos.js';
import { formatearCLP } from '../../contabilidad/dinero.js';
import { formatearFecha } from '../../contabilidad/fechas.js';
import { estadoChip, renderizarEstados, textoVacio } from './comun.js';

function celda(contenido, clase = '') {
  const nodo = document.createElement('td');
  if (clase) nodo.className = clase;
  nodo.textContent = contenido === null || contenido === undefined ? '' : String(contenido);
  return nodo;
}

function boton(accion, etiqueta, id) {
  const nodo = document.createElement('button');
  nodo.type = 'button';
  nodo.className = 'boton-enlace';
  nodo.dataset.accion = accion;
  nodo.dataset.asientoId = String(id ?? '');
  nodo.textContent = etiqueta;
  nodo.setAttribute('aria-label', `${etiqueta} asiento ${id ?? ''}`);
  return nodo;
}

export function renderizarListaAsientos(asientos, filtro = {}) {
  if (typeof document === 'undefined') return null;
  const tbody = document.querySelector('#lista-asientos');
  if (!tbody) return null;
  const total = document.querySelector('#asientos-total-resultados');
  const filtroNormalizado = typeof filtro === 'string' || !filtro || typeof filtro !== 'object'
    ? filtro
    : { ...filtro, periodoId: filtro.periodoId || filtro.periodo || '' };
  const filas = listarAsientos(asientos, filtroNormalizado);
  tbody.replaceChildren();

  for (const asiento of filas) {
    const fila = document.createElement('tr');
    fila.dataset.registro = 'true';
    fila.dataset.asientoId = String(asiento?.id ?? '');
    fila.dataset.estado = String(asiento?.estado ?? '');
    fila.dataset.fecha = String(asiento?.fecha ?? '');
    fila.dataset.periodoId = String(asiento?.periodoId ?? '');

    fila.append(celda(asiento?.numero));
    const fecha = document.createElement('td');
    const tiempo = document.createElement('time');
    tiempo.dateTime = String(asiento?.fecha ?? '');
    tiempo.textContent = formatearFecha(asiento?.fecha) || String(asiento?.fecha ?? '');
    fecha.append(tiempo);
    fila.append(fecha);

    const concepto = document.createElement('td');
    const textoConcepto = document.createElement('span');
    textoConcepto.textContent = String(asiento?.concepto ?? '');
    const importe = document.createElement('small');
    importe.className = 'detalle-importe';
    importe.textContent = `Total ${formatearCLP(totalDebe(asiento))}`;
    concepto.append(textoConcepto, importe);
    fila.append(concepto, celda(asiento?.tipo));

    const estado = document.createElement('td');
    estado.append(estadoChip(asiento?.estado));
    fila.append(estado);

    const acciones = document.createElement('td');
    acciones.append(
      boton('editar-asiento', 'Editar', asiento?.id),
      boton('aprobar-asiento', 'Aprobar', asiento?.id),
      boton('anular-asiento', 'Anular', asiento?.id),
      boton('eliminar-asiento', 'Eliminar', asiento?.id),
      boton('ver-historial-asiento', 'Historial', asiento?.id)
    );
    fila.append(acciones);
    tbody.append(fila);
  }

  if (filas.length === 0) tbody.append(textoVacio('No hay asientos contables para mostrar.', 6));
  if (total) {
    total.textContent = `${filas.length} ${filas.length === 1 ? 'resultado' : 'resultados'}`;
    total.dataset.resultados = String(filas.length);
  }
  renderizarEstados(document.querySelector('#vista-asientos') || tbody);
  return tbody;
}
