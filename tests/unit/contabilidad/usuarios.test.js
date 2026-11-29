import { describe, it, expect } from 'vitest';
import {
  USUARIOS_SEMILLA,
  crearUsuarios,
  normalizarRUT,
  validarDigitoVerificador,
  formatearRUT,
  crearUsuario
} from '../../../src/contabilidad/usuarios.js';

describe('usuarios de demostración', () => {
  it('define cuatro credenciales fijas con normalización y rol', () => {
    expect(USUARIOS_SEMILLA).toHaveLength(4);
    expect(USUARIOS_SEMILLA.map((usuario) => usuario.rol_id)).toEqual([
      'administrador',
      'contador',
      'tesorero',
      'auditor'
    ]);
    expect(USUARIOS_SEMILLA[0]).toEqual({
      rut: '11.111.111-1',
      rutNormalizado: '111111111',
      nombre: 'Administrador financiero',
      contraseña: 'Admin2026!',
      rol_id: 'administrador',
      activo: true
    });
    expect(USUARIOS_SEMILLA[1].contraseña).toBe('Contador2026!');
    expect(USUARIOS_SEMILLA[2].contraseña).toBe('Tesorero2026!');
    expect(USUARIOS_SEMILLA[3].contraseña).toBe('Auditor2026!');
  });

  it('devuelve copias independientes de la semilla', () => {
    const usuarios = crearUsuarios();
    usuarios[0].nombre = 'Otro nombre';
    expect(USUARIOS_SEMILLA[0].nombre).toBe('Administrador financiero');
    expect(crearUsuarios()[0]).not.toBe(crearUsuarios()[0]);
  });
});

describe('normalización y validación de RUT', () => {
  it('elimina puntos, guion y normaliza la letra k', () => {
    expect(normalizarRUT('11.111.111-1')).toBe('111111111');
    expect(normalizarRUT('111111111')).toBe('111111111');
    expect(normalizarRUT('1.111.119-K')).toBe('1111119k');
    expect(normalizarRUT('1.111.119-k')).toBe('1111119k');
    expect(normalizarRUT('')).toBe('');
  });

  it('comprueba el dígito verificador con la regla chilena', () => {
    for (const usuario of USUARIOS_SEMILLA) {
      expect(validarDigitoVerificador(usuario.rut)).toBe(true);
      expect(validarDigitoVerificador(usuario.rutNormalizado)).toBe(true);
    }
    expect(validarDigitoVerificador('1.111.119-K')).toBe(true);
    expect(validarDigitoVerificador('11.111.111-2')).toBe(false);
    expect(validarDigitoVerificador('1.111.119-9')).toBe(false);
    expect(validarDigitoVerificador('123')).toBe(false);
  });

  it('formatea con puntos, guion y letra mayúscula', () => {
    expect(formatearRUT('111111111')).toBe('11.111.111-1');
    expect(formatearRUT('11.111.111-1')).toBe('11.111.111-1');
    expect(formatearRUT('1111119k')).toBe('1.111.119-K');
    expect(formatearRUT('1.111.119-K')).toBe('1.111.119-K');
    expect(formatearRUT('')).toBe('');
  });
});

describe('creación de usuarios', () => {
  it('construye la forma canónica y aplica valores por defecto', () => {
    expect(crearUsuario({
      rut: '111111111',
      nombre: 'Nuevo usuario',
      contraseña: 'Clave2026!',
      rol_id: 'contador'
    })).toEqual({
      rut: '11.111.111-1',
      rutNormalizado: '111111111',
      nombre: 'Nuevo usuario',
      contraseña: 'Clave2026!',
      rol_id: 'contador',
      activo: true
    });
  });

  it('respeta un RUT normalizado explícito y la desactivación', () => {
    const usuario = crearUsuario({
      rut: '11.111.111-1',
      rutNormalizado: '111111111',
      rolId: 'auditor',
      activo: false
    });
    expect(usuario.rol_id).toBe('auditor');
    expect(usuario.activo).toBe(false);
  });
});
