import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  compararFechas, esFechaISO, estaEnRango, fechaHoyISO, finSemanaDomingo,
  formatearFecha, inicioSemanaLunes, sumarDias
} from '../../../src/contabilidad/fechas.js';

describe('fechas', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('valida fechas ISO reales', () => {
    expect(esFechaISO('2026-11-23')).toBe(true);
    expect(esFechaISO('2026-02-30')).toBe(false);
    expect(esFechaISO('23-11-2026')).toBe(false);
    expect(esFechaISO('')).toBe(false);
  });

  it('compar y ordena fechas', () => {
    expect(compararFechas('2026-11-23', '2026-11-23')).toBe(0);
    expect(compararFechas('2026-11-22', '2026-11-23')).toBe(-1);
    expect(compararFechas('2026-12-01', '2026-11-30')).toBe(1);
  });

  it('formatea fechas para la interfaz', () => {
    expect(formatearFecha('2026-11-23')).toBe('23/11/2026');
    expect(formatearFecha('2026-11-23', { soloMes: true })).toBe('11/2026');
    expect(formatearFecha('2026-02-30')).toBe('');
  });

  it('suma días cruzando mes y año bisiesto', () => {
    expect(sumarDias('2026-11-30', 1)).toBe('2026-12-01');
    expect(sumarDias('2024-02-28', 1)).toBe('2024-02-29');
    expect(sumarDias('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('calcula la semana de lunes a domingo', () => {
    expect(inicioSemanaLunes('2026-11-23')).toBe('2026-11-23');
    expect(finSemanaDomingo('2026-11-23')).toBe('2026-11-29');
    expect(inicioSemanaLunes('2026-11-22')).toBe('2026-11-16');
    expect(finSemanaDomingo('2026-11-22')).toBe('2026-11-22');
  });

  it('comprueba rangos opcionales', () => {
    expect(estaEnRango('2026-11-23', '2026-11-01', '2026-11-30')).toBe(true);
    expect(estaEnRango('2026-12-01', '2026-11-01', '2026-11-30')).toBe(false);
    expect(estaEnRango('2026-12-01', null, null)).toBe(true);
  });

  it('usa la fecha del sistema inyectable', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-23T10:00:00.000Z'));
    expect(fechaHoyISO()).toBe('2026-11-23');
  });
});
