import { formatearCLP } from './dinero.js';
import {
  compararFechas, esFechaISO, fechaHoyISO, finSemanaDomingo,
  formatearFecha, sumarDias
} from './fechas.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function esBisiesto(anio) {
  return anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0);
}

function aDias(iso) {
  const [anio, mes, dia] = iso.split('-').map(Number);
  const diasPorMes = [31, esBisiesto(anio) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const mesesAnteriores = diasPorMes.slice(0, mes - 1).reduce((total, cantidad) => total + cantidad, 0);
  const anosAnteriores = anio - 1;
  return anosAnteriores * 365 + Math.floor(anosAnteriores / 4)
    - Math.floor(anosAnteriores / 100) + Math.floor(anosAnteriores / 400)
    + mesesAnteriores + dia;
}

function diasEntre(desde, hasta) {
  return aDias(hasta) - aDias(desde);
}

function plural(cantidad, singular, pluralTexto) {
  return cantidad === 1 ? singular : pluralTexto;
}

export function obtenerAlertasVencimientos(pagos = [], fechaActual = fechaHoyISO()) {
  if (!esFechaISO(fechaActual)) return [];
  const finSemana = finSemanaDomingo(fechaActual);
  const limiteProximo = sumarDias(fechaActual, 30);
  const alertas = [];

  (pagos || []).forEach((pago) => {
    const estado = texto(pago?.status ?? pago?.estado) || 'pendiente';
    if (estado !== 'pendiente') return;
    const vencimiento = pago?.fechaVencimiento ?? pago?.vencimiento ?? null;
    if (!esFechaISO(vencimiento)) return;
    const dias = diasEntre(fechaActual, vencimiento);
    let nivel = null;
    let mensaje = '';

    if (compararFechas(vencimiento, fechaActual) < 0) {
      nivel = 'vencido';
      const atraso = Math.abs(dias);
      mensaje = `El pago o cobro ${texto(pago.numero)} está vencido hace ${atraso} ${plural(atraso, 'día', 'días')} por ${formatearCLP(pago.amount ?? 0)}.`;
    } else if (compararFechas(vencimiento, finSemana) <= 0) {
      nivel = 'estaSemana';
      mensaje = `El pago o cobro ${texto(pago.numero)} vence esta semana, el ${formatearFecha(vencimiento)}, por ${formatearCLP(pago.amount ?? 0)}.`;
    } else if (compararFechas(vencimiento, limiteProximo) <= 0) {
      nivel = 'proximo';
      mensaje = `El pago o cobro ${texto(pago.numero)} vence en ${dias} ${plural(dias, 'día', 'días')}, el ${formatearFecha(vencimiento)}, por ${formatearCLP(pago.amount ?? 0)}.`;
    }

    if (nivel) alertas.push({ pago, nivel, dias, mensaje });
  });

  return alertas.sort((primera, segunda) => compararFechas(
    primera.pago?.fechaVencimiento ?? primera.pago?.vencimiento,
    segunda.pago?.fechaVencimiento ?? segunda.pago?.vencimiento
  ));
}
