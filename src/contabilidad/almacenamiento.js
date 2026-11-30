import { migrarAlmacenLegado, leer, escribir } from '../storage.js';
import { ROLES_DEMO } from './roles.js';
import { USUARIOS_DEMO } from './usuarios.js';

export const CLAVES = {
  cuentas: 'erp_contabilidad:cuentas',
  asientos: 'erp_contabilidad:asientos',
  lineas: 'erp_contabilidad:lineas',
  pagos: 'erp_contabilidad:pagos',
  periodos: 'erp_contabilidad:periodos',
  entidades: 'erp_contabilidad:entidades',
  documentos: 'erp_contabilidad:documentos',
  usuarios: 'erp_contabilidad:usuarios',
  roles: 'erp_contabilidad:roles',
  sesion: 'erp_contabilidad:sesion',
  auditoria: 'erp_contabilidad:auditoria'
};

const CLAVE_INICIALIZADO = 'erp_contabilidad:inicializado';
const CLAVE_VISTA_ACTIVA = 'erp_contabilidad:vista-activa';
const COLECCIONES = Object.keys(CLAVES).filter((clave) => clave !== 'sesion');

function clonar(valor) {
  if (valor === null || valor === undefined) return valor;
  return JSON.parse(JSON.stringify(valor));
}

export function leerColeccion(clave, defecto = []) {
  migrarAlmacenLegado();
  const valor = leer(clave, null);
  if (Array.isArray(defecto)) {
    return Array.isArray(valor) ? valor : clonar(defecto);
  }
  return valor === null || valor === undefined ? clonar(defecto) : valor;
}

export function escribirColeccion(clave, valor) {
  migrarAlmacenLegado();
  return escribir(clave, valor);
}

export const guardarColeccion = escribirColeccion;

export function guardarSesion(sesion) {
  return escribir(CLAVES.sesion, sesion);
}

export function leerSesion() {
  migrarAlmacenLegado();
  return leer(CLAVES.sesion, null);
}

export function cargarEstadoContable() {
  migrarAlmacenLegado();
  const estado = {};
  for (const clave of Object.keys(CLAVES)) {
    estado[clave] = clave === 'sesion' ? leerSesion() : leerColeccion(CLAVES[clave], []);
  }
  estado.inicializado = leer(CLAVE_INICIALIZADO, false) === true;
  estado.vistaActiva = leer(CLAVE_VISTA_ACTIVA, 'panel');
  return estado;
}

export function guardarEstadoContable(estado) {
  const origen = estado && typeof estado === 'object' ? estado : {};
  for (const clave of Object.keys(CLAVES)) {
    if (Object.prototype.hasOwnProperty.call(origen, clave)) {
      escribirColeccion(CLAVES[clave], origen[clave]);
    }
  }
  if (Object.prototype.hasOwnProperty.call(origen, 'inicializado')) {
    escribir(CLAVE_INICIALIZADO, origen.inicializado === true);
  }
  if (Object.prototype.hasOwnProperty.call(origen, 'vistaActiva')) {
    escribir(CLAVE_VISTA_ACTIVA, origen.vistaActiva);
  }
  return cargarEstadoContable();
}

function asegurarIdentidad() {
  const usuarios = leerColeccion(CLAVES.usuarios, []);
  if (!Array.isArray(usuarios) || usuarios.length === 0) {
    escribirColeccion(CLAVES.usuarios, clonar(USUARIOS_DEMO));
  }
  const roles = leerColeccion(CLAVES.roles, []);
  if (!Array.isArray(roles) || roles.length === 0) {
    escribirColeccion(CLAVES.roles, clonar(ROLES_DEMO));
  }
}

export function inicializarEstadoContable() {
  migrarAlmacenLegado();
  if (leer(CLAVE_INICIALIZADO, false) !== true) {
    for (const clave of COLECCIONES) {
      if (clave !== 'usuarios' && clave !== 'roles') {
        escribirColeccion(CLAVES[clave], []);
      }
    }
    if (leer(CLAVES.sesion, null) === null) guardarSesion(null);
    escribir(CLAVE_INICIALIZADO, true);
    escribir(CLAVE_VISTA_ACTIVA, 'panel');
  }
  asegurarIdentidad();
  return cargarEstadoContable();
}

export function restaurarEstadoInicial() {
  migrarAlmacenLegado();
  for (const clave of COLECCIONES) {
    if (clave !== 'usuarios' && clave !== 'roles') {
      escribirColeccion(CLAVES[clave], []);
    }
  }
  escribir(CLAVE_INICIALIZADO, true);
  escribir(CLAVE_VISTA_ACTIVA, 'panel');
  asegurarIdentidad();
  return cargarEstadoContable();
}

export function obtenerEstadoContable() {
  return cargarEstadoContable();
}

export function reemplazarEstadoContable(estado) {
  return guardarEstadoContable(estado);
}

export function limpiarSesionContable() {
  guardarSesion(null);
  return null;
}
