import { formatearFecha } from '../contabilidad/fechas.js';
import {
  calcularResumen,
  distribucionGastos,
  obtenerMovimientos,
  serieResultado,
  seriesIngresosGastos
} from '../contabilidad/reportes.js';
import { crearGraficaBarras, crearGraficaDona, crearGraficaLinea, obtenerPeriodoInicialResumen } from './dashboard.js';
import { escapeHtml, formatearMonto, renderizarOpciones } from './utiles.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function identificadorPeriodo(periodo) {
  return periodo?.id ?? periodo?.periodoId ?? periodo?.period_id ?? null;
}

function etiquetaPeriodo(periodo) {
  return String(periodo?.nombre ?? periodo?.periodo ?? periodo?.etiqueta ?? identificadorPeriodo(periodo) ?? '');
}

function estadoVacio(mensaje) {
  return `<p class="estado-vacio" role="status">${escapeHtml(mensaje)}</p>`;
}

export function renderizarSelectorPeriodo(periodos = [], seleccionado = null) {
  const disponibles = lista(periodos);
  if (disponibles.length === 0) return estadoVacio('No hay periodos disponibles.');
  const opciones = [{ valor: '', etiqueta: 'Seleccione un periodo' }, ...disponibles.map((periodo) => ({
    valor: identificadorPeriodo(periodo) ?? '',
    etiqueta: etiquetaPeriodo(periodo)
  }))];
  return `<div class="selector-periodo" data-selector-periodo>
    <label for="selector-periodo-resumen">Periodo contable</label>
    <select id="selector-periodo-resumen" data-campo="periodo" data-accion="cambiar-periodo" aria-label="Seleccionar periodo contable">
      ${renderizarOpciones(opciones, identificadorPeriodo(seleccionado) ?? '')}
    </select>
  </div>`;
}

function filasResumen(datos) {
  if (Array.isArray(datos)) return datos;
  if (Array.isArray(datos?.gastosPorCuenta)) return datos.gastosPorCuenta;
  if (Array.isArray(datos?.cuentas)) return datos.cuentas;
  if (Array.isArray(datos?.filas)) return datos.filas;
  return [];
}

export function renderizarTablaResumen(datos) {
  const filas = filasResumen(datos);
  if (filas.length === 0) return estadoVacio('No hay gastos para el periodo seleccionado.');
  const cuerpo = filas.map((fila) => {
    const codigo = String(fila?.codigo ?? '');
    const nombre = String(fila?.nombre ?? fila?.nombreCuenta ?? '');
    const monto = Number(fila?.montoCentavos ?? fila?.gastoCentavos ?? fila?.saldoCentavos ?? 0);
    const porcentaje = fila?.porcentaje === undefined ? '' : `${String(fila.porcentaje)} %`;
    return `<tr><td>${escapeHtml(codigo)}</td><td>${escapeHtml(nombre)}</td><td class="importe">${escapeHtml(formatearMonto(monto))}</td><td>${escapeHtml(porcentaje)}</td></tr>`;
  }).join('');
  return `<div class="tabla-contenedor"><table class="tabla-datos"><caption>Gastos por cuenta del periodo seleccionado</caption>
    <thead><tr><th scope="col">Código</th><th scope="col">Cuenta</th><th scope="col">Importe (CLP)</th><th scope="col">Porcentaje</th></tr></thead>
    <tbody>${cuerpo}</tbody>
  </table></div>`;
}

function renderizarTablaMovimientos(movimientos) {
  if (movimientos.length === 0) return estadoVacio('Sin movimientos aprobados para el periodo seleccionado.');
  const cuerpo = movimientos.map((movimiento) => `<tr>
    <td>${escapeHtml(formatearFecha(movimiento.fecha))}</td>
    <td>${escapeHtml(movimiento.numeroAsiento ?? '')}</td>
    <td>${escapeHtml(movimiento.concepto ?? '')}</td>
    <td>${escapeHtml(movimiento.cuenta ?? '')}</td>
    <td class="importe">${escapeHtml(formatearMonto(movimiento.debe ?? 0))}</td>
    <td class="importe">${escapeHtml(formatearMonto(movimiento.haber ?? 0))}</td>
  </tr>`).join('');
  return `<div class="tabla-contenedor"><table class="tabla-datos"><caption>Movimientos del periodo seleccionado</caption>
    <thead><tr><th scope="col">Fecha</th><th scope="col">Número</th><th scope="col">Concepto</th><th scope="col">Cuenta</th><th scope="col">Debe (CLP)</th><th scope="col">Haber (CLP)</th></tr></thead>
    <tbody>${cuerpo}</tbody>
  </table></div>`;
}

function renderizarTarjetas(resumen) {
  const tarjetas = [
    ['Ingresos', formatearMonto(resumen.ingresosCentavos ?? 0)],
    ['Gastos', formatearMonto(resumen.gastosCentavos ?? 0)],
    ['Resultado financiero', formatearMonto(resumen.resultadoCentavos ?? 0)]
  ];
  return `<div class="tarjetas-resumen">${tarjetas.map(([etiqueta, valor]) => `
    <article class="tarjeta-resumen"><span>${escapeHtml(etiqueta)}</span><strong>${escapeHtml(valor)}</strong></article>
  `).join('')}</div>`;
}

export function renderizarResumenFinanciero(contexto = {}) {
  const periodos = lista(contexto.periodos);
  const cuentas = lista(contexto.cuentas);
  const asientos = lista(contexto.asientos);
  const pagos = lista(contexto.pagos);
  const lineas = lista(contexto.lineas);
  const seleccionado = contexto.periodoSeleccionado ?? obtenerPeriodoInicialResumen(periodos);
  const periodoId = identificadorPeriodo(seleccionado);
  const seleccion = seleccionado ? [seleccionado] : [];
  const resumen = calcularResumen(seleccion, cuentas, asientos, pagos, periodoId);
  const gastos = distribucionGastos(cuentas, asientos, periodoId);
  const movimientos = obtenerMovimientos(asientos, lineas, cuentas, periodoId);
  const etiqueta = etiquetaPeriodo(seleccionado);
  const barras = crearGraficaBarras(seriesIngresosGastos(seleccion, cuentas, asientos, periodoId));
  const dona = crearGraficaDona(gastos.map((item) => ({ ...item, etiqueta })));
  const tendencia = crearGraficaLinea(serieResultado(periodos, cuentas, asientos).slice(-5));
  return `<section class="vista-resumen" data-vista="resumen" aria-labelledby="titulo-resumen">
    <header class="cabecera-vista"><h1 id="titulo-resumen">Resumen financiero</h1><p>Indicadores del periodo seleccionado.</p></header>
    ${renderizarSelectorPeriodo(periodos, seleccionado)}
    ${renderizarTarjetas(resumen)}
    <div class="graficas-resumen">
      <figure class="grafica-contenedor"><figcaption>Ingresos y gastos del periodo seleccionado</figcaption>${barras}</figure>
      <figure class="grafica-contenedor"><figcaption>Tendencia del resultado</figcaption>${tendencia}</figure>
      <figure class="grafica-contenedor"><figcaption>Distribución de gastos por cuenta</figcaption>${dona}</figure>
    </div>
    ${renderizarTablaResumen(gastos)}
    ${renderizarTablaMovimientos(movimientos)}
  </section>`;
}
