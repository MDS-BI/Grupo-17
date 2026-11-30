import { formatearCLP, sumarCentavos } from './dinero.js';
import { compararFechas, esFechaValida, formatearFecha, fechaHoyISO } from './fechas.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function fechaVencimiento(pago) {
  return pago?.vencimiento ?? pago?.fechaVencimiento ?? pago?.dueDate ?? null;
}

function montoPago(pago) {
  const monto = pago?.monto ?? pago?.amount ?? 0;
  return Number.isInteger(monto) ? monto : 0;
}

function identificadorEntidad(entidad) {
  return entidad?.id ?? entidad?.entity_id ?? null;
}

function nombreEntidad(entidad) {
  return texto(entidad?.nombre ?? entidad?.name ?? entidad?.razonSocial);
}

export function semanaReferencia(fechaReferencia = fechaHoyISO()) {
  if (!esFechaValida(fechaReferencia)) return { inicioLunes: '', finDomingo: '' };
  const anio = Number(fechaReferencia.slice(0, 4));
  const mes = Number(fechaReferencia.slice(5, 7));
  const dia = Number(fechaReferencia.slice(8, 10));
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  const diaSemana = fecha.getUTCDay();
  const desplazamientoLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
  const lunes = new Date(fecha.getTime() + desplazamientoLunes * 86400000);
  const domingo = new Date(lunes.getTime() + 6 * 86400000);
  return {
    inicioLunes: lunes.toISOString().slice(0, 10),
    finDomingo: domingo.toISOString().slice(0, 10)
  };
}

export function clasificarAlertaPago(pago, fechaReferencia = fechaHoyISO()) {
  if (texto(pago?.estado ?? pago?.status) !== 'pendiente') return null;
  const vencimiento = fechaVencimiento(pago);
  if (!esFechaValida(vencimiento) || !esFechaValida(fechaReferencia)) return null;
  if (compararFechas(vencimiento, fechaReferencia) < 0) return 'vencidos';
  const semana = semanaReferencia(fechaReferencia);
  if (compararFechas(vencimiento, fechaReferencia) >= 0
    && compararFechas(vencimiento, semana.finDomingo) <= 0) return 'venceEstaSemana';
  return null;
}

function entidadDePago(pago, entidades) {
  const id = pago?.entidadId ?? pago?.entity_id ?? pago?.entidad_id ?? null;
  const entidad = id
    ? entidades.find((item) => identificadorEntidad(item) === id || item?.entity_id === id) ?? null
    : entidades.find((item) => nombreEntidad(item) && nombreEntidad(item) === texto(pago?.tercero)) ?? null;
  return nombreEntidad(entidad) || texto(pago?.tercero ?? pago?.entityName);
}

export function alertasDeVencimientos(pagos = [], entidades = [], fechaReferencia = fechaHoyISO()) {
  const agrupado = {
    vencidos: [],
    venceEstaSemana: []
  };

  for (const pago of pagos || []) {
    const categoria = clasificarAlertaPago(pago, fechaReferencia);
    if (categoria) agrupado[categoria].push(pago);
  }

  return Object.fromEntries(Object.entries(agrupado).map(([categoria, lista]) => {
    const ordenados = [...lista].sort((primero, segundo) => (
      compararFechas(fechaVencimiento(primero), fechaVencimiento(segundo))
    ));
    return [categoria, {
      categoria,
      cantidad: ordenados.length,
      totalCentavos: sumarCentavos(ordenados.map(montoPago)),
      detalles: ordenados.slice(0, 3).map((pago) => ({
        pagoId: pago?.id ?? null,
        entidad: entidadDePago(pago, entidades || []),
        montoCentavos: montoPago(pago),
        fechaVencimiento: fechaVencimiento(pago)
      })),
      adicionales: Math.max(0, ordenados.length - 3)
    }];
  }));
}

export function formatearAlerta(alerta = {}) {
  return {
    categoria: alerta.categoria ?? '',
    cantidad: alerta.cantidad ?? 0,
    total: formatearCLP(alerta.totalCentavos ?? 0),
    totalCentavos: alerta.totalCentavos ?? 0,
    detalles: (alerta.detalles ?? []).map((detalle) => ({
      ...detalle,
      monto: formatearCLP(detalle.montoCentavos ?? 0),
      fechaVencimientoVisible: formatearFecha(detalle.fechaVencimiento)
    })),
    adicionales: alerta.adicionales ?? 0
  };
}
