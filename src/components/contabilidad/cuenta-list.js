import { listarCuentas } from '../../contabilidad/cuentas.js';
import { ordenarRegistros } from '../../contabilidad/interfaz-config.js';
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
  nodo.dataset.cuentaId = String(id ?? '');
  nodo.textContent = etiqueta;
  nodo.setAttribute('aria-label', `${etiqueta} cuenta ${id ?? ''}`);
  return nodo;
}

export function renderizarListaCuentas(cuentas, filtro = {}) {
  if (typeof document === 'undefined') return null;
  const tbody = document.querySelector('#lista-cuentas');
  if (!tbody) return null;
  const total = document.querySelector('#cuentas-total-resultados');
  const filas = ordenarRegistros(listarCuentas(cuentas, filtro), 'codigo', 'asc');
  tbody.replaceChildren();

  for (const cuenta of filas) {
    const fila = document.createElement('tr');
    fila.dataset.registro = 'true';
    fila.dataset.cuentaId = String(cuenta?.id ?? '');
    fila.dataset.estado = cuenta?.activa === false ? 'inactiva' : 'activa';
    fila.append(
      celda(cuenta?.codigo),
      celda(cuenta?.nombre),
      celda(cuenta?.tipo),
      celda(cuenta?.naturaleza)
    );
    const estado = document.createElement('td');
    estado.append(estadoChip(fila.dataset.estado));
    fila.append(estado);

    const acciones = document.createElement('td');
    acciones.append(
      boton('editar-cuenta', 'Editar', cuenta?.id),
      boton('eliminar-cuenta', 'Eliminar', cuenta?.id)
    );
    fila.append(acciones);
    tbody.append(fila);
  }

  if (filas.length === 0) tbody.append(textoVacio('No hay cuentas contables para mostrar.', 6));
  if (total) {
    total.textContent = `${filas.length} ${filas.length === 1 ? 'resultado' : 'resultados'}`;
    total.dataset.resultados = String(filas.length);
  }
  renderizarEstados(document.querySelector('#vista-cuentas') || tbody);
  return tbody;
}
