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

const COLORES_GRAFICA = 8;

function colorGrafica(indice) {
  return `var(--grafica-${(indice % COLORES_GRAFICA) + 1})`;
}

function ticksCentavos(maximo, minimo = 0) {
  const valores = [maximo, Math.round((maximo + minimo) / 2), 0, minimo]
    .filter((valor) => Number.isSafeInteger(valor))
    .filter((valor, indice, lista) => lista.indexOf(valor) === indice);
  return valores;
}

export function crearGraficaBarras(serie = []) {
  if (!Array.isArray(serie) || serie.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_MOVIMIENTOS);
  const puntos = serie.map((item) => ({
    periodoId: item?.periodoId ?? '',
    etiqueta: String(item?.etiqueta ?? ''),
    ingresos: Math.max(0, Number(item?.ingresosCentavos ?? 0)),
    gastos: Math.max(0, Number(item?.gastosCentavos ?? 0))
  }));
  const ancho = Math.max(480, puntos.length * 120 + 80);
  const izquierda = 64;
  const baseY = 190;
  const altoArea = 150;
  const maximo = Math.max(1, ...puntos.flatMap((punto) => [punto.ingresos, punto.gastos]));
  const escala = altoArea / maximo;
  const etiquetas = puntos.map((punto) => (
    `${punto.etiqueta}: ingresos ${formatearCLP(punto.ingresos)}, gastos ${formatearCLP(punto.gastos)}`
  )).join('; ');
  const eje = ticksCentavos(maximo).map((valor) => {
    const y = baseY - valor * escala;
    return `<line x1="${izquierda - 4}" y1="${y.toFixed(2)}" x2="${izquierda}" y2="${y.toFixed(2)}" class="marca-eje" />
      <text x="${izquierda - 8}" y="${(y + 4).toFixed(2)}" text-anchor="end" class="etiqueta-eje">${escapeHtml(formatearCLP(valor))}</text>`;
  }).join('');
  const barras = puntos.map((punto, indice) => {
    const x = izquierda + 10 + indice * 120;
    const alturaIngresos = punto.ingresos * escala;
    const alturaGastos = punto.gastos * escala;
    const yIngresos = baseY - alturaIngresos;
    const yGastos = baseY - alturaGastos;
    return `<g class="grupo-barras" data-periodo="${escapeHtml(punto.periodoId)}">
      <rect class="bara-ingresos" x="${x}" y="${yIngresos.toFixed(2)}" width="30" height="${alturaIngresos.toFixed(2)}" rx="3" data-periodo="${escapeHtml(punto.periodoId)}" data-valor-centavos="${punto.ingresos}"><title>${escapeHtml(`Ingresos: ${formatearCLP(punto.ingresos)}`)}</title></rect>
      <text x="${x + 15}" y="${Math.max(14, yIngresos - 8).toFixed(2)}" text-anchor="middle" class="valor-barra">${escapeHtml(formatearCLP(punto.ingresos))}</text>
      <rect class="bara-gastos" x="${x + 38}" y="${yGastos.toFixed(2)}" width="30" height="${alturaGastos.toFixed(2)}" rx="3" data-periodo="${escapeHtml(punto.periodoId)}" data-valor-centavos="${punto.gastos}"><title>${escapeHtml(`Gastos: ${formatearCLP(punto.gastos)}`)}</title></rect>
      <text x="${x + 53}" y="${Math.max(14, yGastos - 8).toFixed(2)}" text-anchor="middle" class="valor-barra">${escapeHtml(formatearCLP(punto.gastos))}</text>
      <text x="${x + 34}" y="${baseY + 20}" text-anchor="middle" class="etiqueta-eje">${escapeHtml(punto.etiqueta)}</text>
    </g>`;
  }).join('');
  const leyenda = `<div class="leyenda-grafica" aria-hidden="true">
    <span class="leyenda-item"><span class="muestra leyenda-ingresos"></span>Ingresos</span>
    <span class="leyenda-item"><span class="muestra leyenda-gastos"></span>Gastos</span>
  </div>`;
  return `<div class="grafica-con-leyenda">${leyenda}<svg class="grafica grafica-barras" viewBox="0 0 ${ancho} 235" role="img" aria-label="Ingresos y gastos del periodo seleccionado en CLP. ${escapeHtml(etiquetas)}" data-grafica="ingresos-gastos">
    <line x1="${izquierda}" y1="${baseY - altoArea}" x2="${izquierda}" y2="${baseY}" class="eje-grafica" />
    <line x1="${izquierda}" y1="${baseY}" x2="${ancho - 20}" y2="${baseY}" class="eje-grafica" />
    ${eje}
    ${barras}
  </svg></div>`;
}

