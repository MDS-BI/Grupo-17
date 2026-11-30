import {
  ETIQUETAS_REPORTES,
  REPORTES_EXPORTABLES,
  construirModeloExportacion
} from '../../contabilidad/exportacion-reportes.js';
import { filtrarReportes } from '../../contabilidad/filtros-movimientos.js';
import { formatearFecha } from '../../contabilidad/fechas.js';
import { puedeExportar, tieneAcceso } from '../../contabilidad/permisos.js';
import {
  balanceComprobacion,
  balanceGeneral,
  estadoResultados,
  libroMayor,
  obtenerMovimientos
} from '../../contabilidad/reportes.js';
import { renderizarSelectorPeriodo } from '../analisis-financiero.js';
import { renderizarMensaje } from '../alertas.js';
import { renderizarFiltros, renderizarResultadoFiltrado } from '../filtros.js';
import { obtenerPeriodoInicialResumen } from '../dashboard.js';
import { obtenerMapaNavegacion } from '../menu.js';
import { escapeHtml, formatearMonto, renderizarOpciones } from '../utiles.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function rolDe(sesion) {
  return String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '').toLowerCase();
}

function tieneAccesoVista(sesion) {
  if (!sesion) return true;
  const rolId = rolDe(sesion);
  const roles = obtenerMapaNavegacion().reportes.roles;
  return tieneAcceso('reportes', sesion) && (!rolId || roles.includes(rolId));
}

function identificadorPeriodo(periodo) {
  return periodo?.id ?? periodo?.periodoId ?? periodo?.period_id ?? null;
}

function etiquetaPeriodo(periodo) {
  return String(periodo?.nombre ?? periodo?.periodo ?? periodo?.etiqueta ?? identificadorPeriodo(periodo) ?? '');
}

export function renderizarSelectorReportes(reportes = [], seleccionado = '') {
  const disponibles = lista(reportes);
  const opciones = (disponibles.length > 0 ? disponibles : REPORTES_EXPORTABLES).map((reporte) => {
    const clave = typeof reporte === 'string' ? reporte : (reporte?.id ?? reporte?.reporte ?? '');
    return { valor: clave, etiqueta: ETIQUETAS_REPORTES[clave] ?? clave };
  });
  return `<div class="selector-reportes">
    <label for="selector-reporte-financiero">Reporte financiero</label>
    <select id="selector-reporte-financiero" data-campo="reporte" data-accion="cambiar-reporte" aria-label="Seleccionar reporte financiero">
      ${renderizarOpciones(opciones, seleccionado)}
    </select>
  </div>`;
}

function filasVisibles(filas, columnas) {
  return (Array.isArray(filas) ? filas : []).map((fila) => `<tr>${columnas.map((columna) => {
    const valor = fila?.[columna];
    const contenido = typeof valor === 'number' ? formatearMonto(valor) : String(valor ?? '');
    return `<td${typeof valor === 'number' ? ' class="importe"' : ''}>${escapeHtml(contenido)}</td>`;
  }).join('')}</tr>`).join('');
}

function renderizarPestanasReportes(seleccionado = '') {
  const pestañas = ['libroMayor', 'balanceComprobacion', 'estadoResultados', 'balanceGeneral'];
  return `<div class="reportes-tabs" data-reportes-tabs role="group" aria-label="Pestañas de reportes">${pestañas.map((reporte) => {
    const activa = reporte === seleccionado;
    return `<button type="button" class="pestana-reporte${activa ? ' pestana-activa' : ''}" data-accion="seleccionar-reporte" data-reporte="${escapeHtml(reporte)}" aria-pressed="${activa}">${escapeHtml(ETIQUETAS_REPORTES[reporte])}</button>`;
  }).join('')}</div>`;
}

function cantidadNumerica(valor) {
  return typeof valor === 'number' && Number.isSafeInteger(valor) ? valor : 0;
}

