import { describe, it, expect } from 'vitest';
import { crearDatosSemilla } from '../../../src/contabilidad/semilla.js';
import {
  ETIQUETAS_REPORTES,
  REPORTES_EXPORTABLES,
  construirModeloExportacion,
  exportarExcel,
  exportarPDF,
  nombreArchivo
} from '../../../src/contabilidad/exportacion-reportes.js';

const datos = crearDatosSemilla();
const periodo = datos.periodos[1];

describe('catálogo de reportes exportables', () => {
  it('ofrece solo los cinco reportes y la etiqueta exacta de movimientos', () => {
    expect(REPORTES_EXPORTABLES).toEqual([
      'libroMayor',
      'balanceComprobacion',
      'estadoResultados',
      'balanceGeneral',
      'movimientos'
    ]);
    expect(ETIQUETAS_REPORTES.movimientos).toBe('Movimientos por Periodo');
  });
});

describe('modelo de exportación', () => {
  it('construye el modelo de movimientos con columnas y cifras formateadas', () => {
    const modelo = construirModeloExportacion(
      'movimientos',
      periodo,
      datos,
      '2026-10-01'
    );

    expect(modelo.empresa).toBe('Comercial Los Andes SpA');
    expect(modelo.reporte).toBe('movimientos');
    expect(modelo.periodo).toBe('2026-10');
    expect(modelo.fechaGeneracion).toBe('2026-10-01');
    expect(modelo.columnas).toEqual(['Fecha', 'Concepto', 'Cuenta', 'Débito', 'Crédito']);
    expect(modelo.filas.length).toBeGreaterThan(0);
    expect(modelo.filas.some((fila) => fila.includes('$700,00'))).toBe(true);
    expect(modelo.totales.debitos).toBe(280000);
    expect(modelo.totales.creditos).toBe(280000);
    expect(modelo.vacio).toBe(false);
    expect(modelo.valido).toBe(true);
    expect(modelo.advertencias).toEqual([]);
  });

  it('marca como vacío un periodo sin movimientos', () => {
    const periodoVacio = {
      id: 'per-2026-12',
      nombre: '2026-12',
      fechaInicio: '2026-12-01',
      fechaFin: '2026-12-31'
    };
    const modelo = construirModeloExportacion('movimientos', periodoVacio, datos, '2026-12-01');
    expect(modelo.vacio).toBe(true);
    expect(modelo.filas).toEqual([]);
    expect(modelo.totales.debitos).toBe(0);
    expect(modelo.totales.creditos).toBe(0);
  });

  it('conserva las advertencias de un reporte descuadrado', () => {
    const asientos = [{
      ...datos.asientos[0],
      id: 'asi-descuadrado',
      numero: 'DI-DES',
      fecha: '2026-10-06',
      periodoId: 'per-2026-10',
      lineas: [{
        cuentaId: 'cta-1010',
        debeCentavos: 1000,
        debe: 1000,
        haberCentavos: 0,
        haber: 0,
        descripcion: 'Cargo sin contrapartida'
      }]
    }];
    const modelo = construirModeloExportacion(
      'libroMayor',
      periodo,
      { ...datos, asientos },
      '2026-10-01'
    );
    expect(modelo.valido).toBe(false);
    expect(modelo.advertencias.length).toBeGreaterThan(0);
  });
});

describe('exportación simulada', () => {
  const modelo = construirModeloExportacion('movimientos', periodo, datos, '2026-10-01');

  it('devuelve un PDF sin descargar archivos', () => {
    const resultado = exportarPDF(modelo);
    expect(Object.keys(resultado)).toEqual(['nombre', 'contenido', 'tipo']);
    expect(resultado.nombre).toBe('Comercial-Los-Andes-SpA_movimientos_2026-10.pdf');
    expect(resultado.tipo).toContain('pdf');
    expect(resultado.contenido).toContain('Movimientos por Periodo');
    expect(resultado.contenido).toContain('Fecha | Concepto | Cuenta | Débito | Crédito');
    expect(resultado.contenido).toContain('Comercial Los Andes SpA');
  });

  it('devuelve un Excel con el mismo contenido y totales', () => {
    const resultado = exportarExcel(modelo);
    expect(Object.keys(resultado)).toEqual(['nombre', 'contenido', 'tipo']);
    expect(resultado.nombre).toBe(nombreArchivo(modelo, 'xls'));
    expect(resultado.nombre.endsWith('.xls')).toBe(true);
    expect(resultado.tipo).toContain('excel');
    expect(resultado.contenido).toContain('<Workbook');
    expect(resultado.contenido).toContain('Movimientos por Periodo');
    expect(resultado.contenido).toContain('$2.800,00');
  });

  it('incluye el texto sin movimientos y advierte cuando el reporte es inválido', () => {
    const vacio = construirModeloExportacion(
      'movimientos',
      { id: 'per-2026-12', nombre: '2026-12', fechaInicio: '2026-12-01', fechaFin: '2026-12-31' },
      datos,
      '2026-12-01'
    );
    expect(exportarPDF(vacio).contenido).toContain('Sin movimientos');

    const invalido = construirModeloExportacion('reporteInexistente', periodo, datos, '2026-10-01');
    expect(invalido.valido).toBe(false);
    expect(exportarPDF(invalido).contenido).toContain('Advertencia:');
  });
});
