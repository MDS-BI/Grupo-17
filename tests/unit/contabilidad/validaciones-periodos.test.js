import { describe, it, expect } from 'vitest';
import { validarPeriodo } from '../../../src/contabilidad/validaciones-periodos.js';

const base = () => [
  { id: 'per-1', nombre: '2026-09', fechaInicio: '2026-09-01', fechaFin: '2026-09-30', estado: 'cerrado', cerradoPor: '111111111', cerradoEn: '2026-10-01T00:00:00.000Z' },
  { id: 'per-2', nombre: '2026-10', fechaInicio: '2026-10-01', fechaFin: '2026-10-31', estado: 'abierto', cerradoPor: '', cerradoEn: '' }
];

describe('validarPeriodo', () => {
  it('acepta un periodo válido sin solapamiento', () => {
    const resultado = validarPeriodo(
      { nombre: '2026-11', fechaInicio: '2026-11-01', fechaFin: '2026-11-30', estado: 'abierto' },
      base(),
      '2026-10-01'
    );
    expect(resultado).toEqual({ valido: true, errores: {} });
  });

  it('rechaza campos obligatorios', () => {
    const resultado = validarPeriodo({}, [], '2026-10-01');
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.nombre).toBeTruthy();
    expect(resultado.errores.fechaInicio).toBeTruthy();
    expect(resultado.errores.fechaFin).toBeTruthy();
  });

  it('rechaza fechas inválidas y rango invertido', () => {
    const invalida = validarPeriodo({ nombre: 'X', fechaInicio: '2026-10-32', fechaFin: 'mala' }, [], '2026-10-01');
    expect(invalida.valido).toBe(false);
    expect(invalida.errores.fechaInicio).toBeTruthy();
    expect(invalida.errores.fechaFin).toBeTruthy();
    const invertida = validarPeriodo({ nombre: 'X', fechaInicio: '2026-11-30', fechaFin: '2026-11-01' }, [], '2026-10-01');
    expect(invertida.valido).toBe(false);
    expect(invertida.errores.fechaFin).toBeTruthy();
  });

  it('rechaza solapamiento con otro periodo', () => {
    const resultado = validarPeriodo(
      { nombre: 'Solapa', fechaInicio: '2026-10-15', fechaFin: '2026-11-15', estado: 'abierto' },
      base(),
      '2026-10-01'
    );
    expect(resultado.valido).toBe(false);
    expect(Object.keys(resultado.errores).length).toBeGreaterThan(0);
  });

  it('ignora el propio periodo al actualizar', () => {
    const resultado = validarPeriodo(
      { id: 'per-2', nombre: '2026-10', fechaInicio: '2026-10-01', fechaFin: '2026-10-31', estado: 'abierto' },
      base(),
      '2026-10-01'
    );
    expect(resultado.valido).toBe(true);
  });

  it('rechaza estado inválido', () => {
    const resultado = validarPeriodo(
      { nombre: '2026-11', fechaInicio: '2026-11-01', fechaFin: '2026-11-30', estado: 'otro' },
      base(),
      '2026-10-01'
    );
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.estado).toBeTruthy();
  });
});
