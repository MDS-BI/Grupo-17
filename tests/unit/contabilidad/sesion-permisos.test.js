import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CREDENCIALES, instalarAlmacen } from '../../setup/contabilidad.js';
import { CLAVES, cargarColeccion, cargarDatosEjemplo, guardarColeccion } from '../../../src/contabilidad/almacenamiento.js';
import {
  cerrarSesion, iniciarSesion, obtenerPanelInicio, obtenerPermisos,
  obtenerSesionActiva, puedeAcceder, puedeEjecutar
} from '../../../src/contabilidad/sesion.js';
import { construirPermisos, obtenerOpcionesMenu } from '../../../src/contabilidad/permisos.js';

describe('sesión y permisos', () => {
  beforeEach(() => {
    instalarAlmacen();
    cargarDatosEjemplo();
  });

  afterEach(() => {
    instalarAlmacen();
  });

  it('autentica a los cuatro roles demo', () => {
    Object.entries(CREDENCIALES).forEach(([rol, credenciales]) => {
      const resultado = iniciarSesion(credenciales.rut, credenciales.contraseña);
      expect(resultado.ok).toBe(true);
      expect(resultado.sesion.rolId).toBe(rol);
      expect(resultado.sesion.estado).toBe('autenticada');
      expect(obtenerSesionActiva()).not.toBeNull();
    });
  });

  it('rechaza RUT inválido, contraseña incorrecta, usuario inactivo y rol inválido', () => {
    expect(iniciarSesion('123', 'Admin2026!').errores.rut).toContain('no es válido');
    expect(iniciarSesion(CREDENCIALES.administrador.rut, 'Incorrecta').mensaje)
      .toBe('RUT o contraseña incorrectos');
    const usuarios = cargarColeccion(CLAVES.usuarios, []);
    guardarColeccion(CLAVES.usuarios, usuarios.map((usuario) => (
      usuario.rol_id === 'contador' ? { ...usuario, activo: false } : usuario
    )));
    expect(iniciarSesion(CREDENCIALES.contador.rut, CREDENCIALES.contador.contraseña).mensaje)
      .toContain('Usuario inactivo');
    guardarColeccion(CLAVES.usuarios, usuarios.map((usuario) => (
      usuario.rol_id === 'contador' ? { ...usuario, activo: true, rol_id: 'inexistente' } : usuario
    )));
    expect(iniciarSesion(CREDENCIALES.contador.rut, CREDENCIALES.contador.contraseña).mensaje)
      .toContain('rol válido');
  });

  it('deriva permisos por rol y cierra la sesión', () => {
    const administrador = iniciarSesion(CREDENCIALES.administrador.rut, CREDENCIALES.administrador.contraseña).sesion;
    const tesorero = iniciarSesion(CREDENCIALES.tesorero.rut, CREDENCIALES.tesorero.contraseña).sesion;
    const auditor = iniciarSesion(CREDENCIALES.auditor.rut, CREDENCIALES.auditor.contraseña).sesion;
    expect(obtenerPanelInicio(administrador)).toBe('integral');
    expect(obtenerPermisos('pagos', administrador).acceso).toBe('gestionar');
    expect(puedeAcceder('pagos', tesorero)).toBe(true);
    expect(puedeAcceder('resumen', tesorero)).toBe(false);
    expect(puedeEjecutar('editar', tesorero, 'pagos')).toBe(true);
    expect(puedeEjecutar('eliminar', tesorero, 'pagos')).toBe(false);
    expect(puedeEjecutar('cerrarPeriodo', administrador, 'periodos')).toBe(true);
    expect(puedeEjecutar('verAuditoria', auditor, 'reportes')).toBe(true);
    expect(puedeEjecutar('exportarExcel', auditor, 'reportes')).toBe(true);
    expect(puedeEjecutar('cargarDatos', auditor, 'datosDemo')).toBe(false);
    expect(cerrarSesion()).toBe(true);
    expect(obtenerSesionActiva()).toBeNull();
  });

  it('construye menú con siete secciones y accesos marcados', () => {
    const sesion = iniciarSesion(CREDENCIALES.contador.rut, CREDENCIALES.contador.contraseña).sesion;
    const permisos = construirPermisos('contador');
    expect(permisos).toHaveLength(11);
    const menu = obtenerOpcionesMenu(sesion).opciones;
    expect(menu).toHaveLength(7);
    expect(menu.find((opcion) => opcion.seccion === 'pagos').puedeAcceder).toBe(false);
    expect(menu.find((opcion) => opcion.seccion === 'asientos').puedeAcceder).toBe(true);
  });
});
