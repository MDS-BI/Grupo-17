import { sumarCentavos } from './dinero.js';
import { compararFechas, fechaHoyISO, periodoContieneFecha, validarFechaISO } from './fechas.js';

export const MENSAJE_PERIODO_CERRADO = 'El periodo está cerrado y no permite registrar ni modificar movimientos.';

const TIPOS_ASIENTO = new Set(['apertura', 'ingreso', 'gasto', 'ajuste', 'cierre']);
const ESTADOS_ASIENTO = new Set(['borrador', 'aprobado', 'anulado']);

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function enteroCentavos(valor) {
  if (Number.isSafeInteger(valor)) return valor;
  if (typeof valor === 'string' && /^-?\d+$/.test(valor.trim())) return Number(valor.trim());
  return null;
}

function montosDeLinea(linea) {
  return {
    debe: enteroCentavos(linea?.debeCentavos ?? linea?.debe ?? 0),
    haber: enteroCentavos(linea?.haberCentavos ?? linea?.haber ?? 0)
  };
}

function periodicadCerrada(periodo, referencia) {
  if (periodo?.estado === 'cerrado' || periodo?.estado === 'cerrada') return true;
  if (!periodo?.estado && periodo?.cerradoEn && referencia) {
    return compararFechas(periodo.cerradoEn, referencia) <= 0;
  }
  return false;
}

export function validarPeriodoAsiento(periodoId, fecha, periodos, fechaActual = fechaHoyISO()) {
  const errores = {};
  const referencia = fechaHoyISO(fechaActual);
  const periodo = lista(periodos).find((entrada) => entrada?.id === periodoId);

  if (!periodo) {
    const periodoPorFecha = lista(periodos).find((entrada) => periodoContieneFecha(entrada, fecha));
    if (periodoPorFecha && periodicadCerrada(periodoPorFecha, referencia)) {
      errores.periodoId = MENSAJE_PERIODO_CERRADO;
    } else {
      errores.periodoId = 'El periodo seleccionado no existe.';
    }
    return errores;
  }

  if (periodicadCerrada(periodo, referencia)) errores.periodoId = MENSAJE_PERIODO_CERRADO;
  if (!periodoContieneFecha(periodo, fecha)) {
    errores.fecha = 'La fecha del asiento debe estar dentro del periodo seleccionado.';
  }
  return errores;
}

export function validarAsiento(asiento, cuentas, periodos, fechaActual = fechaHoyISO()) {
  if (!asiento || typeof asiento !== 'object' || Array.isArray(asiento)) {
    return { valido: false, errores: { asiento: 'El asiento no es válido.' } };
  }

  const errores = {};
  const cuentasValidas = lista(cuentas);
  const lineas = lista(asiento.lineas);

  if (!validarFechaISO(asiento.fecha)) errores.fecha = 'La fecha del asiento no es válida.';
  if (asiento.tipo !== undefined && !TIPOS_ASIENTO.has(asiento.tipo)) {
    errores.tipo = 'El tipo de asiento no es válido.';
  }
  if (asiento.estado !== undefined && !ESTADOS_ASIENTO.has(asiento.estado)) {
    errores.estado = 'El estado del asiento no es válido.';
  }

  Object.assign(errores, validarPeriodoAsiento(asiento.periodoId, asiento.fecha, periodos, fechaActual));

  if (lineas.length < 2) {
    errores.lineas = 'El asiento debe tener al menos dos líneas.';
  }

  const importes = lineas.map((linea) => montosDeLinea(linea));
  lineas.forEach((linea, indice) => {
    const { debe, haber } = importes[indice];
    const etiqueta = `La línea ${indice + 1}`;
    const cuenta = cuentasValidas.find((entrada) => entrada?.id === linea?.cuentaId);
    if (!cuenta || cuenta.activa === false) {
      errores[`cuenta${indice + 1}`] = `${etiqueta} no tiene una cuenta válida.`;
    }
    if (debe === null || haber === null) {
      errores[`importes${indice + 1}`] = `${etiqueta} debe expresar importes enteros en centavos.`;
      return;
    }
    if (debe < 0 || haber < 0) {
      errores[`importes${indice + 1}`] = `${etiqueta} no puede tener importes negativos.`;
    } else if (debe > 0 && haber > 0) {
      errores[`importes${indice + 1}`] = `${etiqueta} no puede tener debe y haber a la vez.`;
    } else if (debe === 0 && haber === 0) {
      errores[`importes${indice + 1}`] = `${etiqueta} debe tener un importe mayor a cero.`;
    }
  });

  const totalDebe = sumarCentavos(importes.map((monto) => monto.debe ?? 0));
  const totalHaber = sumarCentavos(importes.map((monto) => monto.haber ?? 0));
  if (totalDebe === 0) errores.cuadratura = 'El asiento debe tener importes mayores a cero.';
  else if (totalDebe !== totalHaber) errores.cuadratura = 'La suma del debe y del haber debe ser igual.';

  return { valido: Object.keys(errores).length === 0, errores };
}
