import { describe, it, expect } from 'vitest';
import {
  aCentavos,
  aCentavosSeguro,
  centavosAUnidades,
  redondearCentavos,
  sumarCentavos,
  formatearCLP,
  formatearCLPDecimales,
  numeroCompacto
} from '../../../src/contabilidad/dinero.js';

describe('conversión a centavos', () => {
  it('convierte montos enteros, decimales, negativos y formatos chilenos', () => {
    expect(aCentavos(1000)).toBe(100000);
    expect(aCentavos(1234.56)).toBe(123456);
    expect(aCentavos('10.50')).toBe(1050);
    expect(aCentavos('-25.75')).toBe(-2575);
    expect(aCentavos('$1.234,56')).toBe(123456);
    expect(aCentavos('$1.234')).toBe(123400);
    expect(aCentavos('1.234')).toBe(123);
  });

  it('redondea a centavos desde el tercer decimal', () => {
    expect(aCentavos('1.005')).toBe(101);
    expect(aCentavos('1.004')).toBe(100);
  });

  it('rechaza montos inválidos con error y devuelve nulo en la variante segura', () => {
    for (const valor of ['', '   ', 'abc', null, undefined, NaN, Infinity, true, {}]) {
      expect(() => aCentavos(valor)).toThrow('El monto no es válido');
      expect(aCentavosSeguro(valor)).toBeNull();
    }
  });
});

describe('unidades y redondeo', () => {
  it('convierte centavos a unidades sin artefactos de punto flotante', () => {
    expect(centavosAUnidades(123456)).toBe(1234.56);
    expect(centavosAUnidades(-150)).toBe(-1.5);
    expect(centavosAUnidades(0)).toBe(0);
  });

  it('redondea centavos fraccionarios alejando del cero en la mitad', () => {
    expect(redondearCentavos(100.4)).toBe(100);
    expect(redondearCentavos(100.5)).toBe(101);
    expect(redondearCentavos(-100.5)).toBe(-101);
    expect(redondearCentavos(100)).toBe(100);
  });
});

describe('suma de centavos', () => {
  it('suma listas, argumentos sueltos y cantidades negativas', () => {
    expect(sumarCentavos([1050, 250, -300])).toBe(1000);
    expect(sumarCentavos(1000, -250, 500)).toBe(1250);
    expect(sumarCentavos([])).toBe(0);
    expect(sumarCentavos()).toBe(0);
  });

  it('rechaza valores que no son centavos enteros', () => {
    expect(() => sumarCentavos([100, 20.5])).toThrow();
    expect(() => sumarCentavos([100, 'abc'])).toThrow();
    expect(() => sumarCentavos([0.1, 0.2])).toThrow();
  });
});

describe('formato CLP', () => {
  it('muestra miles con punto y sin decimales', () => {
    expect(formatearCLP(500000)).toBe('$5.000');
    expect(formatearCLP(12345)).toBe('$123');
    expect(formatearCLP(0)).toBe('$0');
    expect(formatearCLP(-500000)).toBe('-$5.000');
  });

  it('muestra dos decimales cuando se solicita', () => {
    expect(formatearCLPDecimales(123456)).toBe('$1.234,56');
    expect(formatearCLPDecimales(-50000)).toBe('-$500,00');
    expect(formatearCLPDecimales(5)).toBe('$0,05');
  });

  it('compacta magnitudes grandes para ejes y totales', () => {
    expect(numeroCompacto(60000)).toBe('$600');
    expect(numeroCompacto(100000000)).toBe('$1M');
    expect(numeroCompacto(150000000)).toBe('$2M');
    expect(numeroCompacto(-200000000)).toBe('-$2M');
    expect(numeroCompacto(0)).toBe('$0');
  });
});
