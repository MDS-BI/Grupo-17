import { describe, it, expect } from 'vitest';
import { validarCuenta } from '../../../src/contabilidad/validaciones-cuentas.js';

function cuenta(cambios = {}) {
  return {
    codigo: '1010',
    nombre: 'Caja',
    tipo: 'activo',
    naturaleza: 'deudora',
    ...cambios
  };
}

describe('validación de cuentas', () => {
  it('acepta las combinaciones coherentes de tipo y naturaleza', () => {
    const combinaciones = [
      ['activo', 'deudora'],
      ['gasto', 'deudora'],
      ['pasivo', 'acreedora'],
      ['patrimonio', 'acreedora'],
      ['ingreso', 'acreedora']
    ];

    for (const [tipo, naturaleza] of combinaciones) {
      expect(validarCuenta(cuenta({ tipo, naturaleza }), [])).toEqual({ valido: true, errores: {} });
    }
  });

  it('señala todos los campos obligatorios', () => {
    expect(validarCuenta({}, [])).toEqual({
      valido: false,
      errores: {
        codigo: 'Ingresa el código de la cuenta.',
        nombre: 'Ingresa el nombre de la cuenta.',
        tipo: 'Selecciona un tipo de cuenta válido.',
        naturaleza: 'Selecciona una naturaleza válida.'
      }
    });
    expect(validarCuenta(cuenta(), []).valido).toBe(true);
  });

  it('trata los espacios como campos vacíos', () => {
    const resultado = validarCuenta(cuenta({ codigo: '   ', nombre: '  ' }), []);
    expect(resultado.errores).toEqual({
      codigo: 'Ingresa el código de la cuenta.',
      nombre: 'Ingresa el nombre de la cuenta.'
    });
  });

  it('rechaza tipo fuera del conjunto cerrado', () => {
    expect(validarCuenta(cuenta({ tipo: 'capital', naturaleza: 'acreedora' }), [])).toEqual({
      valido: false,
      errores: { tipo: 'Selecciona un tipo de cuenta válido.' }
    });
  });

  it('rechaza naturaleza fuera del conjunto cerrado', () => {
    expect(validarCuenta(cuenta({ naturaleza: 'mixta' }), [])).toEqual({
      valido: false,
      errores: { naturaleza: 'Selecciona una naturaleza válida.' }
    });
  });

  it('rechaza una naturaleza incoherente con el tipo', () => {
    expect(validarCuenta(cuenta({ naturaleza: 'acreedora' }), [])).toEqual({
      valido: false,
      errores: { naturaleza: 'La naturaleza no corresponde al tipo de la cuenta.' }
    });
    expect(validarCuenta(cuenta({ tipo: 'pasivo', naturaleza: 'deudora' }), []).valido).toBe(false);
  });

  it('rechaza código duplicado', () => {
    const existentes = [cuenta({ id: 'cta-1010' })];
    expect(validarCuenta(cuenta(), existentes)).toEqual({
      valido: false,
      errores: { codigo: 'El código de la cuenta ya está registrado.' }
    });
  });

  it('permite conservar el código al editar la misma cuenta', () => {
    const existentes = [cuenta({ id: 'cta-1010' })];
    expect(validarCuenta(cuenta({ id: 'cta-1010', nombre: 'Caja general' }), existentes)).toEqual({
      valido: true,
      errores: {}
    });
  });

  it('no excluye de la duplicidad a cuentas sin identificador', () => {
    const existentes = [cuenta()];
    expect(validarCuenta(cuenta({ id: 'cta-nueva' }), existentes).valido).toBe(false);
  });

  it('normaliza espacios al comparar el código', () => {
    expect(validarCuenta(cuenta({ codigo: ' 1010 ' }), [cuenta({ id: 'cta-1010' })]).valido).toBe(false);
    expect(validarCuenta(cuenta({ codigo: ' 1010 ', nombre: ' Caja ' }), []).valido).toBe(true);
  });

  it('tolera listas ausentes o mal formadas', () => {
    expect(validarCuenta(cuenta(), null)).toEqual({ valido: true, errores: {} });
    expect(validarCuenta(cuenta(), [null, undefined])).toEqual({ valido: true, errores: {} });
    expect(validarCuenta(null, [])).toEqual({
      valido: false,
      errores: {
        codigo: 'Ingresa el código de la cuenta.',
        nombre: 'Ingresa el nombre de la cuenta.',
        tipo: 'Selecciona un tipo de cuenta válido.',
        naturaleza: 'Selecciona una naturaleza válida.'
      }
    });
  });
});
