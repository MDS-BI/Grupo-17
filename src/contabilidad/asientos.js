import { sumarCentavos } from './dinero.js';
import { compararFechas, fechaHoyISO } from './fechas.js';
import { MENSAJE_PERIODO_CERRADO, validarAsiento, validarPeriodoAsiento } from './validaciones-asientos.js';

let consecutivoAsientos = 0;

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function enteroCentavos(valor) {
  if (Number.isSafeInteger(valor)) return valor;
  if (typeof valor === 'string' && /^-?\d+$/.test(valor.trim())) return Number(valor.trim());
  return null;
}

function resolver(id, coleccion) {
  if (Array.isArray(id)) return { buscado: coleccion, origen: id };
  return { buscado: id, origen: lista(coleccion) };
}

function copiarAsiento(asiento) {
  return {
    ...asiento,
    lineas: lista(asiento?.lineas).map((linea) => ({ ...linea }))
  };
}

function normalizarLinea(linea, indice) {
  const debe = enteroCentavos(linea?.debeCentavos ?? linea?.debe ?? 0) ?? 0;
  const haber = enteroCentavos(linea?.haberCentavos ?? linea?.haber ?? 0) ?? 0;
  return {
    id: String(linea?.id ?? `lin-${indice + 1}`),
    cuentaId: String(linea?.cuentaId ?? ''),
    debe,
    haber,
    debeCentavos: debe,
    haberCentavos: haber,
    descripcion: String(linea?.descripcion ?? '')
  };
}

function prepararAsiento(datos, fecha, usuarioRut) {
  consecutivoAsientos += 1;
  const lineas = lista(datos?.lineas).map((linea, indice) => ({
    ...linea,
    id: String(linea?.id ?? `lin-${indice + 1}`),
    cuentaId: String(linea?.cuentaId ?? ''),
    debe: linea?.debeCentavos ?? linea?.debe ?? 0,
    haber: linea?.haberCentavos ?? linea?.haber ?? 0,
    debeCentavos: linea?.debeCentavos ?? linea?.debe ?? 0,
    haberCentavos: linea?.haberCentavos ?? linea?.haber ?? 0,
    descripcion: String(linea?.descripcion ?? '')
  }));
  return {
    id: String(datos?.id ?? `asi-${fecha.replaceAll('-', '')}-${consecutivoAsientos}`),
    numero: String(datos?.numero ?? `DI-${fecha.replaceAll('-', '')}`),
    fecha: datos?.fecha ?? fecha,
    concepto: String(datos?.concepto ?? ''),
    tipo: datos?.tipo ?? 'ajuste',
    estado: 'borrador',
    periodoId: datos?.periodoId ?? '',
    lineas,
    creadoPor: String(usuarioRut ?? ''),
    creadoEn: fecha,
    actualizadoEn: fecha
  };
}

function erroresDePeriodo(asiento, periodos, fechaActual) {
  return validarPeriodoAsiento(asiento?.periodoId, asiento?.fecha, periodos, fechaActual);
}

export function crearAsiento(datos, cuentas, periodos, fechaActual = fechaHoyISO(), usuarioRut = '') {
  const fecha = fechaHoyISO(fechaActual);
  const candidato = prepararAsiento(datos, fecha, usuarioRut);
  const resultado = validarAsiento(candidato, cuentas, periodos, fechaActual);
  if (!resultado.valido) return { asiento: null, errores: resultado.errores };
  return { asiento: candidato, errores: {} };
}

export function actualizarAsiento(id, cambios, asientos, cuentas, periodos, fechaActual = fechaHoyISO()) {
  const { buscado, origen } = resolver(id, asientos);
  const actual = origen.find((entrada) => entrada?.id === buscado);
  if (!actual) return { asiento: null, errores: { id: 'El asiento no existe.' } };

  const erroresPeriodo = erroresDePeriodo(actual, periodos, fechaActual);
  if (erroresPeriodo.periodoId === MENSAJE_PERIODO_CERRADO) {
    return { asiento: null, errores: erroresPeriodo };
  }
  if (actual.estado && actual.estado !== 'borrador') {
    return { asiento: null, errores: { estado: 'Solo los asientos en borrador pueden modificarse.' } };
  }

  const permitidos = cambios && typeof cambios === 'object' && !Array.isArray(cambios) ? cambios : {};
  const { id: idCambio, numero, creadoEn, creadoPor, estado, ...resto } = permitidos;
  const fecha = fechaHoyISO(fechaActual);
  const candidato = {
    ...copiarAsiento(actual),
    ...resto,
    id: actual.id,
    numero: numero ?? actual.numero,
    estado: actual.estado ?? 'borrador',
    creadoEn: actual.creadoEn,
    creadoPor: actual.creadoPor,
    actualizadoEn: fecha
  };
  const resultado = validarAsiento(candidato, cuentas, periodos, fechaActual);
  if (!resultado.valido) return { asiento: null, errores: resultado.errores };

  candidato.lineas = candidato.lineas.map(normalizarLinea);
  return { asiento: candidato, errores: {} };
}

