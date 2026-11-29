import { describe, it, expect } from 'vitest';
import {
  ROLES_SEMILLA,
  crearRoles,
  PANEL_POR_ROL,
  MATRIZ_PERMISOS
} from '../../../src/contabilidad/roles.js';

describe('catálogo de roles', () => {
  it('define los cuatro roles con panel, nombre y acciones propias', () => {
    expect(ROLES_SEMILLA.map((rol) => rol.id)).toEqual([
      'administrador',
      'contador',
      'tesorero',
      'auditor'
    ]);
    expect(ROLES_SEMILLA.map((rol) => rol.nombre)).toEqual([
      'Administrador financiero',
      'Contador',
      'Tesorero',
      'Auditor'
    ]);
    expect(ROLES_SEMILLA.map((rol) => rol.panelInicio)).toEqual([
      'integral',
      'contable',
      'tesoreria',
      'auditoria'
    ]);
    expect(ROLES_SEMILLA[0].accionesPanel).toEqual(['cargarDatos', 'restablecerDatos', 'cerrarSesion']);
    expect(ROLES_SEMILLA.slice(1).every((rol) => rol.accionesPanel.includes('cerrarSesion'))).toBe(true);
  });

  it('asigna una entrada por sección del dominio', () => {
    const secciones = [
      'panel',
      'resumen',
      'cuentas',
      'asientos',
      'pagos',
      'periodos',
      'reportes',
      'auditoria',
      'alertas',
      'entidades',
      'documentos',
      'busqueda',
      'datosDemo'
    ];
    for (const rol of ROLES_SEMILLA) {
      expect(rol.permisos.map((permiso) => permiso.seccion)).toEqual(secciones);
    }
  });

  it('devuelve copias independientes de la semilla', () => {
    const roles = crearRoles();
    const cuentasCopia = roles[0].permisos.find((permiso) => permiso.seccion === 'cuentas');
    cuentasCopia.acceso = 'noDisponible';
    cuentasCopia.acciones.push('otra');
    roles[0].accionesPanel.push('otra');
    const cuentasSemilla = ROLES_SEMILLA[0].permisos.find((permiso) => permiso.seccion === 'cuentas');
    expect(cuentasSemilla.acceso).toBe('gestionar');
    expect(cuentasSemilla.acciones).toEqual(['crear', 'editar', 'eliminar']);
    expect(ROLES_SEMILLA[0].accionesPanel).toEqual(['cargarDatos', 'restablecerDatos', 'cerrarSesion']);
  });
});

describe('panel por rol y matriz de permisos', () => {
  it('fija la clave de inicio de cada rol', () => {
    expect(PANEL_POR_ROL).toEqual({
      administrador: 'integral',
      contador: 'contable',
      tesorero: 'tesoreria',
      auditor: 'auditoria'
    });
  });

  it('hace que entidades, documentos y búsqueda nunca estén disponibles', () => {
    for (const [idRol, permisos] of Object.entries(MATRIZ_PERMISOS)) {
      for (const seccion of ['entidades', 'documentos', 'busqueda']) {
        const permiso = permisos.find((entrada) => entrada.seccion === seccion);
        expect(permiso.acceso, `${idRol}/${seccion}`).toBe('noDisponible');
        expect(permiso.acciones, `${idRol}/${seccion}`).toEqual([]);
        expect(permiso.visibleEnMenu, `${idRol}/${seccion}`).toBe(false);
      }
    }
  });

  it('reserva datos de ejemplo al administrador y la consulta de reportes', () => {
    const administrador = MATRIZ_PERMISOS.administrador.find((permiso) => permiso.seccion === 'datosDemo');
    expect(administrador.acciones).toEqual(['cargarDatos', 'restablecerDatos']);
    expect(administrador.visibleEnMenu).toBe(false);
    for (const idRol of ['administrador', 'contador', 'auditor']) {
      const reportes = MATRIZ_PERMISOS[idRol].find((permiso) => permiso.seccion === 'reportes');
      expect(reportes.acceso).toBe('consultar');
      expect(reportes.visibleEnMenu).toBe(true);
    }
  });
});
