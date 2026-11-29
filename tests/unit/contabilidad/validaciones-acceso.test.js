import { describe, it, expect } from 'vitest';
import {
  mensajesAcceso,
  validarFormatoRUT,
  validarCredenciales
} from '../../../src/contabilidad/validaciones-acceso.js';

describe('mensajes de acceso', () => {
  it('fija los textos exactos del contrato', () => {
    expect(mensajesAcceso.credencialesInvalidas).toBe('RUT o contraseña incorrectos');
    expect(mensajesAcceso.usuarioInactivo).toBe('Usuario inactivo. Contacta al administrador.');
    expect(mensajesAcceso.rolInvalido).toBe('El usuario no tiene un rol válido asignado.');
    expect(mensajesAcceso.camposObligatorios).toBe('Ingresa RUT y contraseña.');
    expect(mensajesAcceso.rutInvalido).toBe('El RUT ingresado no es válido');
  });
});

describe('formato de RUT', () => {
  it('acepta la estructura chilena sin comprobar autenticidad', () => {
    expect(validarFormatoRUT('11.111.111-1')).toBe(true);
    expect(validarFormatoRUT('111111111')).toBe(true);
    expect(validarFormatoRUT('1.111.119-K')).toBe(true);
    expect(validarFormatoRUT('1111119k')).toBe(true);
    expect(validarFormatoRUT('11.111.111-2')).toBe(true);
    expect(validarFormatoRUT('123456')).toBe(false);
    expect(validarFormatoRUT('1111111111')).toBe(false);
    expect(validarFormatoRUT('11.111.111-x')).toBe(false);
    expect(validarFormatoRUT('')).toBe(false);
  });
});

describe('validación de credenciales', () => {
  it('acepta credenciales completas y devuelve la forma normalizada', () => {
    expect(validarCredenciales('11.111.111-1', 'Admin2026!')).toEqual({
      valido: true,
      mensaje: '',
      errores: {},
      rutNormalizado: '111111111'
    });
  });

  it('rechaza el dígito verificador con mensaje específico', () => {
    const resultado = validarCredenciales('11.111.111-2', 'Admin2026!');
    expect(resultado.valido).toBe(false);
    expect(resultado.mensaje).toBe('El RUT ingresado no es válido');
    expect(resultado.errores.rut).toBe('El RUT ingresado no es válido');
  });

  it('señala los campos obligatorios', () => {
    expect(validarCredenciales('', '')).toEqual({
      valido: false,
      mensaje: 'Ingresa RUT y contraseña.',
      errores: {
        rut: 'Ingresa el RUT.',
        contraseña: 'Ingresa la contraseña.'
      }
    });
    expect(validarCredenciales('', 'Admin2026!').errores).toEqual({ rut: 'Ingresa el RUT.' });
    expect(validarCredenciales('11.111.111-1', '').errores).toEqual({ contraseña: 'Ingresa la contraseña.' });
  });
});
