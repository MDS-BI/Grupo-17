import { describe, it, expect } from 'vitest';
import {
  fechaHoyISO,
  validarFechaISO,
  esFechaValida,
  compararFechas,
  esFechaMenor,
  esFechaMayor,
  formatearFecha,
  formatearFechaCorta,
  meses,
  periodoContieneFecha,
  haySolapamiento
} from '../../../src/contabilidad/fechas.js';

describe('fecha actual inyectable', () => {
  it('devuelve la fecha ISO de la fecha entregada', () => {
    expect(fechaHoyISO(new Date('2026-11-23T12:34:56.000Z'))).toBe('2026-11-23');
    expect(fechaHoyISO('2026-10-01')).toBe('2026-10-01');
  });

  it('devuelve cadena vacía para fechas no válidas', () => {
    expect(fechaHoyISO('2026-13-01')).toBe('');
    expect(fechaHoyISO(new Date('no es fecha'))).toBe('');
    expect(fechaHoyISO(null)).toBe('');
  });
});

describe('validación ISO', () => {
  it('acepta fechas reales y bisiestos', () => {
    expect(validarFechaISO('2024-02-29')).toBe(true);
    expect(validarFechaISO('2026-01-01')).toBe(true);
    expect(validarFechaISO('2026-12-31')).toBe(true);
    expect(esFechaValida('2026-12-31')).toBe(true);
  });

  it('rechaza fechas inexistentes y formatos distintos', () => {
    for (const valor of ['2023-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-10-00', '2026-1-01', '2026-12-01T00:00:00Z', '', null, 20261231]) {
      expect(validarFechaISO(valor)).toBe(false);
      expect(esFechaValida(valor)).toBe(false);
    }
  });
});

describe('comparación de fechas', () => {
  it('ordena cronológicamente en ambos sentidos', () => {
    expect(compararFechas('2026-12-31', '2027-01-01')).toBe(-1);
    expect(compararFechas('2026-12-31', '2026-12-31')).toBe(0);
    expect(compararFechas('2027-01-01', '2026-12-31')).toBe(1);
    expect(esFechaMenor('2026-10-01', '2026-10-02')).toBe(true);
    expect(esFechaMenor('2026-10-02', '2026-10-01')).toBe(false);
    expect(esFechaMayor('2026-10-02', '2026-10-01')).toBe(true);
    expect(esFechaMayor('2026-10-01', '2026-10-02')).toBe(false);
  });
});

describe('formateo de fechas', () => {
  it('muestra la fecha completa y la corta en español', () => {
    expect(formatearFecha('2026-10-01')).toBe('01-10-2026');
    expect(formatearFechaCorta('2026-10-01')).toBe('01 oct');
    expect(formatearFecha('2026-13-01')).toBe('');
    expect(formatearFechaCorta('')).toBe('');
  });

  it('expone los doce meses en español', () => {
    expect(meses).toHaveLength(12);
    expect(meses[0]).toBe('enero');
    expect(meses[9]).toBe('octubre');
    expect(meses[11]).toBe('diciembre');
  });
});

describe('periodos', () => {
  const periodo = { fechaInicio: '2026-10-01', fechaFin: '2026-10-31' };

  it('incluye los límites y rechaza fechas fuera del periodo', () => {
    expect(periodoContieneFecha(periodo, '2026-10-01')).toBe(true);
    expect(periodoContieneFecha(periodo, '2026-10-31')).toBe(true);
    expect(periodoContieneFecha(periodo, '2026-11-01')).toBe(false);
    expect(periodoContieneFecha(periodo, '2026-13-01')).toBe(false);
  });

  it('detecta solapamientos pero no periodos adyacentes', () => {
    expect(haySolapamiento(periodo, { fechaInicio: '2026-10-31', fechaFin: '2026-11-30' })).toBe(true);
    expect(haySolapamiento(periodo, { fechaInicio: '2026-11-01', fechaFin: '2026-11-30' })).toBe(false);
  });
});
