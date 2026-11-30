import { beforeEach, describe, expect, it } from 'vitest';
import { instalarAlmacen } from '../../setup/contabilidad.js';
import { iniciarSesion, cerrarSesion, obtenerSesion, puedeEjecutar, obtenerPanelInicio } from '../../../src/contabilidad/sesion.js';
import { obtenerRoles, obtenerRol } from '../../../src/contabilidad/roles.js';
import { obtenerUsuarios } from '../../../src/contabilidad/usuarios.js';

beforeEach(() => {
  instalarAlmacen();
});

describe('acceso y roles de demostración', () => {
  it('expone cuatro usuarios y cuatro roles', () => {
    expect(obtenerUsuarios()).toHaveLength(4);
    expect(obtenerRoles().map((rol) => rol.id)).toEqual(['administrador', 'contador', 'tesorero', 'auditor']);
  });

  it('inicia sesión con credenciales de demostración', () => {
    const resultado = iniciarSesion('11.111.111-1', 'Admin2026!');
    expect(resultado.ok).toBe(true);
    expect(resultado.sesion.rolId).toBe('administrador');
    expect(resultado.sesion.rutVisible).toBe('11.111.111-1');
    expect(obtenerSesion().estado).toBe('autenticada');
    expect(obtenerPanelInicio(resultado.sesion)).toBe('integral');
  });

  it('rechaza credenciales inválidas', () => {
    const resultado = iniciarSesion('11.111.111-1', 'incorrecta');
    expect(resultado.ok).toBe(false);
    expect(resultado.mensaje).toBe('RUT o contraseña incorrectos');
    expect(obtenerSesion()).toBe(null);
  });

  it('respeta permisos por rol', () => {
    iniciarSesion('33.333.333-3', 'Tesorero2026!');
    expect(puedeEjecutar('cargarDatos', 'datosDemo')).toBe(false);
    expect(puedeEjecutar('exportarExcel', 'reportes')).toBe(false);
    cerrarSesion();
    iniciarSesion('44.444.444-4', 'Auditor2026!');
    expect(obtenerRol('auditor').nombre).toBeTruthy();
    expect(puedeEjecutar('exportarPdf', 'reportes')).toBe(true);
  });
});
