import { CLAVES, leerColeccion, escribirColeccion } from './almacenamiento.js';
import { validarPeriodo } from './validaciones-periodos.js';

export {
  MENSAJE_PERIODO_CERRADO,
  periodoAbiertoPorFecha,
  periodoPorFecha,
  validarEscrituraPeriodo
} from './validaciones-periodos.js';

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

function errorValidacion(resultado) {
  const error = new Error(Object.values(resultado.errores)[0] || 'El periodo no es válido.');
  error.errores = resultado.errores;
  return error;
}

function normalizarPeriodo(datos) {
  const inicio = fechaInicio(datos);
  const fin = fechaFin(datos);
  const nombre = texto(datos.nombre ?? datos.name ?? datos.periodo ?? (inicio ? inicio.slice(0, 7) : ''));
  const registro = {
    ...datos,
    nombre,
    periodo: datos.periodo ?? (inicio ? inicio.slice(0, 7) : nombre),
    fechaInicio: inicio,
    fechaFin: fin,
    estado: estado(datos)
  };
  if (inicio) registro.startDate = inicio;
  if (fin) registro.endDate = fin;
  delete registro.status;
  return registro;
}

function siguienteIdentificador(periodos, datos) {
  const base = datos.id ?? `per-${String(fechaInicio(datos) ?? '').slice(0, 7)}`;
  if (!periodos.some((periodo) => identificador(periodo) === base)) return base;
  let numero = 2;
  while (periodos.some((periodo) => identificador(periodo) === `${base}-${numero}`)) numero += 1;
  return `${base}-${numero}`;
}

export function crearPeriodo(datos = {}, sesion = null) {
  const periodos = leerColeccion(CLAVES.periodos, []);
  const resultado = validarPeriodo(datos, periodos);
  if (!resultado.valido) throw errorValidacion(resultado);
  const periodo = {
    ...normalizarPeriodo(datos),
    id: siguienteIdentificador(periodos, datos),
    creadoEn: new Date().toISOString(),
    actualizadoEn: new Date().toISOString()
  };
  escribirColeccion(CLAVES.periodos, [...periodos, periodo]);
  return periodo;
}

export function actualizarPeriodo(id, cambios = {}, sesion = null) {
  const periodos = leerColeccion(CLAVES.periodos, []);
  const indice = periodos.findIndex((periodo) => identificador(periodo) === id);
  if (indice < 0) throw new Error('No se encontró el periodo.');
  if (estado(periodos[indice]) === 'cerrado') {
    throw new Error('El periodo está cerrado y no permite registrar ni modificar movimientos.');
  }
  const datos = { ...periodos[indice], ...cambios, id };
  const resultado = validarPeriodo(datos, periodos);
  if (!resultado.valido) throw errorValidacion(resultado);
  const periodo = {
    ...normalizarPeriodo(datos),
    id,
    creadoEn: periodos[indice].creadoEn ?? periodos[indice].createdAt,
    actualizadoEn: new Date().toISOString()
  };
  const copia = [...periodos];
  copia[indice] = periodo;
  escribirColeccion(CLAVES.periodos, copia);
  return periodo;
}

export function cerrarPeriodo(id, sesion = null) {
  const rolId = sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? null;
  if (rolId !== 'administrador') throw new Error('Solo el administrador puede cerrar periodos.');
  const periodos = leerColeccion(CLAVES.periodos, []);
  const indice = periodos.findIndex((periodo) => identificador(periodo) === id);
  if (indice < 0) throw new Error('No se encontró el periodo.');
  if (estado(periodos[indice]) === 'cerrado') throw new Error('El periodo ya está cerrado.');
  const inicio = fechaInicio(periodos[indice]);
  const anteriorAbierto = periodos.some((periodo) => {
    if (identificador(periodo) === id || estado(periodo) !== 'abierto') return false;
    const fin = fechaFin(periodo);
    return Boolean(fin && inicio && fin < inicio);
  });
  if (anteriorAbierto) {
    throw new Error('No se puede cerrar un periodo mientras haya periodos anteriores abiertos.');
  }
  const periodo = {
    ...periodos[indice],
    estado: 'cerrado',
    status: 'cerrado',
    actualizadoEn: new Date().toISOString()
  };
  const copia = [...periodos];
  copia[indice] = periodo;
  escribirColeccion(CLAVES.periodos, copia);
  return periodo;
}

export function listarPeriodos() {
  return leerColeccion(CLAVES.periodos, []);
}

export function obtenerPeriodo(id) {
  return listarPeriodos().find((periodo) => identificador(periodo) === id) ?? null;
}
