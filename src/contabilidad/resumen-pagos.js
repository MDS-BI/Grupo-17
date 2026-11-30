import { formatearCLP, sumarCentavos } from './dinero.js';
import { compararFechas, fechaHoyISO } from './fechas.js';

function estadoPersistido(pago) {
  return String(pago?.estado ?? pago?.status ?? 'pendiente').trim().toLowerCase();
}

function vencimientoPago(pago) {
  return pago?.vencimiento ?? pago?.fechaVencimiento ?? pago?.dueDate ?? null;
}

function montoPago(pago) {
  const monto = pago?.monto ?? pago?.amount ?? 0;
  return Number.isInteger(monto) ? monto : 0;
}

export function calcularEstadoPago(pago, fechaActual = fechaHoyISO()) {
  const estado = estadoPersistido(pago);
  if (estado === 'anulado') return 'anulado';
  if (estado === 'pagado') return 'pagado';
  const vencimiento = vencimientoPago(pago);
  if (vencimiento && compararFechas(vencimiento, fechaActual) < 0) return 'vencido';
  return 'pendiente';
}

export function resumirPagos(pagos = [], fechaActual = fechaHoyISO()) {
  const resumen = {
    pendiente: { cantidad: 0, totalCentavos: 0 },
    pagado: { cantidad: 0, totalCentavos: 0 },
    vencido: { cantidad: 0, totalCentavos: 0 }
  };
  const montos = { pendiente: [], pagado: [], vencido: [] };

  for (const pago of pagos || []) {
    const estado = calcularEstadoPago(pago, fechaActual);
    if (estado === 'anulado') continue;
    resumen[estado].cantidad += 1;
    montos[estado].push(montoPago(pago));
  }
  for (const estado of Object.keys(resumen)) {
    resumen[estado].totalCentavos = sumarCentavos(montos[estado]);
  }
  return resumen;
}

export function filtrarPagosEstado(pagos = [], filtro = 'todos', fechaActual = fechaHoyISO()) {
  const estadoFiltro = String(filtro ?? 'todos').trim().toLowerCase();
  if (!estadoFiltro || estadoFiltro === 'todos' || estadoFiltro === 'todas') return [...(pagos || [])];
  return (pagos || []).filter((pago) => calcularEstadoPago(pago, fechaActual) === estadoFiltro);
}

export function formatearResumen(resumen = {}) {
  return Object.fromEntries(['pendiente', 'pagado', 'vencido'].map((estado) => [
    estado,
    {
      cantidad: resumen?.[estado]?.cantidad ?? 0,
      total: formatearCLP(resumen?.[estado]?.totalCentavos ?? 0)
    }
  ]));
}
