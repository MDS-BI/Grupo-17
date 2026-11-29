import { historialPorMovimiento } from '../../contabilidad/auditoria.js';
import { formatearFecha } from '../../contabilidad/fechas.js';
import { estadoChip } from './comun.js';

export { renderizarRegistroActividad } from './registro-actividad.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

export function renderizarHistorialMovimiento(eventos, entidadId) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('[data-historial-movimiento]');
  if (!contenedor) return null;
  const filas = historialPorMovimiento(eventos, '', texto(entidadId));
  contenedor.replaceChildren();

  if (filas.length === 0) {
    const aviso = document.createElement('p');
    aviso.className = 'estado-vista';
    aviso.dataset.estado = 'vacio';
    aviso.textContent = 'No hay historial para este movimiento.';
    contenedor.append(aviso);
    return contenedor;
  }

  const tabla = document.createElement('table');
  tabla.className = 'tabla-datos';
  tabla.dataset.movimientoId = texto(entidadId);
  const caption = document.createElement('caption');
  caption.textContent = `Historial del movimiento ${texto(entidadId)}`;
  tabla.append(caption);
  const thead = document.createElement('thead');
  const cabecera = document.createElement('tr');
  for (const etiqueta of ['Fecha', 'Acción', 'Detalle']) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = etiqueta;
    cabecera.append(th);
  }
  thead.append(cabecera);
  tabla.append(thead);

  const tbody = document.createElement('tbody');
  for (const evento of filas) {
    const fila = document.createElement('tr');
    fila.dataset.registro = 'true';
    fila.dataset.eventoId = texto(evento?.id);
    fila.dataset.accion = texto(evento?.accion);

    const fecha = document.createElement('td');
    const tiempo = document.createElement('time');
    tiempo.dateTime = texto(evento?.fecha);
    tiempo.textContent = formatearFecha(evento?.fecha) || texto(evento?.fecha);
    fecha.append(tiempo);
    fila.append(fecha);

    const accion = document.createElement('td');
    accion.append(estadoChip(evento?.accion));
    fila.append(accion);

    const detalle = document.createElement('td');
    detalle.textContent = [texto(evento?.usuarioRut), texto(evento?.detalle)].filter(Boolean).join(' — ');
    fila.append(detalle);
    tbody.append(fila);
  }
  tabla.append(tbody);
  contenedor.append(tabla);
  return contenedor;
}