function referenciaFila(fila) {
  return String(fila?.Cuenta ?? fila?.cuenta ?? fila?.Rubro ?? fila?.rubro ?? fila?.Concepto ?? fila?.concepto ?? fila?.Fecha ?? fila?.fecha ?? '');
}

function importeFila(fila) {
  const entrada = Object.entries(fila ?? {}).find(([clave, valor]) => (
    typeof valor === 'number' && (/CLP|Importe|Débito|Crédito|Saldo/.test(clave))
  ));
  return cantidadNumerica(entrada?.[1]);
}

function desgloseTotales(totales, registros) {
  return Object.entries(totales ?? {}).map(([clave, valor]) => {
    const filas = registros.map((fila) => `<tr data-detalle-filas>
      <td>${escapeHtml(clave)}</td><td>${escapeHtml(referenciaFila(fila))}</td><td class="importe">${escapeHtml(formatearMonto(importeFila(fila)))}</td>
    </tr>`).join('');
    return `<section class="detalle-totales" data-detalle-totales data-total="${escapeHtml(clave)}" hidden>
      <h3>Desglose de ${escapeHtml(clave)}</h3>
      <table class="tabla-datos"><caption>Origen y referencia de ${escapeHtml(clave)}</caption>
        <thead><tr><th scope="col">Total</th><th scope="col">Referencia</th><th scope="col">Importe (CLP)</th></tr></thead>
        <tbody>${filas || '<tr><td colspan="3" role="status">Sin movimientos</td></tr>'}</tbody>
      </table>
      <button type="button" class="btn btn-neutro" data-cerrar-detalle aria-label="Cerrar desglose">Cerrar desglose</button>
    </section>`;
  }).join('');
}

export function renderizarReporte(reporte = '', modelo = {}, filas = []) {
  const columnas = Array.isArray(modelo.columnas) ? modelo.columnas : [];
  const registros = Array.isArray(filas) && filas.length > 0 ? filas : (modelo.filas ?? []);
  const etiqueta = modelo.etiqueta ?? ETIQUETAS_REPORTES[reporte] ?? reporte;
  const advertencias = Array.isArray(modelo.advertencias) ? modelo.advertencias : [];
  const advertencia = advertencias.length > 0
    ? `<div class="advertencia-reporte advertencia-exportacion" data-advertencia-reporte data-advertencia-exportacion role="alert">${advertencias.map((texto) => `<p>${escapeHtml(texto)}</p>`).join('')}</div>`
    : '';
  const totales = modelo.totales ?? {};
  const botonesTotales = Object.entries(totales).map(([clave, valor]) => (
    `<button type="button" class="btn-detalle-total" data-detalle-total data-total="${escapeHtml(clave)}" aria-label="Ver desglose de ${escapeHtml(clave)}">${escapeHtml(clave)}: ${escapeHtml(formatearMonto(valor))}</button>`
  )).join('');
  const pieTotales = botonesTotales
    ? `<tfoot data-totales-reporte><tr><th scope="row" colspan="${Math.max(1, columnas.length)}">Totales</th><td>${botonesTotales}</td></tr></tfoot>`
    : '';
  const cuerpo = modelo.vacio
    ? `<tr><td colspan="${Math.max(1, columnas.length)}" data-estado-vacio-reporte role="status">Sin movimientos</td></tr>`
    : filasVisibles(registros, columnas);
  const puedeExportarReporte = modelo.puedeExportar !== false;
  const botones = puedeExportarReporte
    ? `<div class="acciones-exportacion">
        <button type="button" class="btn btn-primario" data-accion="exportar-pdf" data-exportar-pdf>${escapeHtml('Exportar PDF')}</button>
        <button type="button" class="btn btn-neutro" data-accion="exportar-excel" data-exportar-excel>${escapeHtml('Exportar Excel')}</button>
      </div>`
    : '';
  const cabeceras = columnas.map((columna) => {
    const numerica = /CLP|Importe|Débito|Crédito|Saldo/.test(columna);
    return `<th scope="col"${numerica ? ' class="num"' : ''}>${escapeHtml(columna)}</th>`;
  }).join('');
  return `<section class="reporte-visible" data-reporte="${escapeHtml(reporte)}" aria-labelledby="titulo-reporte">
    <header class="cabecera-reporte"><h2 id="titulo-reporte">${escapeHtml(etiqueta)}</h2><p>Periodo: ${escapeHtml(modelo.periodo ?? '')}</p>${botones}</header>
    ${advertencia}
    <div class="tabla-contenedor"><table class="tabla-datos tabla-financiera" data-tabla-reporte><caption>${escapeHtml(etiqueta)} · ${escapeHtml(modelo.periodo ?? '')}</caption>
      <thead>${cabeceras ? `<tr>${cabeceras}</tr>` : ''}</thead>
      <tbody>${cuerpo}</tbody>
      ${pieTotales}
    </table></div>
    ${desgloseTotales(totales, registros)}
  </section>`;
}

