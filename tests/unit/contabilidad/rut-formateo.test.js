import { describe, expect, it } from 'vitest';
import { formatearRUT, formatearRUTEnEdicion, normalizarRUT } from '../../../src/contabilidad/usuarios.js';

describe('formateo de RUT', () => {
  it('formatea un RUT sin puntos ni guion como 11.111.111-1', () => {
    expect(formatearRUT('111111111')).toBe('11.111.111-1');
    expect(formatearRUTEnEdicion('111111111')).toBe('11.111.111-1');
  });

  it('mantiene el formato de un RUT ya puntuado', () => {
    expect(formatearRUT('11.111.111-1')).toBe('11.111.111-1');
    expect(formatearRUTEnEdicion('11.111.111-1')).toBe('11.111.111-1');
  });

  it('acepta K y k como el mismo dígito verificador', () => {
    expect(formatearRUT('1.111.119-k')).toBe('1.111.119-K');
    expect(formatearRUTEnEdicion('1111119k')).toBe('1.111.119-K');
    expect(normalizarRUT('1.111.119-k')).toBe('1111119K');
    expect(normalizarRUT('1111119K')).toBe('1111119K');
  });

  it('ignora caracteres inválidos y limita la entrada a 12 caracteres formateados', () => {
    expect(formatearRUTEnEdicion('11a.111#111-1')).toBe('11.111.111-1');
    const formateado = formatearRUTEnEdicion('123456789012');
    expect(formateado).toBe('12.345.678-9');
    expect(formateado).toHaveLength(12);
  });

  it('normaliza el RUT escrito con y sin separadores a la misma identidad', () => {
    expect(normalizarRUT('11.111.111-1')).toBe('111111111');
    expect(normalizarRUT('111111111')).toBe('111111111');
  });
});