export function crearGraficaLinea(serie = []) {
  if (!Array.isArray(serie) || serie.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_MOVIMIENTOS);
  const puntos = serie.map((item) => ({
    periodoId: item?.periodoId ?? '',
    etiqueta: String(item?.etiqueta ?? ''),
    valor: Number(item?.resultadoCentavos ?? 0)
  }));
  const ancho = 480;
  const izquierda = 64;
  const derecha = 20;
  const baseY = 190;
  const altoArea = 150;
  const maximo = Math.max(0, ...puntos.map((punto) => punto.valor));
  const minimo = Math.min(0, ...puntos.map((punto) => punto.valor));
  const rango = maximo - minimo || 1;
  const yDe = (valor) => baseY - ((valor - minimo) / rango) * altoArea;
  const separacion = puntos.length > 1 ? (ancho - izquierda - derecha) / (puntos.length - 1) : 0;
  const coordenadas = puntos.map((punto, indice) => ({
    ...punto,
    x: puntos.length > 1 ? izquierda + indice * separacion : (izquierda + ancho - derecha) / 2,
    y: yDe(punto.valor)
  }));
  const polilinea = coordenadas.map((punto) => `${punto.x.toFixed(2)},${punto.y.toFixed(2)}`).join(' ');
  const etiquetas = puntos.map((punto) => `${punto.etiqueta}: ${formatearCLP(punto.valor)}`).join('; ');
  const eje = ticksCentavos(maximo, minimo).map((valor) => {
    const y = yDe(valor);
    return `<line x1="${izquierda - 4}" y1="${y.toFixed(2)}" x2="${izquierda}" y2="${y.toFixed(2)}" class="marca-eje" />
      <text x="${izquierda - 8}" y="${(y + 4).toFixed(2)}" text-anchor="end" class="etiqueta-eje">${escapeHtml(formatearCLP(valor))}</text>`;
  }).join('');
  const circulos = coordenadas.map((punto) => (
    `<circle class="punto-resultado" cx="${punto.x.toFixed(2)}" cy="${punto.y.toFixed(2)}" r="5" data-periodo="${escapeHtml(punto.periodoId)}" data-valor-centavos="${punto.valor}"><title>${escapeHtml(`${punto.etiqueta}: ${formatearCLP(punto.valor)}`)}</title></circle>`
  )).join('');
  return `<svg class="grafica grafica-linea" viewBox="0 0 ${ancho} 235" role="img" aria-label="Tendencia del resultado en ${puntos.length} periodos, en CLP. ${escapeHtml(etiquetas)}" data-grafica="resultado">
    <line x1="${izquierda}" y1="${baseY - altoArea}" x2="${izquierda}" y2="${baseY}" class="eje-grafica" />
    <line x1="${izquierda}" y1="${yDe(0).toFixed(2)}" x2="${ancho - derecha}" y2="${yDe(0).toFixed(2)}" class="linea-cero" />
    ${eje}
    <polyline class="linea-resultado" points="${polilinea}" fill="none" />
    ${circulos}
    ${coordenadas.map((punto) => `<text x="${punto.x.toFixed(2)}" y="${baseY + 20}" text-anchor="middle" class="etiqueta-eje">${escapeHtml(punto.etiqueta)}</text>`).join('')}
  </svg>`;
}

export function crearGraficaDona(serie = []) {
  if (!Array.isArray(serie) || serie.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_GASTOS);
  const puntos = serie.map((item) => {
    const valor = Math.max(0, Number(item?.gastoCentavos ?? item?.montoCentavos ?? 0));
    return {
      cuentaId: item?.cuentaId ?? '',
      codigo: String(item?.codigo ?? ''),
      nombre: String(item?.nombre ?? ''),
      valor,
      porcentaje: item?.porcentaje
    };
  }).filter((punto) => punto.valor > 0);
  if (puntos.length === 0) return mostrarEstadoVacio(MENSAJE_SIN_GASTOS);
  const total = puntos.reduce((acumulado, punto) => acumulado + punto.valor, 0);
  const circunferencia = 2 * Math.PI * 60;
  let acumulado = 0;
  const segmentos = puntos.map((punto, indice) => {
    const longitud = (punto.valor / total) * circunferencia;
    const desplazamiento = -acumulado;
    acumulado += longitud;
    const porcentaje = punto.porcentaje ?? Math.round((punto.valor / total) * 10000) / 100;
    punto.porcentaje = porcentaje;
    return `<circle class="segmento-dona" cx="110" cy="110" r="60" fill="none" stroke-width="28" style="stroke: ${colorGrafica(indice)}" stroke-dasharray="${longitud.toFixed(2)} ${(circunferencia - longitud).toFixed(2)}" stroke-dashoffset="${desplazamiento.toFixed(2)}" transform="rotate(-90 110 110)" data-cuenta-id="${escapeHtml(punto.cuentaId)}" data-valor-centavos="${punto.valor}"><title>${escapeHtml(`${punto.codigo} ${punto.nombre}: ${formatearCLP(punto.valor)} (${porcentaje} %)`)}</title></circle>`;
  }).join('');
  const etiquetaPeriodoGrafica = String(serie[0]?.etiqueta ?? 'seleccionado');
  const etiquetas = puntos.map((punto) => (
    `${punto.codigo} ${punto.nombre}: ${formatearCLP(punto.valor)} (${punto.porcentaje} %)`
  )).join('; ');
  const leyenda = `<ul class="leyenda-dona">${puntos.map((punto, indice) => `
    <li class="leyenda-dona-item">
      <span class="muestra-dona" style="background: ${colorGrafica(indice)}"></span>
      <span class="leyenda-dona-cuenta">${escapeHtml(`${punto.codigo} ${punto.nombre}`.trim())}</span>
      <span class="leyenda-dona-monto">${escapeHtml(formatearCLP(punto.valor))}</span>
      <span class="leyenda-dona-porcentaje">${escapeHtml(`${punto.porcentaje} %`)}</span>
    </li>`).join('')}</ul>`;
  return `<div class="grafica-dona-contenedor">
    <svg class="grafica grafica-dona" viewBox="0 0 220 220" role="img" aria-label="Distribución de gastos por cuenta del periodo ${escapeHtml(etiquetaPeriodoGrafica)}. ${escapeHtml(etiquetas)}" data-grafica="gastos-cuenta">
      <circle class="fondo-dona" cx="110" cy="110" r="60" fill="none" stroke-width="28" />
      ${segmentos}
      <text x="110" y="106" text-anchor="middle" class="total-dona-etiqueta">Total</text>
      <text x="110" y="128" text-anchor="middle" class="total-dona-valor">${escapeHtml(formatearCLP(total))}</text>
    </svg>
    ${leyenda}
  </div>`;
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
