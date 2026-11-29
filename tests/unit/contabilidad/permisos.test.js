import { describe, it, expect } from 'vitest';
import { crearRoles } from '../../../src/contabilidad/roles.js';
import {
  puedeAcceder,
  puedeEjecutar,
  obtenerPermiso,
  obtenerPermisos,
  opcionesDeMenu,
  puedeCerrarPeriodo,
  puedeVerAuditoria,
  puedeExportar,
  puedeVerAlertas
} from '../../../src/contabilidad/permisos.js';

function sesionDe(rolId) {
  const rol = crearRoles().find((entrada) => entrada.id === rolId);
  return {
    id: 'ses-1',
    usuarioRut: '11.111.111-1',
    rolId: rol.id,
    permisos: rol.permisos.map((permiso) => ({ ...permiso, acciones: [...permiso.acciones] })),
    panelInicio: rol.panelInicio,
    estado: 'autenticada'
  };
}

describe('matriz de acceso por rol', () => {
  it('otorga a cada rol únicamente sus secciones', () => {
    const accesos = {
      administrador: ['panel', 'resumen', 'cuentas', 'asientos', 'pagos', 'periodos', 'reportes'],
      contador: ['panel', 'resumen', 'cuentas', 'asientos', 'reportes'],
      tesorero: ['panel', 'pagos'],
      auditor: ['panel', 'reportes']
    };
    for (const [rolId, permitidas] of Object.entries(accesos)) {
      const sesion = sesionDe(rolId);
      for (const seccion of permitidas) {
        expect(puedeAcceder(seccion, sesion), `${rolId}/${seccion}`).toBe(true);
      }
      for (const seccion of ['entidades', 'documentos', 'busqueda', 'datosDemo', 'auditoria', 'alertas']) {
        expect(puedeAcceder(seccion, sesion), `${rolId}/${seccion}`).toBe(false);
      }
    }
  });

  it('devuelve permisos copiados y nunca expone secciones excluidas', () => {
    const sesion = sesionDe('administrador');
    const permisos = obtenerPermisos(sesion);
    permisos[1].acciones.push('otra');
    expect(obtenerPermiso('cuentas', sesion).acciones).not.toContain('otra');
    expect(obtenerPermiso('entidades', sesion)).toMatchObject({
      seccion: 'entidades',
      acceso: 'noDisponible',
      visibleEnMenu: false
    });
    expect(obtenerPermiso('inexistente', sesion)).toBeNull();
  });

  it('deriva el menú sin acciones ni secciones excluidas', () => {
    expect(opcionesDeMenu(sesionDe('administrador')).map((opcion) => opcion.seccion)).toEqual([
      'panel',
      'resumen',
      'cuentas',
      'asientos',
      'pagos',
      'periodos',
      'reportes'
    ]);
    expect(opcionesDeMenu(sesionDe('contador')).map((opcion) => opcion.seccion)).toEqual([
      'panel',
      'resumen',
      'cuentas',
      'asientos',
      'reportes'
    ]);
    expect(opcionesDeMenu(sesionDe('tesorero')).map((opcion) => opcion.seccion)).toEqual(['panel', 'pagos']);
    expect(opcionesDeMenu(sesionDe('auditor')).map((opcion) => opcion.seccion)).toEqual(['panel', 'reportes']);
    expect(opcionesDeMenu(null)).toEqual([]);
  });
});

describe('acciones permitidas', () => {
  it('reconoce acciones globales del panel', () => {
    expect(puedeEjecutar('cargarDatos', sesionDe('administrador'))).toBe(true);
    expect(puedeEjecutar('restablecerDatos', sesionDe('administrador'))).toBe(true);
    expect(puedeEjecutar('cerrarSesion', sesionDe('auditor'))).toBe(true);
    expect(puedeEjecutar('cargarDatos', sesionDe('contador'))).toBe(false);
  });

  it('restringe acciones por sección', () => {
    expect(puedeEjecutar('crear', sesionDe('contador'), 'cuentas')).toBe(true);
    expect(puedeEjecutar('crear', sesionDe('tesorero'), 'pagos')).toBe(true);
    expect(puedeEjecutar('eliminar', sesionDe('tesorero'), 'pagos')).toBe(false);
    expect(puedeEjecutar('crear', sesionDe('auditor'), 'reportes')).toBe(false);
    expect(puedeEjecutar('crear', sesionDe('tesorero'), 'cuentas')).toBe(false);
    expect(puedeEjecutar('crear', sesionDe('administrador'))).toBe(true);
  });

  it('limita cierre, auditoría, exportación y alertas', () => {
    expect(puedeCerrarPeriodo(sesionDe('administrador'))).toBe(true);
    expect(puedeEjecutar('cerrarPeriodo', sesionDe('administrador'))).toBe(true);
    for (const rolId of ['contador', 'tesorero', 'auditor']) {
      expect(puedeCerrarPeriodo(sesionDe(rolId))).toBe(false);
    }
    expect(puedeVerAuditoria(sesionDe('auditor'))).toBe(true);
    expect(puedeVerAuditoria(sesionDe('administrador'))).toBe(false);
    expect(puedeExportar(sesionDe('administrador'))).toBe(true);
    expect(puedeExportar(sesionDe('contador'))).toBe(true);
    expect(puedeExportar(sesionDe('auditor'))).toBe(true);
    expect(puedeExportar(sesionDe('tesorero'))).toBe(false);
    expect(puedeVerAlertas(sesionDe('tesorero'))).toBe(true);
    expect(puedeVerAlertas(sesionDe('administrador'))).toBe(false);
  });

  it('bloquea cualquier acción sin sesión vigente', () => {
    expect(puedeEjecutar('crear', null)).toBe(false);
    expect(puedeAcceder('cuentas', null)).toBe(false);
    expect(puedeAcceder('cuentas', { rolId: 'administrador', permisos: [], estado: 'cerrada' })).toBe(false);
  });
});
