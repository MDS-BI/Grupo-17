import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootContabilidad, hacerClick, qs } from '../../setup/contabilidad.js';

describe('resumen financiero y reportes', () => {
  let contexto;

  beforeEach(async () => {
    contexto = await bootContabilidad({}, { vista: 'resumen' });
  });

  afterEach(() => {
    contexto.dom.window.close();
  });

  it('selecciona el periodo abierto más reciente y permite cambiar los filtros', () => {
    const documento = contexto.documento;
    const periodo = qs('select-periodo', documento);
    expect(periodo.value).toBe('2026-11');
    expect(documento.querySelectorAll('#tabla-resumen tbody tr')).toHaveLength(12);
    periodo.value = '2026-10';
    periodo.dispatchEvent(new contexto.ventana.Event('change', { bubbles: true }));
    expect(qs('select-periodo', documento).value).toBe('2026-10');
    qs('select-tipo-movimiento', documento).value = 'gasto';
    qs('select-tipo-movimiento', documento).dispatchEvent(new contexto.ventana.Event('change', { bubbles: true }));
    expect(qs('select-tipo-movimiento', documento).value).toBe('gasto');
  });

  it('muestra las gráficas y las alertas de vencimiento', () => {
    const documento = contexto.documento;
    expect(documento.querySelector('#grafico-distribucion svg')).not.toBeNull();
    expect(documento.querySelector('#grafico-saldos svg')).not.toBeNull();
    expect(documento.querySelector('#grafico-tendencia svg')).not.toBeNull();
    expect(documento.querySelectorAll('#alertas-vencimiento .alerta-vencimiento').length).toBeGreaterThan(0);
  });

  it('muestra el libro mayor con sus totales y desglose', () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#enlace-menu-reportes'), contexto.ventana);
    expect(documento.querySelector('#tabla-reportes caption').textContent).toBe('Libro Mayor');
    const totales = Array.from(documento.querySelectorAll('.btn-total')).map((boton) => boton.textContent);
    expect(totales.join(' ')).toContain('Débitos');
    expect(totales.join(' ')).toContain('Créditos');
    expect(documento.querySelectorAll('#tabla-reportes tbody tr').length).toBeGreaterThan(20);
  });

  it('presenta alertas de vencimiento en la vista de pagos del tesorero', async () => {
    contexto.dom.window.close();
    contexto = await bootContabilidad({}, { usuario: 'tesorero' });
    const documento = contexto.documento;
    const alertas = documento.querySelectorAll('#alertas-vencimientos-pagos .alerta-vencimiento');
    expect(alertas.length).toBeGreaterThan(0);
    expect(documento.querySelector('#lista-alertas-vencimiento').textContent).toContain('Vencimientos pendientes');
  });
});
