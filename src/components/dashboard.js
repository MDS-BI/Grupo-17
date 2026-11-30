import { alertasDeVencimientos } from '../contabilidad/alertas-vencimientos.js';
import { formatearCLP } from '../contabilidad/dinero.js';
import { compararFechas, formatearFecha } from '../contabilidad/fechas.js';
import {
  calcularResumen,
  distribucionGastos,
  obtenerMovimientos,
  serieResultado,
  seriesIngresosGastos
} from '../contabilidad/reportes.js';
import { resumirPagos } from '../contabilidad/resumen-pagos.js';
import { renderizarPanelInicio } from './panel-por-rol.js';
import { escapeHtml, formatearMonto, renderizarOpciones } from './utiles.js';

const MENSAJE_SIN_MOVIMIENTOS = 'Sin movimientos aprobados para el periodo seleccionado.';
const MENSAJE_SIN_GASTOS = 'No hay gastos para el periodo seleccionado.';
const MENSAJE_SIN_PERIODOS = 'No hay periodos disponibles.';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

export function mostrarEstadoVacio(mensaje) {
  return `<p class="estado-vacio" role="status">${escapeHtml(mensaje)}</p>`;
}

function identificadorPeriodo(periodo) {
  return periodo?.id ?? periodo?.periodoId ?? periodo?.period_id ?? null;
}

function fechaInicioPeriodo(periodo) {
  return periodo?.startDate ?? periodo?.fechaInicio ?? periodo?.fechaInicial ?? '';
}

function etiquetaPeriodo(periodo) {
  return String(periodo?.nombre ?? periodo?.periodo ?? periodo?.etiqueta ?? identificadorPeriodo(periodo) ?? '');
}

function estadoPeriodo(periodo) {
  return String(periodo?.estado ?? periodo?.status ?? '').toLowerCase();
}

export function obtenerPeriodoInicialResumen(periodos = []) {
  const abiertos = lista(periodos).filter((periodo) => estadoPeriodo(periodo) === 'abierto');
  const ordenados = abiertos.sort((primero, segundo) => (
    compararFechas(fechaInicioPeriodo(segundo), fechaInicioPeriodo(primero))
  ));
  return ordenados[0] ?? null;
}

export function crearGraficaBarras(serie = []) {
  if (!Array.isArray(serie) || serie.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_MOVIMIENTOS);
  const puntos = serie.map((item) => ({
    periodoId: item?.periodoId ?? '',
    etiqueta: String(item?.etiqueta ?? ''),
    ingresos: Math.max(0, Number(item?.ingresosCentavos ?? 0)),
    gastos: Math.max(0, Number(item?.gastosCentavos ?? 0))
  }));
  const maximo = Math.max(1, ...puntos.flatMap((punto) => [punto.ingresos, punto.gastos]));
  const escala = 150 / maximo;
  const etiquetas = puntos.map((punto) => (
    `${punto.etiqueta}: ingresos ${formatearCLP(punto.ingresos)}, gastos ${formatearCLP(punto.gastos)}`
  )).join('; ');
  const barras = puntos.map((punto, indice) => {
    const x = 26 + indice * 84;
    const alturaIngresos = punto.ingresos * escala;
    const alturaGastos = punto.gastos * escala;
    return `<g class="grupo-barras" data-periodo="${escapeHtml(punto.periodoId)}">
      <rect class="bara-ingresos" x="${x}" y="${(185 - alturaIngresos).toFixed(2)}" width="26" height="${alturaIngresos.toFixed(2)}" rx="3" data-periodo="${escapeHtml(punto.periodoId)}" data-valor-centavos="${punto.ingresos}"><title>${escapeHtml(formatearCLP(punto.ingresos))}</title></rect>
      <rect class="bara-gastos" x="${x + 30}" y="${(185 - alturaGastos).toFixed(2)}" width="26" height="${alturaGastos.toFixed(2)}" rx="3" data-periodo="${escapeHtml(punto.periodoId)}" data-valor-centavos="${punto.gastos}"><title>${escapeHtml(formatearCLP(punto.gastos))}</title></rect>
      <text x="${x + 26}" y="205" text-anchor="middle" class="etiqueta-eje">${escapeHtml(punto.etiqueta)}</text>
    </g>`;
  }).join('');
  return `<svg class="grafica grafica-barras" viewBox="0 0 ${Math.max(420, puntos.length * 84 + 20)} 230" role="img" aria-label="Ingresos y gastos por periodo. ${escapeHtml(etiquetas)}" data-grafica="ingresos-gastos">
    <line x1="20" y1="185" x2="${Math.max(400, puntos.length * 84)}" y2="185" class="eje-grafica" />
    ${barras}
  </svg>`;
}

