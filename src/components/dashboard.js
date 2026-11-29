import { calcularGastosPorCuenta, calcularResumen, asientosAprobadosDelPeriodo } from '../contabilidad/reportes.js';
import { formatearCLP } from '../contabilidad/dinero.js';
import { fechaHoyISO, formatearFecha } from '../contabilidad/fechas.js';
import { formatearResumen, resumirPagos } from '../contabilidad/resumen-pagos.js';
import { alertasDeVencimientos, formatearAlerta, resumirAlertas } from '../contabilidad/alertas-vencimientos.js';
import { puedeVerAlertas } from '../contabilidad/permisos.js';
import { renderizarPanelInicio } from './panel-por-rol.js';
import {
  crearGraficaBarras,
  crearGraficaDona,
  crearGraficaLinea,
  mostrarEstadoVacio,
  obtenerPuntosResumen
} from './analisis-financiero.js';

export { crearGraficaBarras, crearGraficaLinea, crearGraficaDona, mostrarEstadoVacio } from './analisis-financiero.js';

function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function arreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

function centavos(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.trunc(numero) : 0;
}

function crearElemento(etiqueta, atributos = {}, contenido = '') {
  const doc = documentoActivo();
  if (!doc) return null;
  const nodo = doc.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, String(valor));
  }
  if (contenido !== '') nodo.textContent = texto(contenido);
  return nodo;
}

function emitir(doc, nombre, detalle) {
  if (!doc) return;
  const Constructor = typeof CustomEvent === 'function' ? CustomEvent : doc.defaultView?.CustomEvent;
  if (typeof Constructor !== 'function') return;
  doc.dispatchEvent(new Constructor(nombre, { detail: detalle, bubbles: true }));
}

function renderizarSelectorPeriodo(doc, periodos, periodoSeleccionado) {
  const selector = doc.querySelector('#resumen-periodo');
  if (!selector) return;
  selector.replaceChildren();
  for (const periodo of periodos) {
    const opcion = crearElemento('option', { value: periodo?.id ?? '' }, periodo?.nombre ?? texto(periodo?.id));
    selector.appendChild(opcion);
  }
  if (periodoSeleccionado !== '') selector.value = texto(periodoSeleccionado);
  if (selector.dataset.periodoConfigurado === 'true') return;
  selector.dataset.periodoConfigurado = 'true';
  selector.addEventListener('change', () => {
    emitir(doc, 'contabilidad:periodo-cambiado', { periodoId: selector.value });
  });
}

function actualizarIndicadores(doc, resumen) {
  const ingresos = centavos(resumen?.ingresosCentavos ?? resumen?.ingresos);
  const gastos = centavos(resumen?.gastosCentavos ?? resumen?.gastos);
  const resultado = centavos(resumen?.resultadoCentavos ?? resumen?.resultado);
  const destinos = [
    ['#resumen-total-ingresos', ingresos],
    ['#resumen-total-gastos', gastos],
    ['#resumen-resultado', resultado]
  ];
  for (const [selector, valor] of destinos) {
    const indicador = doc.querySelector(selector);
    if (indicador) indicador.textContent = formatearCLP(valor);
  }
}

function gastosDelContexto(contexto) {
  if (Array.isArray(contexto?.gastosPorCuenta) && contexto.gastosPorCuenta.length > 0) return contexto.gastosPorCuenta;
  const cuentas = arreglo(contexto?.cuentas);
  if (cuentas.length === 0) return [];
  const asientos = arreglo(contexto?.asientos);
  const seleccionados = contexto?.periodoSeleccionado
    ? asientosAprobadosDelPeriodo(contexto.periodoSeleccionado, asientos)
    : asientos;
  return calcularGastosPorCuenta(cuentas, seleccionados);
}

function totalGastos(gastos) {
  return gastos.reduce((total, gasto) => total + centavos(gasto?.gastoCentavos ?? gasto?.montoCentavos ?? gasto?.monto), 0);
}

function montarGrafica(contenedor, svg, mensaje) {
  if (!contenedor) return;
  if (svg) contenedor.replaceChildren(svg);
  else mostrarEstadoVacio(contenedor, mensaje);
}

function montarGraficas(vista, puntos, gastos) {
  const sinMovimientos = 'No hay datos de movimientos aprobados para mostrar.';
  const sinGastos = 'No hay gastos registrados en el periodo seleccionado.';
  montarGrafica(vista?.querySelector('[data-grafica="ingresos-gastos"]'), crearGraficaBarras(puntos), sinMovimientos);
  montarGrafica(vista?.querySelector('[data-grafica="resultado"]'), crearGraficaLinea(puntos), sinMovimientos);
  montarGrafica(vista?.querySelector('[data-grafica="gastos-cuenta"]'), crearGraficaDona(gastos), sinGastos);
  const total = vista?.querySelector('.chart-donut-total');
  if (total) total.textContent = `Total de gastos: ${formatearCLP(totalGastos(gastos))}`;
}

