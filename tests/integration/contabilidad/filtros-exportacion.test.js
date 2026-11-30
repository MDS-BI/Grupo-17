import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad, enviarFormulario, hacerClick, qs } from '../../setup/contabilidad.js';

describe('filtros y exportación', () => {
  let contexto;
  let crearObjeto;
  let revocarObjeto;
  let crearOriginal;
  let revocarOriginal;

  beforeEach(async () => {
    crearOriginal = URL.createObjectURL;
    revocarOriginal = URL.revokeObjectURL;
    crearObjeto = vi.fn(() => 'blob:prueba');
    revocarObjeto = vi.fn();
    URL.createObjectURL = crearObjeto;
    URL.revokeObjectURL = revocarObjeto;
    contexto = await bootContabilidad({}, { vista: 'cuentas' });
  });

  afterEach(() => {
    contexto.dom.window.close();
    if (crearOriginal) URL.createObjectURL = crearOriginal;
    else delete URL.createObjectURL;
    if (revocarOriginal) URL.revokeObjectURL = revocarOriginal;
    else delete URL.revokeObjectURL;
  });

  it('filtra cuentas por texto y limpia los filtros', () => {
    const documento = contexto.documento;
    expect(documento.querySelectorAll('#tabla-cuentas tbody tr')).toHaveLength(12);
    qs('input-buscar', documento).value = 'Bancos';
    enviarFormulario(qs('form-filtros', documento), contexto.ventana);
    const filas = documento.querySelectorAll('#tabla-cuentas tbody tr');
    expect(filas).toHaveLength(1);
    expect(filas[0].textContent).toContain('1020');
    hacerClick(documento.querySelector('#btn-limpiar-filtros'), contexto.ventana);
    expect(documento.querySelectorAll('#tabla-cuentas tbody tr')).toHaveLength(12);
  });

  it('cambia de reporte y despliega el detalle de un total', () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#enlace-menu-reportes'), contexto.ventana);
    hacerClick(documento.querySelector('[data-reporte="estadoResultados"]'), contexto.ventana);
    expect(documento.querySelector('#tabla-reportes caption').textContent).toBe('Estado de Resultados');
    const totales = Array.from(documento.querySelectorAll('.btn-total')).map((boton) => boton.textContent);
    expect(totales.join(' ')).toContain('Ingresos');
    expect(totales.join(' ')).toContain('Gastos');
    expect(totales.join(' ')).toContain('Resultado');
    hacerClick(documento.querySelector('[data-detalle-total="0"]'), contexto.ventana);
    expect(documento.querySelector('[data-detalle-totales]').hidden).toBe(false);
    const visibles = Array.from(documento.querySelectorAll('[data-total-fila]')).filter((fila) => !fila.hidden);
    expect(visibles.length).toBeGreaterThan(0);
    expect(visibles.every((fila) => fila.dataset.totalFila === '0')).toBe(true);
  });

  it('exporta el reporte activo en CSV y PDF', () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#enlace-menu-reportes'), contexto.ventana);
    expect(documento.querySelector('#btn-exportar-excel').dataset.accion).toBe('exportarExcel');
    expect(documento.querySelector('#btn-exportar-pdf').dataset.accion).toBe('exportarPDF');
    hacerClick(documento.querySelector('#btn-exportar-excel'), contexto.ventana);
    expect(crearObjeto).toHaveBeenCalledTimes(1);
    expect(crearObjeto.mock.calls[0][0].type).toContain('text/csv');
    hacerClick(documento.querySelector('#btn-exportar-pdf'), contexto.ventana);
    expect(crearObjeto).toHaveBeenCalledTimes(2);
    expect(crearObjeto.mock.calls[1][0].type).toBe('application/pdf');
    expect(qs('toast-root', documento).textContent).toContain('Reporte exportado.');
  });
});
