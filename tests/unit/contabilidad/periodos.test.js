import { describe, it, expect } from 'vitest';
import {
  crearPeriodo,
  actualizarPeriodo,
  eliminarPeriodo,
  listarPeriodos,
  obtenerPeriodo,
  cerrarPeriodo,
  periodoPorFecha,
  periodoAbiertoPorFecha,
  validarEscrituraPeriodo
} from '../../../src/contabilidad/periodos.js';

const base = () => [
  { id: 'per-1', nombre: '2026-09', fechaInicio: '2026-09-01', fechaFin: '2026-09-30', estado: 'cerrado', cerradoPor: '111111111', cerradoEn: '2026-10-01T00:00:00.000Z' },
  { id: 'per-2', nombre: '2026-10', fechaInicio: '2026-10-01', fechaFin: '2026-10-31', estado: 'abierto', cerradoPor: '', cerradoEn: '' }
];

describe('crearPeriodo', () => {
  it('crea periodo abierto con valores por defecto', () => {
    const resultado = crearPeriodo({ nombre: '2026-11', fechaInicio: '2026-11-01', fechaFin: '2026-11-30' }, base(), '2026-10-01');
    expect(resultado.errores).toEqual({});
    expect(resultado.periodo).toMatchObject({
      nombre: '2026-11',
      fechaInicio: '2026-11-01',
      fechaFin: '2026-11-30',
      estado: 'abierto',
      cerradoPor: '',
      cerradoEn: ''
    });
    expect(typeof resultado.periodo.id).toBe('string');
    expect(resultado.periodo.id.length).toBeGreaterThan(0);
  });

  it('no crea periodos inválidos', () => {
    const resultado = crearPeriodo({ nombre: '', fechaInicio: '2026-11-01', fechaFin: '2026-10-01' }, base(), '2026-10-01');
    expect(resultado.periodo).toBeNull();
    expect(Object.keys(resultado.errores).length).toBeGreaterThan(0);
  });
});

describe('actualizarPeriodo', () => {
  it('actualiza un periodo abierto', () => {
    const resultado = actualizarPeriodo('per-2', { nombre: 'Octubre 2026' }, base(), '2026-10-01');
    expect(resultado.errores).toEqual({});
    expect(resultado.periodo.nombre).toBe('Octubre 2026');
    expect(resultado.periodo.id).toBe('per-2');
  });

  it('no actualiza periodo cerrado o inexistente', () => {
    expect(actualizarPeriodo('per-1', { nombre: 'X' }, base(), '2026-10-01').periodo).toBeNull();
    expect(actualizarPeriodo('per-x', { nombre: 'X' }, base(), '2026-10-01').periodo).toBeNull();
  });
});

describe('eliminarPeriodo', () => {
  it('elimina periodo existente y reporta inexistente', () => {
    expect(eliminarPeriodo('per-2', base(), '2026-10-01')).toEqual({ eliminado: true, errores: {} });
    const fallo = eliminarPeriodo('per-x', base(), '2026-10-01');
    expect(fallo.eliminado).toBe(false);
    expect(Object.keys(fallo.errores).length).toBeGreaterThan(0);
  });
});

describe('listarPeriodos y obtenerPeriodo', () => {
  it('lista por fechaInicio y obtiene por id', () => {
    const lista = listarPeriodos([base()[1], base()[0]]);
    expect(lista.map((p) => p.id)).toEqual(['per-1', 'per-2']);
    expect(obtenerPeriodo('per-2', base()).nombre).toBe('2026-10');
    expect(obtenerPeriodo('per-x', base())).toBeNull();
  });
});

describe('cerrarPeriodo', () => {
  it('cierra un periodo abierto con fecha inyectable', () => {
    const resultado = cerrarPeriodo('per-2', base(), '2026-10-31');
    expect(resultado.errores).toEqual({});
    expect(resultado.periodo.estado).toBe('cerrado');
    expect(resultado.periodo.cerradoEn).toBe('2026-10-31');
  });

  it('no cierra un periodo ya cerrado', () => {
    const resultado = cerrarPeriodo('per-1', base(), '2026-10-31');
    expect(resultado.periodo).toBeNull();
    expect(Object.keys(resultado.errores).length).toBeGreaterThan(0);
  });

  it('no cierra periodo inexistente', () => {
    const resultado = cerrarPeriodo('per-x', base(), '2026-10-31');
    expect(resultado.periodo).toBeNull();
    expect(Object.keys(resultado.errores).length).toBeGreaterThan(0);
  });
});

describe('periodoPorFecha y periodoAbiertoPorFecha', () => {
  it('encuentra periodo que contiene la fecha', () => {
    expect(periodoPorFecha(base(), '2026-10-15').id).toBe('per-2');
    expect(periodoPorFecha(base(), '2026-11-15')).toBeNull();
  });

  it('devuelve solo periodo abierto por fecha', () => {
    expect(periodoAbiertoPorFecha(base(), '2026-10-15').id).toBe('per-2');
    expect(periodoAbiertoPorFecha(base(), '2026-09-15')).toBeNull();
    expect(periodoAbiertoPorFecha(base(), '2026-11-15')).toBeNull();
  });
});

describe('validarEscrituraPeriodo', () => {
  it('permite escritura en periodo abierto', () => {
    expect(validarEscrituraPeriodo(base(), '2026-10-15', '2026-10-01')).toEqual({ valido: true, errores: {} });
  });

  it('bloquea escritura en periodo cerrado con mensaje exacto', () => {
    const resultado = validarEscrituraPeriodo(base(), '2026-09-15', '2026-10-01');
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.periodo).toBe('El periodo está cerrado y no permite registrar ni modificar movimientos.');
  });

  it('bloquea escritura cuando no hay periodo para la fecha', () => {
    const resultado = validarEscrituraPeriodo(base(), '2026-11-15', '2026-10-01');
    expect(resultado.valido).toBe(false);
    expect(Object.keys(resultado.errores).length).toBeGreaterThan(0);
  });

  it('rechaza fecha inválida', () => {
    const resultado = validarEscrituraPeriodo(base(), 'mala', '2026-10-01');
    expect(resultado.valido).toBe(false);
  });
});
