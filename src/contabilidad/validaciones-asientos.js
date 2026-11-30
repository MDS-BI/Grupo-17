import { aCentavos, sumarCentavos } from './dinero.js';
import { compararFechas, esFechaValida, fechaHoyISO } from './fechas.js';
import { MENSAJE_PERIODO_CERRADO, periodoPorFecha, validarEscrituraPeriodo } from './validaciones-periodos.js';

const ESTADOS_ASIENTO = ['borrador', 'aprobado', 'anulado', 'cancelado'];

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavos(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  try {
    return aCentavos(valor);
  } catch {
    return null;
  }
}

function identificador(registro) {
  return registro?.id ?? registro?.periodoId ?? registro?.period_id ?? null;
}

function cuentaIdLinea(linea) {
  return linea?.cuentaId ?? linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta ?? linea?.accountId ?? null;
}

function buscarCuenta(cuentas, referencia) {
  if (referencia === null || referencia === undefined || referencia === '') return null;
  return (cuentas || []).find((cuenta) => (
    cuenta?.id === referencia
    || cuenta?.codigo === texto(referencia)
    || cuenta?.numero === texto(referencia)
    || cuenta?.code === referencia
  )) ?? null;
}

function esHoja(cuenta, cuentas) {
  if (!cuenta) return false;
  if (cuenta.esHoja === false || cuenta.isLeaf === false || cuenta.hoja === false) return false;
  return !(cuentas || []).some((otra) => (
    (otra?.parent_id ?? otra?.padreId ?? otra?.parentId) === cuenta.id
  ));
}

function estaActiva(cuenta) {
  if (!cuenta) return false;
  if (cuenta.activo === false || cuenta.activa === false) return false;
  const estado = texto(cuenta.status ?? cuenta.estado) || 'activo';
  return estado === 'activo' || estado === 'activa';
}

function estadoPeriodo(periodo) {
  return texto(periodo?.status ?? periodo?.estado) || 'abierto';
}

function fechaInicio(periodo) {
  return periodo?.startDate ?? periodo?.fechaInicio ?? periodo?.fechaInicial ?? null;
}

function fechaFin(periodo) {
  return periodo?.endDate ?? periodo?.fechaFin ?? periodo?.fechaFinal ?? null;
}

function contieneFecha(periodo, fecha) {
  const inicio = fechaInicio(periodo);
  const fin = fechaFin(periodo);
  return esFechaValida(inicio)
    && esFechaValida(fin)
    && compararFechas(fecha, inicio) >= 0
    && compararFechas(fecha, fin) <= 0;
}