export function crearGraficaLinea(serie = []) {
  if (!Array.isArray(serie) || serie.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_MOVIMIENTOS);
  const puntos = serie.map((item) => ({
    periodoId: item?.periodoId ?? '',
    etiqueta: String(item?.etiqueta ?? ''),
    valor: Number(item?.resultadoCentavos ?? 0)
  }));
  const maximoAbsoluto = Math.max(1, ...puntos.map((punto) => Math.abs(punto.valor)));
  const separacion = puntos.length > 1 ? 400 / (puntos.length - 1) : 0;
  const coordenadas = puntos.map((punto, indice) => ({
    ...punto,
    x: 40 + indice * separacion,
    y: 110 - (punto.valor / maximoAbsoluto) * 75
  }));
  const polilinea = coordenadas.map((punto) => `${punto.x.toFixed(2)},${punto.y.toFixed(2)}`).join(' ');
  const etiquetas = puntos.map((punto) => `${punto.etiqueta}: ${formatearCLP(punto.valor)}`).join('; ');
  const circulos = coordenadas.map((punto) => (
    `<circle class="punto-resultado" cx="${punto.x.toFixed(2)}" cy="${punto.y.toFixed(2)}" r="5" data-periodo="${escapeHtml(punto.periodoId)}" data-valor-centavos="${punto.valor}"><title>${escapeHtml(formatearCLP(punto.valor))}</title></circle>`
  )).join('');
  return `<svg class="grafica grafica-linea" viewBox="0 0 480 230" role="img" aria-label="Tendencia del resultado en ${puntos.length} periodos. ${escapeHtml(etiquetas)}" data-grafica="resultado">
    <line x1="20" y1="110" x2="460" y2="110" class="eje-grafica" />
    <polyline class="linea-resultado" points="${polilinea}" />
    ${circulos}
    ${coordenadas.map((punto) => `<text x="${punto.x.toFixed(2)}" y="205" text-anchor="middle" class="etiqueta-eje">${escapeHtml(punto.etiqueta)}</text>`).join('')}
  </svg>`;
}

export function crearGraficaDona(serie = []) {
  if (!Array.isArray(serie) || serie.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_GASTOS);
  const puntos = serie.map((item) => ({
    cuentaId: item?.cuentaId ?? '',
    codigo: String(item?.codigo ?? ''),
    nombre: String(item?.nombre ?? ''),
    valor: Math.max(0, Number(item?.gastoCentavos ?? item?.montoCentavos ?? 0))
  })).filter((punto) => punto.valor > 0);
  if (puntos.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_GASTOS);
  const total = puntos.reduce((acumulado, punto) => acumulado + punto.valor, 0);
  const circunferencia = 2 * Math.PI * 60;
  let acumulado = 0;
  const segmentos = puntos.map((punto) => {
    const longitud = (punto.valor / total) * circunferencia;
    const desplazamiento = -acumulado;
    acumulado += longitud;
    return `<circle class="segmento-dona segmento-${escapeHtml(punto.codigo || punto.cuentaId)}" cx="110" cy="110" r="60" fill="none" stroke-width="28" stroke-dasharray="${longitud.toFixed(2)} ${(circunferencia - longitud).toFixed(2)}" stroke-dashoffset="${desplazamiento.toFixed(2)}" transform="rotate(-90 110 110)" data-cuenta-id="${escapeHtml(punto.cuentaId)}" data-valor-centavos="${punto.valor}"><title>${escapeHtml(`${punto.codigo} ${punto.nombre}: ${formatearCLP(punto.valor)}`)}</title></circle>`;
  }).join('');
  const etiquetaPeriodoGrafica = String(serie[0]?.etiqueta ?? 'seleccionado');
  const etiquetas = puntos.map((punto) => `${punto.codigo} ${punto.nombre}: ${formatearCLP(punto.valor)}`).join('; ');
  return `<svg class="grafica grafica-dona" viewBox="0 0 220 220" role="img" aria-label="Distribución de gastos por cuenta del periodo ${escapeHtml(etiquetaPeriodoGrafica)}. ${escapeHtml(etiquetas)}" data-grafica="gastos-cuenta">
    <circle class="fondo-dona" cx="110" cy="110" r="60" fill="none" stroke-width="28" />
    ${segmentos}
  </svg>`;
}

function renderizarSelector(periodos, seleccionado) {
  if (periodos.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_PERIODOS);
  const opciones = [{ valor: '', etiqueta: 'Seleccione un periodo' }, ...periodos.map((periodo) => ({
    valor: identificadorPeriodo(periodo) ?? '',
    etiqueta: etiquetaPeriodo(periodo)
  }))];
  return `<label for="selector-periodo-panel">Periodo contable</label>
    <select id="selector-periodo-panel" data-campo="periodo" data-accion="cambiar-periodo" aria-label="Seleccionar periodo contable">
      ${renderizarOpciones(opciones, identificadorPeriodo(seleccionado) ?? '')}
    </select>`;
}

