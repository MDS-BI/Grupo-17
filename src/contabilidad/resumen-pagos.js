import { sumarCentavos, formatearCLP } from './dinero.js';
import { compararFechas, fechaHoyISO } from './fechas.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function estadoVisible(pago, fechaActual) {
  const estado = texto(pago?.status ?? pago?.estado);
  if (estado === 'anulado') return 'anulado';
  if (estado === 'pagado') return 'pagado';
  const vencimiento = pago?.fechaVencimiento ?? pago?.vencimiento;
  if (vencimiento && compararFechas(vencimiento, fechaActual) < 0) return 'vencido';
  return 'pendiente';
}

function categoriaDe(pago) {
  return texto(pago?.categoria) || texto(pago?.tipo) || 'sinCategoria';
}

export function calcularResumenPagos(pagos = [], fechaActual = fechaHoyISO()) {
  const grupos = { pendiente: [], pagado: [], vencido: [] };
  let anulados = 0;

  (pagos || []).forEach((pago) => {
    const estado = estadoVisible(pago, fechaActual);
    if (estado === 'anulado') {
      anulados += 1;
      return;
    }
    grupos[estado].push(pago);
  });

  const resultado = {};
  Object.entries(grupos).forEach(([estado, lista]) => {
    const totalCentavos = sumarCentavos(lista.map((pago) => pago?.amount ?? 0));
    resultado[estado] = {
      cantidad: lista.length,
      totalCentavos,
      total: formatearCLP(totalCentavos)
    };
  });
  resultado.anulados = anulados;
  resultado.totalCentavos = sumarCentavos(Object.values(resultado)
    .filter((grupo) => grupo && typeof grupo === 'object' && 'totalCentavos' in grupo)
    .map((grupo) => grupo.totalCentavos));
  resultado.total = formatearCLP(resultado.totalCentavos);
  return resultado;
}

export function filtrarPagosPorRango(pagos = [], desde = null, hasta = null, fechaActual = fechaHoyISO()) {
  const referencia = fechaActual;
  return (pagos || []).filter((pago) => {
    const fecha = pago?.date ?? pago?.fecha ?? referencia;
    if (desde && compararFechas(fecha, desde) < 0) return false;
    if (hasta && compararFechas(fecha, hasta) > 0) return false;
    return true;
  });
}

export function agruparPagosPorCategoria(pagos = []) {
  const grupos = {};
  (pagos || []).forEach((pago) => {
    const categoria = categoriaDe(pago);
    if (!grupos[categoria]) grupos[categoria] = [];
    grupos[categoria].push(pago);
  });
  const resultado = {};
  Object.entries(grupos).forEach(([categoria, lista]) => {
    const totalCentavos = sumarCentavos(lista.map((pago) => pago?.amount ?? 0));
    resultado[categoria] = {
      cantidad: lista.length,
      totalCentavos,
      total: formatearCLP(totalCentavos),
      pagos: lista
    };
  });
  return resultado;
}
