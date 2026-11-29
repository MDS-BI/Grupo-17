import { listarEventos } from '../../contabilidad/auditoria.js';
import { formatearFecha } from '../../contabilidad/fechas.js';
import { estadoChip, textoVacio } from './comun.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function celda(contenido) {
  const nodo = document.createElement('td');
  nodo.textContent = texto(contenido);
  return nodo;
}

function normalizarFiltro(filtro) {
  if (typeof filtro === 'string') {
    return texto(filtro) === '' || texto(filtro) === 'todas' ? {} : { accion: texto(filtro) };
  }
  const resultado = filtro && typeof filtro === 'object' && !Array.isArray(filtro) ? { ...filtro } : {};
  if (texto(resultado.accion) === 'todas') delete resultado.accion;
  if (texto(resultado.tipo) !== '' && !resultado.entidad) {
    resultado.entidad = resultado.tipo;
    delete resultado.tipo;
  }
  if (Object.keys(resultado).length === 0 && typeof document !== 'undefined') {
    const selector = document.querySelector('[data-filtro-auditoria]');
    if (selector && texto(selector.value) !== '' && texto(selector.value) !== 'todas') {
      resultado.accion = texto(selector.value);
    }
  }
  return resultado;
}

export function renderizarRegistroActividad(eventos, filtro = {}) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('[data-auditoria-consolidada]');
  if (!contenedor) return null;
  const estado = document.querySelector('[data-estado-vacio-auditoria]');
  const filas = listarEventos(eventos, normalizarFiltro(filtro));
  contenedor.replaceChildren();

  if (filas.length === 0) {
    contenedor.append(textoVacio('No hay eventos de auditoría para mostrar.', 5));
    if (estado) {
      estado.textContent = 'No hay eventos de auditoría para mostrar.';
      estado.dataset.estado = 'vacio';
      estado.hidden = false;
    }
    return contenedor;
  }

  if (estado) {
    estado.textContent = '';
    estado.dataset.estado = 'listo';
    estado.hidden = true;
  }

  const tabla = document.createElement('table');
  tabla.className = 'tabla-datos';
  const caption = document.createElement('caption');
  caption.textContent = 'Registro de actividad';
  tabla.append(caption);
  const thead = document.createElement('thead');
  const cabecera = document.createElement('tr');
  for (const etiqueta of ['Fecha', 'Acción', 'Movimiento', 'Usuario', 'Detalle']) {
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
    fila.append(celda([texto(evento?.entidad), texto(evento?.entidadId)].filter(Boolean).join(' ')));
    fila.append(celda(evento?.usuarioRut));
    fila.append(celda(evento?.detalle));
    tbody.append(fila);
  }
  tabla.append(tbody);
  contenedor.append(tabla);
  return contenedor;
}