function renderizarTarjetas(resumen, resumenPagos) {
  const tarjetas = [
    ['Ingresos', formatearMonto(resumen.ingresosCentavos ?? 0), 'bar-chart'],
    ['Gastos', formatearMonto(resumen.gastosCentavos ?? 0), 'chart-pie'],
    ['Resultado', formatearMonto(resumen.resultadoCentavos ?? 0), 'banknote'],
    ['Pagos pendientes', String(resumenPagos.pendiente?.cantidad ?? 0), 'reloj']
  ];
  return `<div class="tarjetas-resumen">${tarjetas.map(([etiqueta, valor, icono]) => `
    <article class="tarjeta-resumen"><span>${escapeHtml(etiqueta)}</span><strong>${escapeHtml(valor)}</strong></article>
  `).join('')}</div>`;
}

function renderizarTablaMovimientos(movimientos) {
  if (movimientos.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_MOVIMIENTOS);
  const filas = movimientos.map((movimiento) => `<tr>
    <td>${escapeHtml(formatearFecha(movimiento.fecha))}</td>
    <td>${escapeHtml(movimiento.concepto ?? movimiento.descripcion ?? '')}</td>
    <td>${escapeHtml(movimiento.cuenta ?? '')}</td>
    <td class="importe">${escapeHtml(formatearMonto(movimiento.debe ?? 0))}</td>
    <td class="importe">${escapeHtml(formatearMonto(movimiento.haber ?? 0))}</td>
  </tr>`).join('');
  return `<div class="tabla-contenedor"><table class="tabla-datos"><caption>Movimientos aprobados del periodo seleccionado</caption>
    <thead><tr><th scope="col">Fecha</th><th scope="col">Concepto</th><th scope="col">Cuenta</th><th scope="col">Debe (CLP)</th><th scope="col">Haber (CLP)</th></tr></thead>
    <tbody>${filas}</tbody>
  </table></div>`;
}

function renderizarAnalisis(barras, tendencia, dona) {
  return `<section class="analisis-financiero" aria-labelledby="titulo-analisis-panel">
    <h3 id="titulo-analisis-panel">Análisis financiero</h3>
    <div class="graficas-panel">
      <figure class="grafica-contenedor"><figcaption>Ingresos y gastos del periodo seleccionado</figcaption>${barras}</figure>
      <figure class="grafica-contenedor"><figcaption>Tendencia del resultado</figcaption>${tendencia}</figure>
      <figure class="grafica-contenedor"><figcaption>Gastos por cuenta</figcaption>${dona}</figure>
    </div>
  </section>`;
}

export const renderizarDashboard = (contexto = {}) => renderDashboard(contexto);

export function renderDashboard(contexto = {}) {
  const periodos = lista(contexto.periodos);
  const cuentas = lista(contexto.cuentas);
  const asientos = lista(contexto.asientos);
  const pagos = lista(contexto.pagos);
  const lineas = lista(contexto.lineas);
  const periodoSeleccionado = contexto.periodoSeleccionado ?? obtenerPeriodoInicialResumen(periodos);
  const periodoId = identificadorPeriodo(periodoSeleccionado);
  const seleccion = periodoSeleccionado ? [periodoSeleccionado] : [];
  const resumen = calcularResumen(seleccion, cuentas, asientos, pagos, periodoId);
  const resumenPagos = resumirPagos(pagos, contexto.fechaReferencia);
  const alertas = alertasDeVencimientos(pagos, lista(contexto.entidades), contexto.fechaReferencia);
  const serieBarras = seriesIngresosGastos(seleccion, cuentas, asientos, periodoId);
  const serieTendencia = serieResultado(periodos, cuentas, asientos).slice(-5);
  const serieDona = distribucionGastos(cuentas, asientos, periodoId).map((item) => ({
    ...item,
    periodoId,
    etiqueta: etiquetaPeriodo(periodoSeleccionado)
  }));
  const movimientos = obtenerMovimientos(asientos, lineas, cuentas, periodoId).slice(0, 8);
  const barras = crearGraficaBarras(serieBarras);
  const tendencia = crearGraficaLinea(serieTendencia);
  const dona = crearGraficaDona(serieDona);
  const analisis = renderizarAnalisis(barras, tendencia, dona);
  const panel = renderizarPanelInicio(contexto.sesion ?? null, {
    periodos,
    cuentas,
    asientos,
    pagos,
    resumen,
    alertas,
    eventos: lista(contexto.eventos),
    analisisFinanciero: analisis
  });
  return `<section class="vista-dashboard" data-vista="panel" aria-labelledby="titulo-dashboard">
    <header class="cabecera-vista"><h1 id="titulo-dashboard">Panel</h1><p>Indicadores generales del módulo de contabilidad y finanzas.</p></header>
    <div class="selector-periodo" data-selector-periodo>${renderizarSelector(periodos, periodoSeleccionado)}</div>
    ${renderizarTarjetas(resumen, resumenPagos)}
    ${renderizarTablaMovimientos(movimientos)}
    ${panel}
  </section>`;
}
