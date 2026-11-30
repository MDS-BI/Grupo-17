import { describe, expect, it } from 'vitest';
import {
  aplicarBusquedaTexto, filtrarMovimientos, normalizarFiltros
} from '../../../src/contabilidad/filtros-movimientos.js';
import {
  construirContenidoCSV, exportarExcel, exportarPDF
} from '../../../src/contabilidad/exportacion-reportes.js';
import { crearSemilla } from '../../../src/contabilidad/semilla.js';

describe('filtros de movimientos', () => {
  it('normaliza filtros y reporta errores de rango', () => {
    const validos = normalizarFiltros({ desde: '2026-11-01', hasta: '2026-11-30', montoDesde: '100', texto: ' Venta ' });
    expect(validos).toMatchObject({
      fechaDesde: '2026-11-01', fechaHasta: '2026-11-30', montoDesde: 10000, texto: 'Venta'
    });
    expect(validos.errores).toEqual({});
    const invalidos = normalizarFiltros({
      desde: '2026-11-30', hasta: '2026-11-01', montoDesde: '200', montoHasta: '100'
    });
    expect(invalidos.errores).toMatchObject({
      rangoFechas: expect.any(String), rangoMontos: expect.any(String)
    });
    expect(invalidos.fechaDesde).toBeNull();
    expect(normalizarFiltros({ montoDesde: 'abc' }).errores.montoDesde).toBeTruthy();
  });

  it('busca sin distinción de tildes y mayúsculas', () => {
    const movimientos = [{ numero: 'DI-1', concept: 'Arriendo de noviembre' }];
    expect(aplicarBusquedaTexto(movimientos, 'ARRENDIMIENTO')).toEqual([]);
    expect(aplicarBusquedaTexto(movimientos, 'arriendo')).toHaveLength(1);
    expect(aplicarBusquedaTexto(movimientos, '')).toEqual(movimientos);
  });

  it('filtra por estado derivado de vencimiento', () => {
    const pagos = crearSemilla().pagos;
    const fechaActual = '2026-11-23';
    expect(filtrarMovimientos(pagos, { estado: 'vencido', fechaActual }).map((pago) => pago.numero).sort())
      .toEqual(['COB-1002', 'PAG-1001']);
    expect(filtrarMovimientos(pagos, { tipoPago: 'cobro', fechaActual })).toHaveLength(3);
    expect(filtrarMovimientos(pagos, { desde: '2026-11-01', fechaActual })).toHaveLength(2);
  });
});

describe('exportación de reportes', () => {
  it('construye CSV con encabezado, escapado y CRLF', () => {
    expect(construirContenidoCSV([])).toBe('');
    expect(construirContenidoCSV([['Cuenta', 'Importe'], ['Caja, principal', '$1.000']]))
      .toBe('Cuenta,Importe\r\n"Caja, principal",$1.000');
    expect(construirContenidoCSV([{ numero: 'DI-1', nota: 'Dice "hola"' }]))
      .toBe('numero,nota\r\nDI-1,"Dice ""hola"""');
  });

  it('devuelve el nombre del archivo solicitado', () => {
    expect(exportarExcel([{ numero: 'DI-1' }], 'reporte.csv')).toBe('reporte.csv');
    expect(exportarPDF([{ numero: 'DI-1' }], 'reporte.pdf')).toBe('reporte.pdf');
    expect(exportarExcel([], '')).toBe('reporte.csv');
  });
});