function datosReporte(reporte, periodo, cuentas, asientos, lineas) {
  const periodoId = identificadorPeriodo(periodo);
  if (reporte === 'libroMayor') return libroMayor(periodo ?? {}, cuentas, asientos);
  if (reporte === 'balanceComprobacion') return balanceComprobacion(periodo ?? {}, cuentas, asientos);
  if (reporte === 'estadoResultados') return estadoResultados(periodo ?? {}, cuentas, asientos);
  if (reporte === 'balanceGeneral') return balanceGeneral(periodo ?? {}, cuentas, asientos);
  return { filas: obtenerMovimientos(asientos, lineas, cuentas, periodoId) };
}

export function renderizarReportes(contexto = {}) {
  const sesion = contexto.sesion ?? null;
  if (!tieneAccesoVista(sesion)) {
    return `<section class="vista-reportes" data-vista="reportes">${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  const periodos = lista(contexto.periodos);
  const cuentas = lista(contexto.cuentas);
  const asientos = lista(contexto.asientos);
  const lineas = lista(contexto.lineas);
  const seleccionado = contexto.periodoSeleccionado ?? obtenerPeriodoInicialResumen(periodos);
  const periodoId = identificadorPeriodo(seleccionado);
  const reporte = REPORTES_EXPORTABLES.includes(contexto.reporteSeleccionado)
    ? contexto.reporteSeleccionado
    : 'libroMayor';
  const datos = datosReporte(reporte, seleccionado, cuentas, asientos, lineas);
  const modeloBase = contexto.modelo ?? construirModeloExportacion(reporte, seleccionado, datos);
  const modelo = {
    ...modeloBase,
    periodo: modeloBase.periodo || etiquetaPeriodo(seleccionado),
    puedeExportar: sesion ? puedeExportar('reportes', sesion) : true
  };
  const filas = Array.isArray(contexto.filas) ? contexto.filas : (modelo.filas ?? []);
  const filtro = filtrarReportes([{ periodoId, periodo: etiquetaPeriodo(seleccionado), reporte }], {
    periodo: contexto.valoresFiltros?.periodo ?? ''
  });
  return `<section class="vista-reportes" data-vista="reportes" aria-labelledby="titulo-reportes">
    <header class="cabecera-vista"><h1 id="titulo-reportes">Reportes financieros</h1><p>Reportes del periodo seleccionado, en CLP.</p></header>
    ${renderizarPestanasReportes(reporte)}
    ${renderizarSelectorReportes(REPORTES_EXPORTABLES, reporte)}
    ${renderizarSelectorPeriodo(periodos, seleccionado)}
    ${renderizarFiltros({ tipo: 'reportes', periodos }, contexto.valoresFiltros ?? {})}
    ${renderizarResultadoFiltrado(filtro)}
    ${renderizarReporte(reporte, modelo, filas)}
  </section>`;
}
