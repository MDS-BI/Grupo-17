import { compararFechas, esFechaValida } from './fechas.js';

export const MENSAJE_PERIODO_CERRADO = 'El periodo está cerrado y no permite registrar ni modificar movimientos.';

function texto(valor) {
  return String(valor ?? '').trim();
}

function identificador(periodo) {
  return periodo?.id ?? periodo?.periodoId ?? periodo?.period_id ?? null;
}

function fechaInicio(periodo) {
  return periodo?.startDate ?? periodo?.fechaInicio ?? periodo?.fechaInicial ?? null;
}

function fechaFin(periodo) {
  return periodo?.endDate ?? periodo?.fechaFin ?? periodo?.fechaFinal ?? null;
}

function estado(periodo) {
  return texto(periodo?.status ?? periodo?.estado) || 'abierto';
}

export function validarPeriodo(datos = {}, periodos = []) {
  const errores = {};
  const id = datos.id ?? null;
  const nombre = texto(datos.name ?? datos.nombre ?? datos.periodo);
  const inicio = datos.startDate ?? datos.fechaInicio ?? datos.fechaInicial ?? null;
  const fin = datos.endDate ?? datos.fechaFin ?? datos.fechaFinal ?? null;
  const estadoPeriodo = texto(datos.status ?? datos.estado) || 'abierto';

  if (!nombre) errores.nombre = 'El nombre del periodo es obligatorio.';
  if (!esFechaValida(inicio)) errores.fechaInicio = 'La fecha de inicio no es válida.';
  if (!esFechaValida(fin)) errores.fechaFin = 'La fecha de fin no es válida.';
  if (esFechaValida(inicio) && esFechaValida(fin) && compararFechas(fin, inicio) <= 0) {
    errores.fechaFin = 'La fecha de fin debe ser estrictamente posterior a la fecha de inicio.';
  }
  if (!['abierto', 'cerrado'].includes(estadoPeriodo)) {
    errores.estado = 'El estado del periodo no es válido.';
  }

  const duplicado = (periodos || []).some((periodo) => (
    texto(periodo?.name ?? periodo?.nombre ?? periodo?.periodo) === nombre
    && identificador(periodo) !== id
  ));
  if (nombre && duplicado) errores.nombre = 'Ya existe un periodo con ese nombre.';

  if (esFechaValida(inicio) && esFechaValida(fin)) {
    const solapado = (periodos || []).some((periodo) => {
      if (identificador(periodo) === id) return false;
      const otroInicio = fechaInicio(periodo);
      const otroFin = fechaFin(periodo);
      return esFechaValida(otroInicio)
        && esFechaValida(otroFin)
        && compararFechas(inicio, otroFin) <= 0
        && compararFechas(fin, otroInicio) >= 0;
    });
    if (solapado) errores.rango = 'El rango del periodo se solapa con otro periodo existente.';
  }

  if (estadoPeriodo === 'cerrado' && esFechaValida(inicio)) {
    const anteriorAbierto = (periodos || []).some((periodo) => {
      if (identificador(periodo) === id || estado(periodo) !== 'abierto') return false;
      const otroFin = fechaFin(periodo);
      return esFechaValida(otroFin) && compararFechas(otroFin, inicio) < 0;
    });
    if (anteriorAbierto) {
      errores.estado = 'No se puede cerrar un periodo mientras haya periodos anteriores abiertos.';
    }
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function periodoPorFecha(fecha, periodos = []) {
  if (!esFechaValida(fecha)) return null;
  return (periodos || []).find((periodo) => {
    const inicio = fechaInicio(periodo);
    const fin = fechaFin(periodo);
    return esFechaValida(inicio)
      && esFechaValida(fin)
      && compararFechas(fecha, inicio) >= 0
      && compararFechas(fecha, fin) <= 0;
  }) ?? null;
}

export function periodoAbiertoPorFecha(fecha, periodos = []) {
  const periodo = periodoPorFecha(fecha, periodos);
  return Boolean(periodo && estado(periodo) === 'abierto');
}

export function validarEscrituraPeriodo(fechaOriginal, fechaNueva, periodos = []) {
  const fechas = [fechaOriginal, fechaNueva].filter((fecha) => esFechaValida(fecha));
  for (const fecha of fechas) {
    const periodo = periodoPorFecha(fecha, periodos);
    if (periodo && estado(periodo) === 'cerrado') {
      return { valido: false, mensaje: MENSAJE_PERIODO_CERRADO };
    }
  }
  return { valido: true, mensaje: '' };
}
