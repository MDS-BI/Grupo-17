import { escapeHtml } from './utiles.js';

const ESTADOS_PREDETERMINADOS = [
  'todos',
  'pendiente',
  'vencido',
  'pagado',
  'anulado',
  'borrador',
  'aprobado',
  'cancelado',
  'activa',
  'inactiva',
  'abierto',
  'cerrado'
];

const ETIQUETAS_ESTADO = new Map([
  ['todos', 'Todos'],
  ['pendiente', 'Pendiente'],
  ['vencido', 'Vencido'],
  ['pagado', 'Pagado'],
  ['anulado', 'Anulado'],
  ['borrador', 'Borrador'],
  ['aprobado', 'Aprobado'],
  ['cancelado', 'Cancelado'],
  ['activa', 'Activa'],
  ['inactiva', 'Inactiva'],
  ['abierto', 'Abierto'],
  ['cerrado', 'Cerrado']
]);

function texto(valor) {
  return String(valor ?? '').trim();
}

function opcionesEstado(estados, seleccionado) {
  return estados.map((estado) => {
    const valor = texto(estado?.valor ?? estado?.id ?? estado);
    const etiqueta = texto(estado?.etiqueta) || ETIQUETAS_ESTADO.get(valor) || valor;
    return `<option value="${escapeHtml(valor)}"${valor === seleccionado ? ' selected' : ''}>${escapeHtml(etiqueta)}</option>`;
  }).join('');
}

export function renderFiltrosMovimientos(filtros = {}) {
  const criterios = filtros && typeof filtros === 'object' ? filtros : {};
  const busqueda = texto(criterios.texto ?? criterios.busqueda ?? criterios.buscar);
  const estado = texto(criterios.estado ?? 'todos') || 'todos';
  const desde = texto(criterios.desde ?? criterios.fechaDesde);
  const hasta = texto(criterios.hasta ?? criterios.fechaHasta);
  const estados = Array.isArray(criterios.estados) && criterios.estados.length
    ? criterios.estados
    : ESTADOS_PREDETERMINADOS;

  return `<section id="filtros-movimientos" class="filtros-movimientos" data-filtros="movimientos" aria-label="Filtros de movimientos">
  <h2>Filtros</h2>
  <form id="form-filtros" class="formulario-filtros" role="search" novalidate>
    <div class="campo-filtro">
      <label for="input-buscar">Buscar</label>
      <input id="input-buscar" name="texto" type="search" value="${escapeHtml(busqueda)}" placeholder="Número, glosa o tercero" data-filtro="texto">
    </div>
    <div class="campo-filtro">
      <label for="select-estado">Estado</label>
      <select id="select-estado" name="estado" data-filtro="estado">${opcionesEstado(estados, estado)}</select>
    </div>
    <div class="campo-filtro">
      <label for="input-desde">Desde</label>
      <input id="input-desde" name="desde" type="date" value="${escapeHtml(desde)}" data-filtro="desde">
    </div>
    <div class="campo-filtro">
      <label for="input-hasta">Hasta</label>
      <input id="input-hasta" name="hasta" type="date" value="${escapeHtml(hasta)}" data-filtro="hasta">
    </div>
    <div class="acciones-filtros">
      <button id="btn-aplicar-filtros" type="submit" class="btn btn-accion btn-primario" data-accion="aplicarFiltros">Aplicar filtros</button>
      <button id="btn-limpiar-filtros" type="button" class="btn btn-accion btn-secundario" data-accion="limpiarFiltros">Limpiar filtros</button>
    </div>
  </form>
</section>`;
}
