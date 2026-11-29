import { formatearFecha } from '../../contabilidad/fechas.js';
import { ordenarRegistros } from '../../contabilidad/interfaz-config.js';
import { puedeCerrarPeriodo } from '../../contabilidad/permisos.js';
import { estadoChip, renderizarEstados, textoVacio } from './comun.js';

function celda(contenido) {
  const nodo = document.createElement('td');
  nodo.textContent = contenido === null || contenido === undefined ? '' : String(contenido);
  return nodo;
}

function boton(accion, etiqueta, id) {
  const nodo = document.createElement('button');
  nodo.type = 'button';
  nodo.className = 'boton-enlace';
  nodo.dataset.accion = accion;
  nodo.dataset.periodoId = String(id ?? '');
  nodo.textContent = etiqueta;
  nodo.setAttribute('aria-label', `${etiqueta} periodo ${id ?? ''}`);
  return nodo;
}

export function renderizarListaPeriodos(periodos, sesion) {
  if (typeof document === 'undefined') return null;
  const tbody = document.querySelector('#lista-periodos');
  if (!tbody) return null;
  const filas = ordenarRegistros(periodos, 'fechaInicio', 'asc');
  tbody.replaceChildren();

  for (const periodo of filas) {
    const fila = document.createElement('tr');
    fila.dataset.registro = 'true';
    fila.dataset.periodoId = String(periodo?.id ?? '');
    fila.dataset.estado = String(periodo?.estado ?? '');
    fila.append(
      celda(periodo?.nombre),
      celda(formatearFecha(periodo?.fechaInicio) || periodo?.fechaInicio),
      celda(formatearFecha(periodo?.fechaFin) || periodo?.fechaFin)
    );
    const estado = document.createElement('td');
    estado.append(estadoChip(periodo?.estado));
    fila.append(estado);

    const acciones = document.createElement('td');
    acciones.append(boton('editar-periodo', 'Editar', periodo?.id));
    if (periodo?.estado !== 'cerrado') acciones.append(boton('cerrar-periodo', 'Cerrar', periodo?.id));
    fila.append(acciones);
    tbody.append(fila);
  }

  const cerrar = document.querySelector('[data-cerrar-periodo]');
  if (cerrar) {
    const permitido = Boolean(sesion && (sesion.rolId === 'administrador' || puedeCerrarPeriodo(sesion)));
    cerrar.hidden = !permitido;
  }

  if (filas.length === 0) tbody.append(textoVacio('No hay periodos contables para mostrar.', 5));
  renderizarEstados(document.querySelector('#vista-periodos') || tbody);
  return tbody;
}

export function mostrarConfirmacionCierre(periodo, visible) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('[data-confirmar-cierre]');
  if (!contenedor) return null;
  const datos = periodo && typeof periodo === 'object' ? periodo : null;
  const mostrar = Boolean(visible) && Boolean(datos);
  const estado = contenedor.querySelector('[data-estado-periodo]');
  const cerrado = contenedor.querySelector('[data-periodo-cerrado]');

  contenedor.hidden = !mostrar;
  contenedor.dataset.periodoId = mostrar ? String(datos.id ?? '') : '';
  if (estado) {
    const nombre = String(datos?.nombre ?? '').trim();
    const estadoTexto = String(datos?.estado ?? '').trim();
    estado.textContent = mostrar
      ? [nombre, estadoTexto].filter(Boolean).join(' — ') || 'Estado del periodo seleccionado'
      : 'Estado del periodo seleccionado';
    estado.dataset.estado = mostrar ? estadoTexto : '';
  }
  if (cerrado) {
    cerrado.hidden = !mostrar || datos?.estado !== 'cerrado';
    cerrado.textContent = 'Este periodo ya está cerrado.';
  }
  return contenedor;
}
