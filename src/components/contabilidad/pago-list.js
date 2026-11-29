import { fechaHoyISO, formatearFecha } from '../../contabilidad/fechas.js';
import { calcularEstadoPago } from '../../contabilidad/pagos.js';
import { filtrarPagos } from '../../contabilidad/resumen-pagos.js';
import { ordenarRegistros } from '../../contabilidad/interfaz-config.js';
import { celdaMonto, estadoChip, renderizarEstados, textoVacio } from './comun.js';

function celda(contenido, clase = '') {
  const nodo = document.createElement('td');
  if (clase) nodo.className = clase;
  nodo.textContent = contenido === null || contenido === undefined ? '' : String(contenido);
  return nodo;
}

function celdaFecha(valor) {
  const nodo = document.createElement('td');
  const tiempo = document.createElement('time');
  tiempo.dateTime = String(valor ?? '');
  tiempo.textContent = formatearFecha(valor) || String(valor ?? '');
  nodo.append(tiempo);
  return nodo;
}

function boton(accion, etiqueta, id) {
  const nodo = document.createElement('button');
  nodo.type = 'button';
  nodo.className = 'boton-enlace';
  nodo.dataset.accion = accion;
  nodo.dataset.pagoId = String(id ?? '');
  nodo.textContent = etiqueta;
  nodo.setAttribute('aria-label', `${etiqueta} pago ${id ?? ''}`);
  return nodo;
}

export function renderizarListaPagos(pagos, filtro = {}, fechaActual = fechaHoyISO()) {
  if (typeof document === 'undefined') return null;
  const tbody = document.querySelector('#lista-pagos');
  if (!tbody) return null;
  const total = document.querySelector('#pagos-total-resultados');
  const referencia = fechaHoyISO(fechaActual);
  const filtroBase = filtro && typeof filtro === 'object' && !Array.isArray(filtro)
    ? { ...filtro }
    : filtro;
  let entidadTipo = '';
  if (filtroBase && typeof filtroBase === 'object') {
    entidadTipo = String(filtroBase.entidad ?? filtroBase.entidadTipo ?? '');
    delete filtroBase.entidad;
    if (String(filtroBase.tipo ?? '') === 'todos') filtroBase.tipo = '';
    if (String(filtroBase.estado ?? '') === 'todos') filtroBase.estado = '';
  }
  const filtrados = filtrarPagos(pagos, filtroBase, referencia).filter((pago) => (
    entidadTipo === '' || entidadTipo === 'todas' || String(pago?.entidadTipo ?? '') === entidadTipo
  ));
  const filas = ordenarRegistros(filtrados, 'fecha', 'desc');
  tbody.replaceChildren();

  for (const pago of filas) {
    const estado = calcularEstadoPago(pago, referencia);
    const fila = document.createElement('tr');
    fila.dataset.registro = 'true';
    fila.dataset.pagoId = String(pago?.id ?? '');
    fila.dataset.estadoPago = estado;
    fila.dataset.tipo = String(pago?.tipo ?? '');
    fila.dataset.entidadTipo = String(pago?.entidadTipo ?? '');
    fila.dataset.centavos = String(pago?.montoCentavos ?? pago?.monto ?? 0);
    fila.dataset.fecha = String(pago?.fecha ?? '');
    fila.dataset.vencimiento = String(pago?.vencimiento ?? '');

    fila.append(celda(pago?.numero), celda(pago?.tipo));
    fila.append(celdaFecha(pago?.fecha), celdaFecha(pago?.vencimiento));
    fila.append(celda(pago?.entidadNombre));
    fila.append(celdaMonto(pago?.montoCentavos ?? pago?.monto ?? 0));
    const estadoCelda = document.createElement('td');
    estadoCelda.append(estadoChip(estado));
    fila.append(estadoCelda);

    const acciones = document.createElement('td');
    acciones.append(
      boton('editar-pago', 'Editar', pago?.id),
      boton('marcar-pagado-pago', 'Marcar pagado', pago?.id),
      boton('anular-pago', 'Anular', pago?.id),
      boton('eliminar-pago', 'Eliminar', pago?.id),
      boton('ver-historial-pago', 'Historial', pago?.id)
    );
    fila.append(acciones);
    tbody.append(fila);
  }

  if (filas.length === 0) tbody.append(textoVacio('No hay pagos o cobros para mostrar.', 8));
  if (total) {
    total.textContent = `${filas.length} ${filas.length === 1 ? 'resultado' : 'resultados'}`;
    total.dataset.resultados = String(filas.length);
  }
  renderizarEstados(document.querySelector('#vista-pagos') || tbody);
  return tbody;
}
