import { compararFechas, fechaHoyISO, formatearFechaCorta, validarFechaISO } from './fechas.js';
import { formatearCLP, sumarCentavos } from './dinero.js';
import { calcularEstadoPago } from './pagos.js';
import { fechaVencimientoDe, montoCentavosDe } from './validaciones-pagos.js';

const MILISEGUNDOS_POR_DIA = 86400000;

function texto(valor) {
  return String(valor ?? '').trim();
}

function diasEntre(desde, hasta) {
  if (!validarFechaISO(desde) || !validarFechaISO(hasta)) return 0;
  const inicio = Date.parse(`${desde}T00:00:00.000Z`);
  const fin = Date.parse(`${hasta}T00:00:00.000Z`);
  return Math.round((fin - inicio) / MILISEGUNDOS_POR_DIA);
}

export function semanaReferencia(fechaActual = fechaHoyISO()) {
  const referencia = fechaHoyISO(fechaActual);
  if (!validarFechaISO(referencia)) return { inicioLunes: '', finDomingo: '' };
  const fecha = new Date(`${referencia}T00:00:00.000Z`);
  const diasDesdeLunes = (fecha.getUTCDay() + 6) % 7;
  const inicio = new Date(fecha.getTime() - diasDesdeLunes * MILISEGUNDOS_POR_DIA);
  const fin = new Date(inicio.getTime() + 6 * MILISEGUNDOS_POR_DIA);
  return { inicioLunes: inicio.toISOString().slice(0, 10), finDomingo: fin.toISOString().slice(0, 10) };
}

export function alertasDeVencimientos(pagos = [], fechaActual = fechaHoyISO(), fechaReferencia) {
  const referencia = fechaHoyISO(Array.isArray(fechaActual) ? fechaReferencia : fechaActual);
  const finDomingo = semanaReferencia(referencia).finDomingo;
  const alertas = [];

  for (const pago of Array.isArray(pagos) ? pagos : []) {
    const estado = calcularEstadoPago(pago, referencia);
    if (estado !== 'pendiente' && estado !== 'vencido') continue;
    const vencimiento = fechaVencimientoDe(pago);
    if (!validarFechaISO(vencimiento)) continue;
    const vencido = compararFechas(vencimiento, referencia) < 0;
    if (!vencido && compararFechas(vencimiento, finDomingo) > 0) continue;
    const monto = montoCentavosDe(pago);
    alertas.push({
      id: `alerta-${texto(pago?.id) || alertas.length + 1}`,
      pagoId: texto(pago?.id),
      numero: texto(pago?.numero),
      tipo: texto(pago?.tipo),
      entidadNombre: texto(pago?.entidadNombre),
      vencimiento,
      monto,
      montoCentavos: monto,
      estado: vencido ? 'vencido' : 'pendiente',
      categoria: vencido ? 'vencido' : 'venceEstaSemana',
      dias: diasEntre(referencia, vencimiento)
    });
  }

  alertas.sort((primero, segundo) => {
    const categoriaA = primero.categoria === 'vencido' ? 0 : 1;
    const categoriaB = segundo.categoria === 'vencido' ? 0 : 1;
    return categoriaA - categoriaB || compararFechas(primero.vencimiento, segundo.vencimiento);
  });

  const vencidos = alertas.filter((alerta) => alerta.categoria === 'vencido');
  const venceEstaSemana = alertas.filter((alerta) => alerta.categoria === 'venceEstaSemana');
  Object.defineProperties(alertas, {
    vencidos: { value: vencidos, enumerable: false },
    venceEstaSemana: { value: venceEstaSemana, enumerable: false },
    proximos: { value: venceEstaSemana, enumerable: false }
  });
  return alertas;
}

export function resumirAlertas(alertas = []) {
  const lista = Array.isArray(alertas) ? alertas : [];
  const agrupar = (categoria) => {
    const grupo = lista.filter((alerta) => alerta.categoria === categoria);
    return {
      categoria,
      cantidad: grupo.length,
      totalCentavos: sumarCentavos(grupo.map((alerta) => montoCentavosDe(alerta))),
      detalles: grupo.slice(0, 3).map((alerta) => ({
        pagoId: alerta.pagoId,
        entidad: alerta.entidadNombre,
        montoCentavos: montoCentavosDe(alerta),
        fechaVencimiento: alerta.vencimiento
      })),
      adicionales: Math.max(0, grupo.length - 3)
    };
  };
  return { vencidos: agrupar('vencido'), venceEstaSemana: agrupar('venceEstaSemana') };
}

export function formatearAlerta(alerta) {
  if (!alerta || typeof alerta !== 'object') return '';

  if (Number.isFinite(Number(alerta.cantidad)) && Array.isArray(alerta.detalles)) {
    const cantidad = Number(alerta.cantidad);
    const singular = cantidad === 1;
    const etiqueta = alerta.categoria === 'vencido'
      ? (singular ? 'pago vencido' : 'pagos vencidos')
      : (singular ? 'pago que vence esta semana' : 'pagos que vencen esta semana');
    return `${cantidad} ${etiqueta} por ${formatearCLP(alerta.totalCentavos ?? 0)}.`;
  }

  const numero = texto(alerta.numero) || 'Pago o cobro';
  const entidad = texto(alerta.entidadNombre) === '' ? '' : ` de ${texto(alerta.entidadNombre)}`;
  const fecha = formatearFechaCorta(alerta.vencimiento) || texto(alerta.vencimiento);
  const monto = formatearCLP(montoCentavosDe(alerta));
  const dias = Math.abs(Number(alerta.dias) || 0);
  const unidad = dias === 1 ? 'día' : 'días';
  if (alerta.categoria === 'vencido' || alerta.estado === 'vencido') {
    return `${numero}${entidad}: ${monto} vencido el ${fecha} (${dias} ${unidad} de atraso).`;
  }
  return `${numero}${entidad}: ${monto} vence el ${fecha} (en ${dias} ${unidad}).`;
}
