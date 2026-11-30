import { CLAVES, cargarColeccion, guardarColeccion } from './almacenamiento.js';
import { compararFechas, fechaHoyISO } from './fechas.js';
import { validarPeriodo, validarFechaEnPeriodoAbierto } from './validaciones.js';

export { validarPeriodo, validarFechaEnPeriodoAbierto };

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

function identificadorPara(periodos, nombre) {
  const base = `per-${texto(nombre).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  let candidato = base;
  let sufijo = 1;
  while (periodos.some((periodo) => periodo?.id === candidato)) {
    candidato = `${base}-${sufijo}`;
    sufijo += 1;
  }
  return candidato;
}

export function obtenerPeriodos() {
  return cargarColeccion(CLAVES.periodos, []).map(copiar);
}

export function obtenerPeriodo(id) {
  return obtenerPeriodos().find((periodo) => periodo.id === id) || null;
}

export function crearPeriodo(datos = {}) {
  const periodos = obtenerPeriodos();
  const nombre = texto(datos.name ?? datos.nombre);
  const registro = {
    ...datos,
    id: datos.id || identificadorPara(periodos, nombre),
    name: nombre,
    startDate: datos.startDate ?? datos.fechaInicio ?? null,
    endDate: datos.endDate ?? datos.fechaFin ?? null,
    status: texto(datos.status ?? datos.estado) || 'abierto',
    createdAt: datos.createdAt || marcaTiempo(),
    updatedAt: marcaTiempo()
  };
  const validacion = validarPeriodo(registro, periodos);
  lanzarErrores(validacion.errores);
  guardarColeccion(CLAVES.periodos, [...periodos, registro]);
  return copiar(registro);
}

export function actualizarPeriodo(id, cambios = {}) {
  const periodos = obtenerPeriodos();
  const indice = periodos.findIndex((periodo) => periodo.id === id);
  if (indice < 0) throw new Error('No se encontró el periodo contable.');
  const actual = periodos[indice];
  const fusion = { ...actual, ...cambios };
  if (actual.status === 'cerrado' && texto(fusion.status ?? fusion.estado) === 'abierto') {
    throw new Error('Los periodos cerrados no se reabren.');
  }
  const actualizado = {
    ...fusion,
    id,
    name: texto(fusion.name ?? fusion.nombre),
    startDate: fusion.startDate ?? fusion.fechaInicio ?? null,
    endDate: fusion.endDate ?? fusion.fechaFin ?? null,
    status: texto(fusion.status ?? fusion.estado) || 'abierto',
    createdAt: actual.createdAt || marcaTiempo(),
    updatedAt: marcaTiempo()
  };
  const validacion = validarPeriodo(actualizado, periodos);
  lanzarErrores(validacion.errores);
  const copia = [...periodos];
  copia[indice] = actualizado;
  guardarColeccion(CLAVES.periodos, copia);
  return copiar(actualizado);
}

export function cerrarPeriodo(id) {
  const periodos = obtenerPeriodos();
  const periodo = periodos.find((registro) => registro.id === id);
  if (!periodo) throw new Error('No se encontró el periodo contable.');
  if (periodo.status === 'cerrado') throw new Error('El periodo ya está cerrado.');
  const anteriorAbierto = periodos.some((registro) => {
    if (registro.id === id || registro.status !== 'abierto') return false;
    return compararFechas(registro.endDate, periodo.startDate) < 0;
  });
  if (anteriorAbierto) throw new Error('No se puede cerrar un periodo mientras haya periodos anteriores abiertos.');
  const cerrado = { ...periodo, status: 'cerrado', updatedAt: marcaTiempo() };
  guardarColeccion(CLAVES.periodos, periodos.map((registro) => (registro.id === id ? cerrado : registro)));
  return copiar(cerrado);
}

export function esPeriodoAbierto(id) {
  const periodo = obtenerPeriodo(id);
  return Boolean(periodo && periodo.status === 'abierto');
}
