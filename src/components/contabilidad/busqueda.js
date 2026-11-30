import { formatearFecha } from '../../contabilidad/fechas.js';
import { escapeHtml, formatearMonto } from '../utiles.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function indicesBusqueda(tipo) {
  return {
    cuentas: ['codigo', 'numero', 'nombre', 'tipo', 'descripcion'],
    asientos: ['numero', 'numeroAsiento', 'fecha', 'descripcion', 'concepto', 'estado'],
    pagos: ['numero', 'numeroPago', 'fecha', 'vencimiento', 'concepto', 'tercero', 'tipo', 'estado'],
    periodos: ['nombre', 'periodo', 'fechaInicio', 'fechaFin', 'estado'],
    reportes: ['reporte', 'etiqueta', 'periodo']
  }[tipo] ?? [];
}

function descripcionResultado(tipo, registro) {
  if (tipo === 'cuentas') return `${registro?.codigo ?? ''} · ${registro?.nombre ?? ''}`.replace(/^ · | · $/g, '');
  if (tipo === 'asientos') return `${registro?.numero ?? ''} · ${texto(registro?.descripcion ?? registro?.concepto ?? '')} · ${formatearFecha(registro?.fecha)}`;
  if (tipo === 'pagos') return `${registro?.numero ?? ''} · ${texto(registro?.tercero ?? '')} · ${formatearMonto(registro?.monto ?? 0)}`;
  if (tipo === 'periodos') return `${texto(registro?.nombre ?? registro?.periodo ?? '')} · ${formatearFecha(registro?.fechaInicio ?? registro?.startDate)}`;
  return texto(registro?.etiqueta ?? registro?.reporte ?? '');
}

export function buscarRegistros(contexto = {}, termino = '') {
  const consulta = normalizar(termino).trim();
  if (!consulta) return {};
  const grupos = {};
  for (const [tipo, clave] of Object.entries({
    cuentas: 'cuentas',
    asientos: 'asientos',
    pagos: 'pagos',
    periodos: 'periodos',
    reportes: 'reportesExportables'
  })) {
    const origen = tipo === 'reportes' ? lista(contexto[clave]) : lista(contexto[clave]);
    const campos = indicesBusqueda(tipo);
    const encontrados = origen.filter((registro) => campos.some((campo) => (
      normalizar(registro?.[campo]).includes(consulta)
    )));
    if (encontrados.length > 0) grupos[tipo] = encontrados;
  }
  return grupos;
}

export function renderizarResultadosBusqueda(grupos = {}) {
  const entradas = Object.entries(grupos ?? {});
  if (entradas.length === 0) {
    return '<p class="estado-vacio" role="status">No se encontraron coincidencias.</p>';
  }
  return `<div class="resultados-busqueda" data-resultados-busqueda>${entradas.map(([tipo, registros]) => `
    <section class="grupo-busqueda"><h3>${escapeHtml(tipo)}</h3>
      <ul>${lista(registros).map((registro) => `<li data-resultado-busqueda data-tipo="${escapeHtml(tipo)}" data-id="${escapeHtml(registro?.id ?? registro?.numero ?? registro?.codigo ?? '')}">${escapeHtml(descripcionResultado(tipo, registro))}</li>`).join('')}</ul>
    </section>
  `).join('')}</div>`;
}

export function renderizarBusqueda(contexto = {}) {
  const termino = texto(contexto.termino ?? contexto.valoresFiltros?.texto ?? '');
  const grupos = buscarRegistros(contexto, termino);
  return `<section class="busqueda-local" data-busqueda-local aria-label="Búsqueda local de registros">
    <form class="formulario-busqueda" data-filtros data-tipo-filtro="busqueda" aria-label="Buscar registros">
      <label for="busqueda-local-texto">Buscar en los datos cargados</label>
      <input id="busqueda-local-texto" type="search" data-campo="texto" data-accion="buscar" placeholder="Buscar por número, cuenta, periodo o concepto" value="${escapeHtml(termino)}" />
      <button type="submit" class="btn btn-primario" data-accion="aplicar-busqueda">Buscar</button>
    </form>
    ${renderizarResultadosBusqueda(grupos)}
  </section>`;
}

export function leerBusqueda(formulario) {
  if (!formulario || typeof formulario.querySelector !== 'function') return '';
  return texto(formulario.querySelector('[data-campo="texto"]')?.value ?? '');
}