export function validarLinea(linea = {}, cuentas = []) {
  const errores = {};
  const cuenta = buscarCuenta(cuentas, cuentaIdLinea(linea));
  const debe = centavos(linea?.debe ?? linea?.debit ?? linea?.debito ?? 0);
  const haber = centavos(linea?.haber ?? linea?.credit ?? linea?.credito ?? 0);

  if (!cuenta) errores.cuenta = 'La línea debe referenciar una cuenta existente.';
  else if (!esHoja(cuenta, cuentas) || !estaActiva(cuenta)) {
    errores.cuenta = 'Todas las líneas deben referenciar cuentas hoja activas y existentes.';
  }
  if (debe === null || debe < 0) errores.debe = 'El débito debe ser un importe entero no negativo.';
  if (haber === null || haber < 0) errores.haber = 'El crédito debe ser un importe entero no negativo.';
  if (debe !== null && haber !== null && (debe > 0) === (haber > 0)) {
    errores.importes = 'Cada línea debe registrar débito o crédito, nunca ambos ni ninguno.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarPeriodoAbierto(fecha, periodos = [], fechaOriginal = null) {
  if (!esFechaValida(fecha)) return false;
  const periodo = periodoPorFecha(fecha, periodos);
  if (!periodo || estadoPeriodo(periodo) !== 'abierto') return false;
  if (fechaOriginal && esFechaValida(fechaOriginal)) {
    const periodoOriginal = periodoPorFecha(fechaOriginal, periodos);
    if (!periodoOriginal || estadoPeriodo(periodoOriginal) !== 'abierto') return false;
  }
  return validarEscrituraPeriodo(fechaOriginal, fecha, periodos).valido;
}

export function validarAsiento(
  datos = {},
  lineas = [],
  cuentas = [],
  periodos = [],
  fechaActual = fechaHoyISO()
) {
  const errores = {};
  const fecha = datos.fecha ?? datos.date ?? null;
  const fechaOriginal = datos.fechaOriginal ?? datos.fecha_original ?? null;
  const periodoId = datos.periodoId ?? datos.period_id ?? datos.periodo ?? null;
  const concepto = texto(datos.concepto ?? datos.concept ?? datos.glosa ?? datos.descripcion);
  const serie = texto(datos.serie ?? datos.series);
  const folio = datos.folio;
  const estado = texto(datos.estado ?? datos.status) || 'borrador';

  if (!concepto) errores.concepto = 'La glosa del asiento es obligatoria.';
  if (folio !== undefined && folio !== null && (!Number.isInteger(Number(folio)) || Number(folio) <= 0)) {
    errores.folio = 'El folio debe ser un entero positivo.';
  }
  if (serie && !/^[A-Za-z]{1,6}$/.test(serie)) errores.serie = 'La serie del asiento no es válida.';
  if (!ESTADOS_ASIENTO.includes(estado)) errores.estado = 'El estado del asiento no es válido.';

  if (!esFechaValida(fecha)) {
    errores.fecha = 'La fecha del asiento no es válida.';
  } else {
    if (esFechaValida(fechaActual) && compararFechas(fecha, fechaActual) > 0) {
      errores.fecha = 'No se pueden registrar asientos con fecha futura.';
    }
    const periodo = periodoId
      ? (periodos || []).find((item) => identificador(item) === periodoId)
      : periodoPorFecha(fecha, periodos);
    if (!periodo) {
      errores.periodo = 'El asiento debe pertenecer a un periodo existente.';
    } else if (estadoPeriodo(periodo) === 'cerrado' || !contieneFecha(periodo, fecha)) {
      errores.periodo = estadoPeriodo(periodo) === 'cerrado'
        ? MENSAJE_PERIODO_CERRADO
        : 'La fecha debe caer dentro de un periodo abierto.';
    }
    if (!validarEscrituraPeriodo(fechaOriginal, fecha, periodos).valido) {
      errores.periodo = MENSAJE_PERIODO_CERRADO;
    } else if (fechaOriginal && !validarPeriodoAbierto(fecha, periodos, fechaOriginal)) {
      errores.periodo = 'La fecha original y la nueva fecha deben pertenecer a periodos abiertos.';
    }
  }

  const listaLineas = Array.isArray(lineas) ? lineas : [];
  if (listaLineas.length < 2) errores.lineas = 'El asiento debe tener al menos dos líneas.';

  const importesDebe = [];
  const importesHaber = [];
  let lineasInvalidas = false;
  let cuentasInvalidas = false;

  for (const linea of listaLineas) {
    const resultadoLinea = validarLinea(linea, cuentas);
    if (!resultadoLinea.valido) {
      if (resultadoLinea.errores.cuenta) cuentasInvalidas = true;
      else lineasInvalidas = true;
    }
    importesDebe.push(centavos(linea?.debe ?? linea?.debit ?? linea?.debito ?? 0) ?? 0);
    importesHaber.push(centavos(linea?.haber ?? linea?.credit ?? linea?.credito ?? 0) ?? 0);
  }

  const totalDebit = sumarCentavos(importesDebe);
  const totalCredit = sumarCentavos(importesHaber);
  if (lineasInvalidas) errores.lineas = 'Cada línea debe registrar débito o crédito, nunca ambos ni ninguno.';
  if (cuentasInvalidas) errores.cuentas = 'Todas las líneas deben referenciar cuentas hoja activas y existentes.';
  if (totalDebit <= 0 || totalDebit !== totalCredit) {
    errores.totales = 'Los débitos y créditos deben ser iguales y mayores que cero.';
  }

  return {
    valido: Object.keys(errores).length === 0,
    errores,
    totalDebit,
    totalCredit,
    totalDebe: totalDebit,
    totalHaber: totalCredit
  };
}
