import * as almacen from '../storage.js';
import { crearSemilla } from './semilla.js';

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
  auditoria: 'erp_contabilidad:auditoria',
  inicializado: 'erp_contabilidad:inicializado',
  vistaActiva: 'erp_contabilidad:vista-activa'
};

const COLECCIONES = [
  'cuentas', 'asientos', 'lineas', 'pagos', 'periodos', 'entidades',
  'documentos', 'usuarios', 'roles', 'auditoria'
];

export function cargarColeccion(clave, valorPorDefecto = []) {
  return almacen.leer(clave, valorPorDefecto);
}

export function guardarColeccion(clave, datos) {
  return almacen.escribir(clave, datos);
}

export function obtenerEstado() {
  const estado = {};
  for (const nombre of COLECCIONES) {
    estado[nombre] = cargarColeccion(CLAVES[nombre], []);
  }
  estado.sesion = cargarColeccion(CLAVES.sesion, null);
  estado.inicializado = cargarColeccion(CLAVES.inicializado, false);
  return estado;
}

export function guardarEstado(estado) {
  for (const nombre of COLECCIONES) {
    if (estado[nombre] !== undefined) guardarColeccion(CLAVES[nombre], estado[nombre]);
  }
  if (estado.sesion !== undefined) guardarColeccion(CLAVES.sesion, estado.sesion);
  if (estado.inicializado !== undefined) guardarColeccion(CLAVES.inicializado, estado.inicializado);
  return estado;
}

export function cargarDatosEjemplo() {
  const semilla = crearSemilla();
  guardarEstado({ ...semilla, inicializado: true });
  return semilla;
}

export function asegurarEstadoInicial() {
  const estado = obtenerEstado();
  if (estado.inicializado) return estado;
  const semilla = crearSemilla();
  const usuarios = estado.usuarios.length ? estado.usuarios : semilla.usuarios;
  const roles = estado.roles.length ? estado.roles : semilla.roles;
  guardarEstado({ ...semilla, usuarios, roles, inicializado: true, sesion: estado.sesion });
  return obtenerEstado();
}

export function restablecerDatos() {
  const estado = obtenerEstado();
  const usuarios = estado.usuarios.length ? estado.usuarios : crearSemilla().usuarios;
  const roles = estado.roles.length ? estado.roles : crearSemilla().roles;
  guardarEstado({
    cuentas: [], asientos: [], lineas: [], pagos: [], periodos: [],
    entidades: [], documentos: [], auditoria: [], usuarios, roles,
    sesion: estado.sesion, inicializado: true
  });
  return obtenerEstado();
}

export function limpiarSesionContabilidad() {
  for (const clave of Object.values(CLAVES)) almacen.eliminar(clave);
}

export function migrarAlmacenLegado() {
  almacen.migrarAlmacenLegado();
}
