import { esFechaValida, fechaHoyISO, validarFechaISO } from './fechas.js';
import { validarPeriodo } from './validaciones-periodos.js';

const MENSAJE_PERIODO_CERRADO = 'El periodo está cerrado y no permite registrar ni modificar movimientos.';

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

function clonarPeriodo(periodo) {
  return { ...normalizarPeriodo(periodo) };
}

function generarId(periodos) {
  const usados = new Set((Array.isArray(periodos) ? periodos : []).map((p) => normalizarTexto(p?.id)).filter(Boolean));
  let i = usados.size + 1;
  let id = `per-${i}`;
  while (usados.has(id)) {
    i += 1;
    id = `per-${i}`;
  }
  return id;
}

export function listarPeriodos(periodos = []) {
  return (Array.isArray(periodos) ? periodos : [])
    .map(clonarPeriodo)
    .sort((a, b) => {
      if (a.fechaInicio === b.fechaInicio) return a.nombre.localeCompare(b.nombre, 'es');
      return a.fechaInicio < b.fechaInicio ? -1 : 1;
    });
}

export function obtenerPeriodo(id, periodos = []) {
  const buscado = normalizarTexto(id);
  if (!buscado) return null;
  const encontrado = (Array.isArray(periodos) ? periodos : []).find((periodo) => normalizarTexto(periodo?.id) === buscado);
  return encontrado ? clonarPeriodo(encontrado) : null;
}

export function crearPeriodo(datos, periodos = [], fechaActual = fechaHoyISO()) {
  const base = Array.isArray(periodos) ? periodos : [];
  const candidato = normalizarPeriodo({
    ...datos,
    id: normalizarTexto(datos?.id) || generarId(base),
    estado: normalizarTexto(datos?.estado) || 'abierto',
    cerradoPor: normalizarTexto(datos?.cerradoPor),
    cerradoEn: normalizarTexto(datos?.cerradoEn)
  });
  const { valido, errores } = validarPeriodo(candidato, base, fechaActual);
  if (!valido) return { periodo: null, errores };
  return { periodo: candidato, errores: {} };
}

export function actualizarPeriodo(id, cambios, periodos = [], fechaActual = fechaHoyISO()) {
  const base = Array.isArray(periodos) ? periodos : [];
  const actual = obtenerPeriodo(id, base);
  if (!actual) return { periodo: null, errores: { id: 'El periodo no existe.' } };
  if (actual.estado === 'cerrado') return { periodo: null, errores: { estado: 'No se puede modificar un periodo cerrado.' } };
  const candidato = normalizarPeriodo({ ...actual, ...cambios, id: actual.id });
  if (actual.estado === 'cerrado') candidato.estado = 'cerrado';
  const { valido, errores } = validarPeriodo(candidato, base, fechaActual);
  if (!valido) return { periodo: null, errores };
  return { periodo: candidato, errores: {} };
}

export function eliminarPeriodo(id, periodos = [], fechaActual = fechaHoyISO()) {
  void fechaActual;
  const actual = obtenerPeriodo(id, periodos);
  if (!actual) return { eliminado: false, errores: { id: 'El periodo no existe.' } };
  return { eliminado: true, errores: {} };
}

export function cerrarPeriodo(id, periodos = [], fechaActual = fechaHoyISO()) {
  const actual = obtenerPeriodo(id, periodos);
  if (!actual) return { periodo: null, errores: { id: 'El periodo no existe.' } };
  if (actual.estado === 'cerrado') return { periodo: null, errores: { estado: 'El periodo ya está cerrado.' } };
  const fechaCierre = validarFechaISO(fechaActual) ? fechaActual : fechaHoyISO(fechaActual);
  return {
    periodo: {
      ...actual,
      estado: 'cerrado',
      cerradoPor: actual.cerradoPor,
      cerradoEn: fechaCierre || actual.cerradoEn
    },
    errores: {}
  };
}

export function periodoPorFecha(periodos = [], fecha = '') {
  const objetivo = normalizarTexto(fecha);
  if (!esFechaValida(objetivo)) return null;
  const encontrado = (Array.isArray(periodos) ? periodos : []).find((periodo) => {
    const actual = normalizarPeriodo(periodo);
    return esFechaValida(actual.fechaInicio)
      && esFechaValida(actual.fechaFin)
      && actual.fechaInicio <= objetivo
      && objetivo <= actual.fechaFin;
  });
  return encontrado ? clonarPeriodo(encontrado) : null;
}

export function periodoAbiertoPorFecha(periodos = [], fecha = '') {
  const periodo = periodoPorFecha(periodos, fecha);
  if (!periodo || periodo.estado !== 'abierto') return null;
  return periodo;
}

export function validarEscrituraPeriodo(periodos = [], fecha, fechaActual = fechaHoyISO()) {
  void fechaActual;
  const objetivo = normalizarTexto(fecha);
  if (!esFechaValida(objetivo)) {
    return { valido: false, errores: { fecha: 'La fecha no es válida.' } };
  }
  const periodo = periodoPorFecha(periodos, objetivo);
  if (!periodo) {
    return { valido: false, errores: { periodo: 'No existe un periodo contable para la fecha indicada.' } };
  }
  if (periodo.estado !== 'abierto') {
    return { valido: false, errores: { periodo: MENSAJE_PERIODO_CERRADO } };
  }
  return { valido: true, errores: {} };
}
