import * as almacen from '../storage.js';
import { fechaHoyISO } from './fechas.js';
import { crearDatosSemilla } from './semilla.js';

export const CLAVES_CONTABILIDAD = Object.freeze({
  CUENTAS: 'erp_contabilidad:cuentas',
  ASIENTOS: 'erp_contabilidad:asientos',
  LINEAS: 'erp_contabilidad:lineas',
  PAGOS: 'erp_contabilidad:pagos',
  PERIODOS: 'erp_contabilidad:periodos',
  AUDITORIA: 'erp_contabilidad:auditoria',
  USUARIOS: 'erp_contabilidad:usuarios',
  ROLES: 'erp_contabilidad:roles',
  SESION: 'erp_contabilidad:sesion',
  SEMILLA: 'erp_contabilidad:semilla-inicializada'
});

const COLECCIONES_CONTABILIDAD = Object.freeze([
  'cuentas',
  'asientos',
  'lineas',
  'pagos',
  'periodos',
  'auditoria',
  'usuarios',
  'roles'
]);

const COLECCIONES_LIMPIABLES = Object.freeze([
  'cuentas',
  'asientos',
  'lineas',
  'pagos',
  'periodos',
  'auditoria'
]);

function claveDe(nombre) {
  const texto = String(nombre ?? '');
  if (Object.hasOwn(CLAVES_CONTABILIDAD, texto)) return CLAVES_CONTABILIDAD[texto];
  if (texto.startsWith('erp_contabilidad:')) return texto;
  return `erp_contabilidad:${texto}`;
}

export function cargarColeccion(nombre, valorPorDefecto = []) {
  return almacen.leer(claveDe(nombre), valorPorDefecto);
}

export function guardarColeccion(nombre, datos) {
  const valor = datos ?? [];
  almacen.escribir(claveDe(nombre), valor);
  return valor;
}

function valorDe(datos, nombre) {
  if (!datos || typeof datos !== 'object') return undefined;
  const mayusculas = nombre.toUpperCase();
  const alternativas = [nombre, CLAVES_CONTABILIDAD[mayusculas], claveDe(nombre)];
  for (const clave of alternativas) {
    if (clave !== undefined && Object.hasOwn(datos, clave)) return datos[clave];
  }
  return undefined;
}

function aplicarDatos(datos) {
  for (const nombre of COLECCIONES_CONTABILIDAD) {
    const valor = valorDe(datos, nombre);
    if (valor !== undefined) guardarColeccion(nombre, valor);
  }
  const entidades = valorDe(datos, 'entidades') ?? valorDe(datos, 'ENTITY');
  if (entidades !== undefined) almacen.saveEntities(entidades);
  const documentos = valorDe(datos, 'documentos') ?? valorDe(datos, 'DOCUMENT');
  if (documentos !== undefined) almacen.saveDocuments(documentos);
}

function emitir(nombre, detalle) {
  const documento = globalThis.document;
  const ClaseEvento = globalThis.CustomEvent;
  if (!documento || typeof documento.dispatchEvent !== 'function' || typeof ClaseEvento !== 'function') return;
  documento.dispatchEvent(new ClaseEvento(nombre, { detail: detalle }));
}

export function cargarSemilla(fechaActual = fechaHoyISO()) {
  const datos = crearDatosSemilla(fechaActual) ?? {};
  aplicarDatos(datos);
  almacen.escribir(CLAVES_CONTABILIDAD.SEMILLA, true);
  emitir('contabilidad:datos-cargados', { fecha: fechaActual });
  return datos;
}

export function reemplazarDatos(datos, fechaActual = fechaHoyISO()) {
  aplicarDatos(datos);
  emitir('contabilidad:datos-cargados', { fecha: fechaActual });
  return datos;
}

export function restablecerDatos(fechaActual = fechaHoyISO()) {
  for (const nombre of COLECCIONES_LIMPIABLES) guardarColeccion(nombre, []);
  almacen.saveEntities([]);
  almacen.saveDocuments([]);
  almacen.escribir(CLAVES_CONTABILIDAD.SEMILLA, false);
  emitir('contabilidad:datos-restablecidos', { fecha: fechaActual });
  return true;
}

export function inicializarAlmacenContabilidad(fechaActual = fechaHoyISO()) {
  if (obtenerEstadoSemilla()) return false;
  cargarSemilla(fechaActual);
  return true;
}

export function leerSesion() {
  const sesion = almacen.leer(CLAVES_CONTABILIDAD.SESION, null);
  return sesion && typeof sesion === 'object' && !Array.isArray(sesion) ? sesion : null;
}

export function guardarSesion(sesion) {
  if (!sesion) {
    borrarSesion();
    return null;
  }
  almacen.escribir(CLAVES_CONTABILIDAD.SESION, sesion);
  return sesion;
}

export function borrarSesion() {
  almacen.eliminar(CLAVES_CONTABILIDAD.SESION);
}

export function limpiarTodoContabilidad() {
  for (const clave of Object.values(CLAVES_CONTABILIDAD)) almacen.eliminar(clave);
}

export function obtenerEstadoSemilla() {
  return almacen.leer(CLAVES_CONTABILIDAD.SEMILLA, false) === true;
}
