import { describe, expect, it } from 'vitest';
import {
  aCentavos, formatearCLP, formatearCLPCompacto, obtenerPesos, sumarCentavos
} from '../../../src/contabilidad/dinero.js';

describe('dinero', () => {
  it('convierte importes en pesos a centavos enteros', () => {
    expect(aCentavos('1500')).toBe(150000);
    expect(aCentavos('1.50')).toBe(150);
    expect(aCentavos('0,05'.replace(',', '.'))).toBe(5);
    expect(aCentavos(2500)).toBe(250000);
    expect(aCentavos('-12.34')).toBe(-1234);
    expect(aCentavos('-0.01')).toBe(-1);
  });

  it('rechaza importes con más de dos decimales y valores no finitos', () => {
    expect(() => aCentavos('1.234')).toThrow('más de dos decimales');
    expect(() => aCentavos('abc')).toThrow('más de dos decimales');
    expect(() => aCentavos(Number.NaN)).toThrow('no es válido');
    expect(() => aCentavos(Number.POSITIVE_INFINITY)).toThrow('no es válido');
  });

  it('suma centavos sin pérdida por coma flotante', () => {
    expect(sumarCentavos([100, 200, 700])).toBe(1000);
    expect(sumarCentavos(['0.10', '0.20', 70])).toBe(100);
    expect(sumarCentavos([])).toBe(0);
    expect(() => sumarCentavos([Number.NaN])).toThrow('no es válido');
  });

  it('formatea CLP sin decimales con separador chileno', () => {
    expect(formatearCLP(10500000)).toBe('$105.000');
    expect(formatearCLP(-500000)).toBe('-$5.000');
    expect(formatearCLP(0)).toBe('$0');
    expect(formatearCLP(150)).toBe('$1');
    expect(obtenerPesos(10500000)).toBe(105000);
  });

  it('formatea importes compactos', () => {
    expect(formatearCLPCompacto(10500000)).toBe('$105 mil');
    expect(formatearCLPCompacto(250000000)).toBe('$2,5 millón');
    expect(formatearCLPCompacto(-500000)).toBe('-$5 mil');
    expect(formatearCLPCompacto(150)).toBe('$1');
  });
});