export function eliminarAsiento(id, asientos, periodos, fechaActual = fechaHoyISO()) {
  const { buscado, origen } = resolver(id, asientos);
  const actual = origen.find((entrada) => entrada?.id === buscado);
  if (!actual) return { eliminado: false, errores: { id: 'El asiento no existe.' } };

  const erroresPeriodo = erroresDePeriodo(actual, periodos, fechaActual);
  if (erroresPeriodo.periodoId === MENSAJE_PERIODO_CERRADO) {
    return { eliminado: false, errores: erroresPeriodo };
  }
  if (actual.estado && actual.estado !== 'borrador') {
    return { eliminado: false, errores: { estado: 'Solo los asientos en borrador pueden eliminarse.' } };
  }
  return { eliminado: true, errores: {} };
}

export function aprobarAsiento(id, asientos, cuentas, periodos, fechaActual = fechaHoyISO()) {
  const { buscado, origen } = resolver(id, asientos);
  const actual = origen.find((entrada) => entrada?.id === buscado);
  if (!actual) return { asiento: null, errores: { id: 'El asiento no existe.' } };

  const erroresPeriodo = erroresDePeriodo(actual, periodos, fechaActual);
  if (erroresPeriodo.periodoId === MENSAJE_PERIODO_CERRADO) {
    return { asiento: null, errores: erroresPeriodo };
  }
  if (actual.estado === 'aprobado') {
    return { asiento: null, errores: { estado: 'El asiento ya está aprobado.' } };
  }
  if (actual.estado === 'anulado') {
    return { asiento: null, errores: { estado: 'El asiento anulado no puede aprobarse.' } };
  }

  const copia = copiarAsiento(actual);
  const resultado = validarAsiento(copia, cuentas, periodos, fechaActual);
  if (!resultado.valido) return { asiento: null, errores: resultado.errores };
  return {
    asiento: { ...copia, estado: 'aprobado', actualizadoEn: fechaHoyISO(fechaActual) },
    errores: {}
  };
}

export function anularAsiento(id, asientos, periodos, fechaActual = fechaHoyISO()) {
  const { buscado, origen } = resolver(id, asientos);
  const actual = origen.find((entrada) => entrada?.id === buscado);
  if (!actual) return { asiento: null, errores: { id: 'El asiento no existe.' } };

  const erroresPeriodo = erroresDePeriodo(actual, periodos, fechaActual);
  if (erroresPeriodo.periodoId === MENSAJE_PERIODO_CERRADO) {
    return { asiento: null, errores: erroresPeriodo };
  }
  if (actual.estado === 'anulado') {
    return { asiento: null, errores: { estado: 'El asiento ya está anulado.' } };
  }
  return {
    asiento: { ...copiarAsiento(actual), estado: 'anulado', actualizadoEn: fechaHoyISO(fechaActual) },
    errores: {}
  };
}

export function listarAsientos(asientos, filtro = {}) {
  const filtros = typeof filtro === 'string'
    ? { texto: filtro }
    : (filtro && typeof filtro === 'object' ? filtro : {});
  const texto = String(filtros.texto ?? filtros.concepto ?? '').trim().toLowerCase();
  const encontrados = lista(asientos).filter((asiento) => {
    if (!asiento) return false;
    if (filtros.estado && asiento.estado !== filtros.estado) return false;
    if (filtros.tipo && asiento.tipo !== filtros.tipo) return false;
    if (filtros.periodoId && asiento.periodoId !== filtros.periodoId) return false;
    if (filtros.numero && asiento.numero !== filtros.numero) return false;
    if (filtros.cuentaId && !lista(asiento.lineas).some((linea) => linea?.cuentaId === filtros.cuentaId)) return false;
    if (filtros.fechaDesde && compararFechas(asiento.fecha, filtros.fechaDesde) < 0) return false;
    if (filtros.fechaHasta && compararFechas(asiento.fecha, filtros.fechaHasta) > 0) return false;
    if (texto && !`${asiento.numero ?? ''} ${asiento.concepto ?? ''}`.toLowerCase().includes(texto)) return false;
    return true;
  });
  return encontrados
    .sort((a, b) => compararFechas(b.fecha, a.fecha) || compararFechas(b.id, a.id))
    .map(copiarAsiento);
}

export function obtenerAsiento(id, asientos) {
  const { buscado, origen } = resolver(id, asientos);
  const encontrado = origen.find((entrada) => entrada?.id === buscado);
  return encontrado ? copiarAsiento(encontrado) : null;
}

function centavosDeLinea(linea, campo) {
  return enteroCentavos(linea?.[`${campo}Centavos`] ?? linea?.[campo] ?? 0) ?? 0;
}

export function totalDebe(asiento) {
  return sumarCentavos(lista(asiento?.lineas).map((linea) => centavosDeLinea(linea, 'debe')));
}

export function totalHaber(asiento) {
  return sumarCentavos(lista(asiento?.lineas).map((linea) => centavosDeLinea(linea, 'haber')));
}

export function diferenciaAsiento(asiento) {
  return totalDebe(asiento) - totalHaber(asiento);
}
