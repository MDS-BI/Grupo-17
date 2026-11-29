import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const estado = vi.hoisted(() => ({ usuarios: undefined, roles: undefined, sesion: undefined }));

vi.mock('../../../src/contabilidad/almacenamiento.js', () => ({
  cargarColeccion: (nombre, valorPorDefecto = []) => {
    const valor = estado[nombre];
    return valor === undefined || valor === null ? valorPorDefecto : valor;
  },
  leerSesion: () => estado.sesion ?? null,
  guardarSesion: (sesion) => {
    estado.sesion = JSON.parse(JSON.stringify(sesion));
  },
  borrarSesion: () => {
    estado.sesion = null;
  }
}), { virtual: true });

import {
  iniciarSesion,
  cerrarSesion,
  obtenerSesionActiva,
  crearSesion,
  obtenerPanelInicio,
  obtenerPermisos,
  puedeAcceder,
  puedeEjecutar
} from '../../../src/contabilidad/sesion.js';
import { crearUsuarios } from '../../../src/contabilidad/usuarios.js';
import { crearRoles } from '../../../src/contabilidad/roles.js';

beforeEach(() => {
  estado.usuarios = undefined;
  estado.roles = undefined;
  estado.sesion = null;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('inicio de sesión', () => {
  it('crea y persiste la sesión del administrador con una copia de permisos', () => {
    const resultado = iniciarSesion('11111111-1', 'Admin2026!', '2026-10-01T10:00:00.000Z');
    expect(resultado.error).toBeUndefined();
    expect(resultado.sesion).toMatchObject({
      id: 'ses-1',
      usuarioRut: '11.111.111-1',
      usuarioNombre: 'Administrador financiero',
      rolId: 'administrador',
      panelInicio: 'integral',
      estado: 'autenticada',
      iniciadaEn: '2026-10-01T10:00:00.000Z'
    });
    expect(resultado.sesion.permisos.length).toBeGreaterThan(0);
    expect(estado.sesion).toEqual(resultado.sesion);
    expect(obtenerSesionActiva()).toEqual(resultado.sesion);
    expect(obtenerPanelInicio()).toBe('integral');
    expect(obtenerPermisos('cuentas').acceso).toBe('gestionar');
    expect(puedeAcceder('cuentas')).toBe(true);
    expect(puedeAcceder('entidades')).toBe(false);
    expect(puedeEjecutar('cargarDatos')).toBe(true);
  });

  it('acepta la fecha inyectada como día y la conserva en la marca', () => {
    const resultado = iniciarSesion('22.222.222-2', 'Contador2026!', '2026-10-01');
    expect(resultado.sesion.iniciadaEn).toBe('2026-10-01T00:00:00.000Z');
    expect(resultado.sesion.panelInicio).toBe('contable');
  });

  it('usa la fecha del sistema cuando no se inyecta', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-01T10:30:00.000Z'));
    const resultado = iniciarSesion('33.333.333-3', 'Tesorero2026!');
    expect(resultado.sesion.iniciadaEn.startsWith('2026-10-01')).toBe(true);
    expect(resultado.sesion.panelInicio).toBe('tesoreria');
  });

  it('rechaza credenciales desconocidas con el mensaje exacto', () => {
    expect(iniciarSesion('1.111.119-K', 'Cualquiera2026!')).toMatchObject({
      error: 'RUT o contraseña incorrectos'
    });
    expect(iniciarSesion('11.111.111-1', 'admin2026!')).toMatchObject({
      error: 'RUT o contraseña incorrectos'
    });
    expect(estado.sesion).toBeNull();
  });

  it('rechaza un dígito verificador inválido antes que credenciales', () => {
    expect(iniciarSesion('11.111.111-2', 'Admin2026!')).toMatchObject({
      error: 'El RUT ingresado no es válido'
    });
    expect(estado.sesion).toBeNull();
  });

  it('exige ambos campos con su mensaje exacto', () => {
    const resultado = iniciarSesion('', '');
    expect(resultado.error).toBe('Ingresa RUT y contraseña.');
    expect(resultado.errores).toEqual({
      rut: 'Ingresa el RUT.',
      contraseña: 'Ingresa la contraseña.'
    });
    expect(estado.sesion).toBeNull();
  });

  it('avisa qué campo falta cuando uno solo está ausente', () => {
    expect(iniciarSesion('', 'Admin2026!').error).toBe('Ingresa el RUT.');
    expect(iniciarSesion('11.111.111-1', '').error).toBe('Ingresa la contraseña.');
    expect(estado.sesion).toBeNull();
  });

  it('rechaza usuarios inactivos y roles inválidos con mensajes exactos', () => {
    estado.usuarios = [{ ...crearUsuarios()[0], activo: false }];
    expect(iniciarSesion('11.111.111-1', 'Admin2026!')).toMatchObject({
      error: 'Usuario inactivo. Contacta al administrador.'
    });
    expect(estado.sesion).toBeNull();

    estado.usuarios = [{ ...crearUsuarios()[0], rol_id: 'inexistente' }];
    expect(iniciarSesion('11.111.111-1', 'Admin2026!')).toMatchObject({
      error: 'El usuario no tiene un rol válido asignado.'
    });
    expect(estado.sesion).toBeNull();
  });
});

describe('cierre y consulta de sesión', () => {
  it('cierra la sesión y bloquea el acceso posterior', () => {
    iniciarSesion('44.444.444-4', 'Auditor2026!', '2026-10-01');
    expect(puedeAcceder('reportes')).toBe(true);
    expect(cerrarSesion()).toBe(true);
    expect(obtenerSesionActiva()).toBeNull();
    expect(obtenerPanelInicio()).toBe('');
    expect(obtenerPermisos('reportes')).toBeNull();
    expect(puedeAcceder('reportes')).toBe(false);
    expect(puedeEjecutar('cerrarSesion')).toBe(false);
  });

  it('devuelve todas las opciones cuando no se indica sección', () => {
    iniciarSesion('22.222.222-2', 'Contador2026!', '2026-10-01');
    const permisos = obtenerPermisos();
    expect(Array.isArray(permisos)).toBe(true);
    expect(permisos.some((permiso) => permiso.seccion === 'reportes')).toBe(true);
  });
});

describe('creación directa de sesión', () => {
  it('copia permisos y panel del rol sin conservar la contraseña', () => {
    const rol = crearRoles()[0];
    const sesion = crearSesion(crearUsuarios()[0], rol, 'ses-prueba', '2026-10-01');
    rol.permisos[1].acciones.push('otra');
    expect(sesion.id).toBe('ses-prueba');
    expect(sesion.permisos[1].acciones).not.toContain('otra');
    expect(sesion.panelInicio).toBe('integral');
    expect(Object.hasOwn(sesion, 'contraseña')).toBe(false);
  });
});