function montarTablaGastos(vista, gastos) {
  const cuerpo = vista?.querySelector('.tarjeta-dona tbody') || vista?.querySelector('.tabla-datos tbody');
  if (!cuerpo) return;
  cuerpo.replaceChildren();
  if (gastos.length === 0) {
    const celda = crearElemento('td', { colspan: 3 }, 'No hay gastos registrados en el periodo seleccionado.');
    const fila = crearElemento('tr');
    if (fila && celda) {
      celda.setAttribute('role', 'status');
      fila.appendChild(celda);
      cuerpo.appendChild(fila);
    }
    return;
  }
  for (const gasto of gastos) {
    const valor = centavos(gasto?.gastoCentavos ?? gasto?.montoCentavos ?? gasto?.monto);
    const nombre = texto(gasto?.nombre) === '' ? texto(gasto?.codigo) : `${texto(gasto?.codigo)} ${texto(gasto?.nombre)}`.trim();
    const porcentaje = Number(gasto?.porcentaje ?? 0);
    const fila = crearElemento('tr');
    if (!fila) continue;
    fila.append(
      crearElemento('td', {}, nombre),
      crearElemento('td', { class: 'numero', 'data-valor-centavos': valor }, formatearCLP(valor)),
      crearElemento('td', { class: 'numero' }, `${porcentaje.toFixed(1).replace('.', ',')}%`)
    );
    cuerpo.appendChild(fila);
  }
}

function montarResumenPagos(vista, pagos, fechaActual) {
  const contenedor = vista?.querySelector('[data-resumen-pagos] .rejilla-resumen-pagos');
  if (!contenedor) return;
  contenedor.replaceChildren();
  const resumen = formatearResumen(resumirPagos(pagos, fechaActual));
  const etiquetas = { pendiente: 'Pendientes', pagado: 'Pagados', vencido: 'Vencidos' };
  for (const estado of ['pendiente', 'pagado', 'vencido']) {
    const grupo = resumen[estado];
    const tarjeta = crearElemento('article', { class: 'tarjeta indicador', 'data-estado-pago': estado });
    if (!tarjeta) continue;
    tarjeta.append(
      crearElemento('p', { class: 'etiqueta-indicador' }, etiquetas[estado]),
      crearElemento('p', { class: 'valor-indicador' }, String(grupo.cantidad)),
      crearElemento('p', { class: 'detalle-indicador' }, grupo.total)
    );
    contenedor.appendChild(tarjeta);
  }
  if (pagos.length === 0) {
    const aviso = crearElemento('p', { class: 'estado-vista', role: 'status' }, 'No hay pagos ni cobros registrados.');
    contenedor.appendChild(aviso);
  }
}

function textoDetalles(grupo) {
  if (!grupo || grupo.cantidad === 0) return '';
  const detalles = arreglo(grupo.detalles).map((detalle) => {
    const entidad = texto(detalle.entidad) === '' ? ' tercero' : ` ${texto(detalle.entidad)}`;
    const fecha = formatearFecha(detalle.fechaVencimiento) || texto(detalle.fechaVencimiento);
    return `${entidad.trim()}: ${formatearCLP(detalle.montoCentavos)} con vencimiento el ${fecha}`;
  });
  const adicionales = grupo.adicionales > 0 ? ` y ${grupo.adicionales} más.` : '.';
  return `${formatearAlerta(grupo)} ${detalles.join(' · ')}${adicionales}`;
}

function montarAlertas(vista, sesion, pagos, fechaActual, contexto) {
  const caja = vista?.querySelector('[data-alertas-tesorero]');
  if (!caja) return;
  const vencidos = vista.querySelector('[data-alerta-vencidos]');
  const semanales = vista.querySelector('[data-alerta-semanal]');
  const sinAlertas = vista.querySelector('[data-sin-alertas]');
  const permitido = puedeVerAlertas(sesion);
  caja.hidden = !permitido;
  if (!permitido) {
    for (const aviso of [vencidos, semanales, sinAlertas]) if (aviso) aviso.hidden = true;
    return;
  }
  const alertas = Array.isArray(contexto?.alertas) ? contexto.alertas : alertasDeVencimientos(pagos, fechaActual);
  const grupos = resumirAlertas(alertas);
  const textoVencidos = textoDetalles(grupos.vencidos);
  const textoSemanales = textoDetalles(grupos.venceEstaSemana);
  if (vencidos) {
    vencidos.textContent = textoVencidos;
    vencidos.hidden = textoVencidos === '';
  }
  if (semanales) {
    semanales.textContent = textoSemanales;
    semanales.hidden = textoSemanales === '';
  }
  if (sinAlertas) sinAlertas.hidden = textoVencidos !== '' || textoSemanales !== '';
}

export function renderDashboard(contexto = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const periodos = arreglo(contexto.periodos);
  const cuentas = arreglo(contexto.cuentas);
  const asientos = arreglo(contexto.asientos);
  const pagos = arreglo(contexto.pagos);
  const resumen = contexto.resumen && typeof contexto.resumen === 'object'
    ? contexto.resumen
    : calcularResumen(periodos, cuentas, asientos, pagos);
  const puntos = obtenerPuntosResumen(resumen);
  const gastos = gastosDelContexto(contexto);
  const periodoSeleccionado = texto(contexto.periodoSeleccionado ?? resumen.periodoSeleccionado ?? periodos[0]?.id);
  const fechaActual = contexto.fechaActual ?? fechaHoyISO();
  const vista = doc.querySelector('[data-vista="resumen"]') || doc;
  renderizarSelectorPeriodo(doc, periodos, periodoSeleccionado);
  actualizarIndicadores(doc, resumen);
  montarGraficas(vista, puntos, gastos);
  montarTablaGastos(vista, gastos);
  montarResumenPagos(vista, pagos, fechaActual);
  montarAlertas(vista, contexto.sesion, pagos, fechaActual, contexto);
  renderizarPanelInicio(contexto.sesion, {
    ...contexto,
    resumen,
    puntos,
    gastosPorCuenta: gastos,
    periodoSeleccionado
  });
  return doc.querySelector('.contenido-principal') || vista;
}
