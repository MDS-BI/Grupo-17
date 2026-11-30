import { compararFechas, esFechaValida, fechaHoyISO } from './fechas.js';
import { MENSAJE_PERIODO_CERRADO, periodoPorFecha, validarEscrituraPeriodo } from './validaciones-periodos.js';

const TIPOS_PAGO = ['pago', 'cobro'];
const ESTADOS_PAGO = ['pendiente', 'pagado', 'anulado'];

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavos(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  const numero = Number(valor);
  if (Number.isInteger(numero) && texto(valor) !== '') return numero;
  return null;
}

function identificador(registro) {
  return registro?.id ?? null;
}

function estadoPeriodo(periodo) {
  return texto(periodo?.status ?? periodo?.estado) || 'abierto';
}

function contieneFecha(periodo, fecha) {
  const inicio = periodo?.startDate ?? periodo?.fechaInicio ?? periodo?.fechaInicial ?? null;
  const fin = periodo?.endDate ?? periodo?.fechaFin ?? periodo?.fechaFinal ?? null;
  return esFechaValida(inicio)
    && esFechaValida(fin)
    && compararFechas(fecha, inicio) >= 0
    && compararFechas(fecha, fin) <= 0;
}

export function validarPago(
  datos = {},
  entidades = [],
  periodos = [],
  asientos = [],
  fechaActual = fechaHoyISO()
) {
  const errores = {};
  const fecha = datos.fecha ?? datos.date ?? null;
  const fechaOriginal = datos.fechaOriginal ?? datos.fecha_original ?? null;
  const vencimiento = datos.vencimiento ?? datos.fechaVencimiento ?? datos.dueDate ?? null;
  const entidadId = datos.entidadId ?? datos.entity_id ?? datos.entidad_id ?? null;
  const tercero = texto(datos.tercero ?? datos.entityName ?? datos.nombreTercero);
  const monto = centavos(datos.monto ?? datos.amount);
  const tipo = texto(datos.tipo ?? datos.type) || 'pago';
  const estado = texto(datos.estado ?? datos.status) || 'pendiente';
  const periodoId = datos.periodoId ?? datos.period_id ?? datos.periodo ?? null;
  const asientoId = datos.asiento_id ?? datos.asientoId ?? datos.idAsiento ?? null;
  const folio = datos.folio;

  if (folio !== undefined && folio !== null && (!Number.isInteger(Number(folio)) || Number(folio) <= 0)) {
    errores.folio = 'El folio debe ser un entero positivo.';
  }
  if (!esFechaValida(fecha)) errores.fecha = 'La fecha del pago o cobro no es válida.';
  if (!esFechaValida(vencimiento)) {
    errores.vencimiento = 'La fecha de vencimiento no es válida.';
  } else if (esFechaValida(fecha) && compararFechas(vencimiento, fecha) < 0) {
    errores.vencimiento = 'La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro.';
  }
  if (monto === null || monto <= 0) errores.monto = 'El importe debe ser un entero positivo en centavos.';
  if (!TIPOS_PAGO.includes(tipo)) errores.tipo = 'El tipo de movimiento debe ser pago o cobro.';
  if (!ESTADOS_PAGO.includes(estado)) errores.estado = 'El estado del pago o cobro no es válido.';
  if (!esFechaValida(fechaActual)) errores.fechaActual = 'La fecha de referencia no es válida.';

  if (entidadId) {
    const existe = (entidades || []).some((entidad) => (
      entidad?.entity_id === entidadId
      || identificador(entidad) === entidadId
      || entidad?.id === entidadId
    ));
    if (!existe && (entidades || []).length > 0) errores.entidad = 'El tercero seleccionado no existe.';
  } else if (!tercero) {
    errores.entidad = 'El tercero es obligatorio.';
  }

  let periodo = null;
  if (periodoId) {
    periodo = (periodos || []).find((item) => (
      item?.id === periodoId || item?.periodoId === periodoId || item?.period_id === periodoId
    )) ?? null;
    if (!periodo) errores.periodo = 'El periodo seleccionado no existe.';
  } else if (esFechaValida(fecha)) {
    periodo = periodoPorFecha(fecha, periodos);
  }

  if (periodo) {
    if (estadoPeriodo(periodo) === 'cerrado') errores.periodo = MENSAJE_PERIODO_CERRADO;
    else if (esFechaValida(fecha) && !contieneFecha(periodo, fecha)) {
      errores.periodo = 'La fecha debe pertenecer a un periodo abierto.';
    }
  } else if (!errores.periodo && esFechaValida(fecha) && (periodos || []).length > 0) {
    errores.periodo = 'La fecha debe pertenecer a un periodo abierto.';
  }

  if (!validarEscrituraPeriodo(fechaOriginal, fecha, periodos).valido) {
    errores.periodo = MENSAJE_PERIODO_CERRADO;
  }

  if (asientoId !== null && asientoId !== '') {
    const asiento = (asientos || []).find((item) => (
      item?.id === asientoId
      || item?.numero === asientoId
      || item?.numeroAsiento === asientoId
    )) ?? null;
    if (!asiento && (asientos || []).length > 0) {
      errores.asiento = 'El asiento vinculado no existe.';
    } else if (asiento && asiento.pagoId && asiento.pagoId !== datos.id) {
      errores.asiento = 'El asiento ya está vinculado a otro pago o cobro.';
    }
  }

  return { valido: Object.keys(errores).length === 0, errores };
}
