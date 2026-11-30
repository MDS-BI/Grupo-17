import { CLAVES, cargarColeccion, guardarColeccion } from './almacenamiento.js';
import { aCentavos, sumarCentavos } from './dinero.js';
import { fechaHoyISO } from './fechas.js';
import { statusLifecycle } from '../module-config.js';
import { validarAsiento } from './validaciones.js';

export { validarAsiento };

function marcaTiempo() {
  return `${fechaHoyISO()}T00:00:00.000Z`;
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function copiar(registro) {
  return { ...registro };
}

function lanzarErrores(errores) {
  const mensajes = Object.values(errores);
  if (mensajes.length) throw new Error(mensajes.join(' '));
}

function serieDe(datos) {
  return texto(datos?.series ?? datos?.serie) || 'DI';
}

function identificarLinea(identificadores, folio, indice) {
  const base = `lin-${folio}-${indice + 1}`;
  let candidato = base;
  let sufijo = 1;
  while (identificadores.has(candidato)) {
    candidato = `${base}-${sufijo}`;
    sufijo += 1;
  }
  identificadores.add(candidato);
  return candidato;
}

function centavosLinea(valor, convertir) {
  if (!convertir && Number.isInteger(valor)) return valor;
  return aCentavos(valor ?? 0);
}

function normalizarLineas(lista, asientoId, folio, concepto, identificadores, convertir = true) {
  return (lista || []).map((linea, indice) => {
    const debe = centavosLinea(linea?.debit ?? linea?.debito ?? 0, convertir);
    const haber = centavosLinea(linea?.credit ?? linea?.credito ?? 0, convertir);
    if (debe < 0 || haber < 0) throw new Error('Los importes de las líneas no pueden ser negativos.');
    return {
      ...linea,
      id: linea?.id && !identificadores.has(linea.id)
        ? (identificadores.add(linea.id), linea.id)
        : identificarLinea(identificadores, folio, indice),
      asiento_id: asientoId,
      cuenta_id: linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta ?? null,
      concept: texto(linea?.concept ?? linea?.concepto) || concepto,
      debit: debe,
      credit: haber,
      entity_id: linea?.entity_id ?? linea?.entidadId ?? null,
      createdAt: linea?.createdAt || marcaTiempo(),
      updatedAt: marcaTiempo()
    };
  });
}

export function obtenerAsientos() {
  return cargarColeccion(CLAVES.asientos, []).map(copiar);
}

export function obtenerAsiento(id) {
  return obtenerAsientos().find((asiento) => asiento.id === id) || null;
}

export function obtenerLineas(asientoId = null) {
  const lineas = cargarColeccion(CLAVES.lineas, []).map(copiar);
  if (asientoId === null || asientoId === undefined) return lineas;
  return lineas.filter((linea) => linea.asiento_id === asientoId);
}

export function numerarAsiento(serie = 'DI') {
  const objetivo = texto(serie).toUpperCase() || 'DI';
  return obtenerAsientos()
    .filter((asiento) => texto(asiento.series ?? asiento.serie).toUpperCase() === objetivo)
    .reduce((maximo, asiento) => Math.max(maximo, Number(asiento.folio) || 0), 0) + 1;
}

export function crearAsiento(datos = {}, lineas = []) {
  const asientos = obtenerAsientos();
  const lineasExistentes = cargarColeccion(CLAVES.lineas, []);
  const cuentas = cargarColeccion(CLAVES.cuentas, []);
  const periodos = cargarColeccion(CLAVES.periodos, []);
  const serie = serieDe(datos);
  const folio = datos.folio ?? numerarAsiento(serie);
  const id = datos.id || `asi-${folio}`;
  const concepto = texto(datos.concept ?? datos.concepto ?? datos.glosa);
  const asiento = {
    ...datos,
    id,
    series: serie,
    folio,
    numero: texto(datos.numero) || `${serie}-${folio}`,
    date: datos.date ?? datos.fecha ?? null,
    period_id: datos.period_id ?? datos.periodoId ?? null,
    concept: concepto,
    currency: texto(datos.currency ?? datos.moneda) || 'CLP',
    status: texto(datos.status ?? datos.estado) || 'borrador',
    notes: texto(datos.notes ?? datos.notas),
    createdAt: datos.createdAt || marcaTiempo(),
    updatedAt: marcaTiempo()
  };
  const identificadores = new Set(lineasExistentes.map((linea) => linea?.id).filter(Boolean));
  const lineasNormalizadas = normalizarLineas(lineas, id, folio, concepto, identificadores);
  const validacion = validarAsiento(asiento, lineasNormalizadas, cuentas, periodos);
  lanzarErrores(validacion.errores);
  asiento.totalDebit = sumarCentavos(lineasNormalizadas.map((linea) => linea.debit));
  asiento.totalCredit = sumarCentavos(lineasNormalizadas.map((linea) => linea.credit));
  guardarColeccion(CLAVES.asientos, [...asientos, asiento]);
  guardarColeccion(CLAVES.lineas, [...lineasExistentes, ...lineasNormalizadas]);
  return copiar(asiento);
}

export function actualizarAsiento(id, datos = {}, lineas = []) {
  const asientos = obtenerAsientos();
  const indice = asientos.findIndex((asiento) => asiento.id === id);
  if (indice < 0) throw new Error('No se encontró el asiento contable.');
  const actual = asientos[indice];
  if ((lineas || []).length && actual.status !== 'borrador') {
    throw new Error('Solo los asientos en borrador admiten cambios en sus líneas.');
  }
  const lineasExistentes = cargarColeccion(CLAVES.lineas, []);
  const cuentas = cargarColeccion(CLAVES.cuentas, []);
  const periodos = cargarColeccion(CLAVES.periodos, []);
  const fusion = { ...actual, ...datos };
  const serie = serieDe(fusion);
  const folio = fusion.folio ?? actual.folio;
  const concepto = texto(fusion.concept ?? fusion.concepto ?? fusion.glosa);
  const actualizado = {
    ...fusion,
    id,
    series: serie,
    folio,
    numero: texto(fusion.numero) || `${serie}-${folio}`,
    date: fusion.date ?? fusion.fecha ?? null,
    period_id: fusion.period_id ?? fusion.periodoId ?? null,
    concept: concepto,
    currency: texto(fusion.currency ?? fusion.moneda) || 'CLP',
    status: texto(fusion.status ?? fusion.estado) || 'borrador',
    notes: texto(fusion.notes ?? fusion.notas),
    createdAt: actual.createdAt || marcaTiempo(),
    updatedAt: marcaTiempo()
  };
  const lineasProporcionadas = (lineas || []).length > 0;
  const origen = lineasProporcionadas ? lineas : lineasExistentes.filter((linea) => linea?.asiento_id === id);
  const conservadas = lineasExistentes.filter((linea) => linea?.asiento_id !== id);
  const identificadores = new Set(conservadas.map((linea) => linea?.id).filter(Boolean));
  const lineasNormalizadas = normalizarLineas(origen, id, folio, concepto, identificadores, lineasProporcionadas);
  const validacion = validarAsiento(actualizado, lineasNormalizadas, cuentas, periodos);
  lanzarErrores(validacion.errores);
  actualizado.totalDebit = sumarCentavos(lineasNormalizadas.map((linea) => linea.debit));
  actualizado.totalCredit = sumarCentavos(lineasNormalizadas.map((linea) => linea.credit));
  const copiaAsientos = [...asientos];
  copiaAsientos[indice] = actualizado;
  guardarColeccion(CLAVES.asientos, copiaAsientos);
  guardarColeccion(CLAVES.lineas, [...conservadas, ...lineasNormalizadas]);
  return copiar(actualizado);
}

export function eliminarAsiento(id) {
  const asientos = obtenerAsientos();
  const asiento = asientos.find((registro) => registro.id === id);
  if (!asiento) throw new Error('No se encontró el asiento contable.');
  if (asiento.status !== 'borrador') {
    throw new Error('Solo se pueden eliminar asientos en borrador; los demás se anulan.');
  }
  const lineas = cargarColeccion(CLAVES.lineas, []);
  const pagos = cargarColeccion(CLAVES.pagos, []);
  guardarColeccion(CLAVES.asientos, asientos.filter((registro) => registro.id !== id));
  guardarColeccion(CLAVES.lineas, lineas.filter((linea) => linea?.asiento_id !== id));
  guardarColeccion(CLAVES.pagos, pagos.map((pago) => (pago?.asiento_id === id ? { ...pago, asiento_id: null } : pago)));
  return copiar(asiento);
}

export function cambiarEstadoAsiento(id, estado) {
  const asiento = obtenerAsiento(id);
  if (!asiento) throw new Error('No se encontró el asiento contable.');
  const nuevoEstado = texto(estado);
  if (!statusLifecycle.asiento.includes(nuevoEstado)) {
    throw new Error('El estado del asiento no es válido.');
  }
  const actualizado = { ...asiento, status: nuevoEstado, updatedAt: marcaTiempo() };
  const validacion = validarAsiento(
    actualizado,
    obtenerLineas(id),
    cargarColeccion(CLAVES.cuentas, []),
    cargarColeccion(CLAVES.periodos, [])
  );
  lanzarErrores(validacion.errores);
  guardarColeccion(CLAVES.asientos, obtenerAsientos().map((registro) => (registro.id === id ? actualizado : registro)));
  return copiar(actualizado);
}

export function obtenerAsientosPorPeriodo(periodoId) {
  return obtenerAsientos().filter((asiento) => (asiento.period_id ?? asiento.periodoId) === periodoId);
}
