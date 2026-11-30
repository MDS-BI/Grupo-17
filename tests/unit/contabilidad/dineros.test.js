import { describe, expect, it } from 'vitest';
import { aCentavos, centavosAUnidades, formatearCLP, formatearCLPCompacto, sumarCentavos, validarImporte } from '../../../src/contabilidad/dinero.js';

describe('manejo de dinero en centavos', () => {
  it('convierte pesos a centavos como enteros', () => {
    expect(aCentavos(0)).toBe(0);
    expect(aCentavos(1)).toBe(100);
    expect(aCentavos('1234,56')).toBe(123456);
    expect(aCentavos('1.234.567,89')).toBe(123456789);
  });

  it('rechaza importes inválidos y fracciones de centavo', () => {
    expect(() => aCentavos('abc')).toThrow();
    expect(() => aCentavos('1,235')).toThrow();
    expect(validarImporte('10,50')).toBe(true);
    expect(validarImporte('10,505')).toBe(false);
  });

  it('suma centavos sin usar coma flotante', () => {
    expect(sumarCentavos([100, 200, 300])).toBe(600);
    expect(sumarCentavos(100, 200)).toBe(300);
  });

  it('formatea valores en CLP', () => {
    expect(formatearCLP(500000)).toBe('$5.000');
    expect(formatearCLP(-150000)).toBe('-$1.500');
    expect(centavosAUnidades(123456)).toBe(1234.56);
    expect(formatearCLPCompacto(123456789)).toMatch(/Millones|CLP|\$/);
  });
});
