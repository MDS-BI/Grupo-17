import { compararFechas, esFechaValida, fechaHoyISO, haySolapamiento, validarFechaISO } from './fechas.js';

function normalizarTexto(valor) {
  return String(valor ?? '').trim();
}

function normalizarPeriodo(periodo = {}) {
  return {
    id: normalizarTexto(periodo.id),
    nombre: normalizarTexto(periodo.nombre),
    fechaInicio: normalizarTexto(periodo.fechaInicio ?? periodo.startDate ?? periodo.inicio),
    fechaFin: normalizarTexto(periodo.fechaFin ?? periodo.endDate ?? periodo.fin),
    estado: normalizarTexto(periodo.estado ?? periodo.status ?? 'abierto') || 'abierto',
    cerradoPor: normalizarTexto(periodo.cerradoPor),
    cerradoEn: normalizarTexto(periodo.cerradoEn)
  };
}

export function validarPeriodo(periodo, periodos = [], fechaActual = fechaHoyISO()) {
  void fechaActual;
  const actual = normalizarPeriodo(periodo);
  const errores = {};

  if (!actual.nombre) errores.nombre = 'El nombre del periodo es obligatorio.';
  if (!actual.fechaInicio) errores.fechaInicio = 'La fecha de inicio es obligatoria.';
  else if (!validarFechaISO(actual.fechaInicio)) errores.fechaInicio = 'La fecha de inicio no es válida.';
  if (!actual.fechaFin) errores.fechaFin = 'La fecha de fin es obligatoria.';
  else if (!validarFechaISO(actual.fechaFin)) errores.fechaFin = 'La fecha de fin no es válida.';

  if (validarFechaISO(actual.fechaInicio) && validarFechaISO(actual.fechaFin) && compararFechas(actual.fechaFin, actual.fechaInicio) < 0) {
    errores.fechaFin = 'La fecha de fin no puede ser anterior a la fecha de inicio.';
  }

  if (!['abierto', 'cerrado'].includes(actual.estado)) {
    errores.estado = 'El estado del periodo no es válido.';
  }

  const lista = Array.isArray(periodos) ? periodos : [];
  if (validarFechaISO(actual.fechaInicio) && validarFechaISO(actual.fechaFin)) {
    const solapa = lista.some((item) => {
      const otro = normalizarPeriodo(item);
      if (!otro.id && !otro.nombre && !otro.fechaInicio && !otro.fechaFin) return false;
      if (actual.id && otro.id && actual.id === otro.id) return false;
      return haySolapamiento(actual, otro);
    });
    if (solapa) errores.solapamiento = 'El periodo se solapa con otro periodo existente.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}
